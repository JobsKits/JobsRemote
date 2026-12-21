// Each test owns one process, a loopback endpoint and a fresh REST secret.
import { spawn, execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const folder = dirname(fileURLToPath(import.meta.url))
const host = '127.0.0.1'
const realm = 'jobsremote.local'

async function build(temp) {
    if (process.env.JOBS_TURN_BIN) {
        if (!isAbsolute(process.env.JOBS_TURN_BIN)) throw Error('JOBS_TURN_BIN 需指定本机已核验程序的绝对路径')
        return process.env.JOBS_TURN_BIN
    }
    const bin = join(temp, process.platform === 'win32' ? 'turn-local.exe' : 'turn-local')
    const env = {
        ...process.env, GOENV: 'off', GOWORK: 'off', GOTOOLCHAIN: 'local', CGO_ENABLED: '0',
        GOPATH: join(temp, 'go'), GOMODCACHE: join(temp, 'modules'), GOCACHE: join(temp, 'build'),
    }
    await promisify(execFile)(process.env.GO || 'go',
        ['build', '-mod=readonly', '-modcacherw', '-trimpath', '-buildvcs=false', '-o', bin, '.'],
        { cwd: folder, env, timeout: 480000 })
    return bin
}

export async function startTurn() {
    const temp = await mkdtemp(join(tmpdir(), 'JobsRemote-TURN-'))
    let child
    let closed
    let closing
    const stop = () => closing ??= (async () => {
        if (child) {
            child.stdin.end()
            const deadline = setTimeout(() => child.kill('SIGKILL'), 2000)
            try { await closed } finally { clearTimeout(deadline) }
        }
        await rm(temp, { recursive: true, force: true })
    })()
    try {
        const bin = await build(temp)
        const secret = randomBytes(32).toString('hex')
        child = spawn(bin, [], { cwd: temp, env: {}, stdio: ['pipe', 'pipe', 'inherit'] })
        closed = new Promise(resolve => child.once('close', resolve))
        const port = await new Promise((resolve, reject) => {
            let message = ''
            const deadline = setTimeout(() => reject(Error('本机 TURN 启动超时')), 5000)
            const fail = error => { clearTimeout(deadline); reject(error) }
            child.once('error', fail)
            child.stdin.on('error', fail)
            child.once('close', () => fail(Error('本机 TURN 已退出')))
            child.stdout.setEncoding('utf8').on('data', part => {
                message += part
                if (!message.includes('\n')) return
                clearTimeout(deadline)
                const port = Number(message.trim())
                if (!Number.isInteger(port) || port < 1 || port > 65535) return fail(Error('本机 TURN 端口无效'))
                resolve(port)
            })
            child.stdin.write(secret)
        })
        const turn = { host, port, realm, urls: ['turn:' + host + ':' + port + '?transport=udp'], stop }
        // Keep secrets out of JSON, debug output and object spreads.
        return Object.defineProperty(turn, 'secret', { value: secret })
    } catch (error) {
        await stop()
        throw error
    }
}
