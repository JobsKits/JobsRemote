// Run with Node.js on the paired Mac. All device identifiers stay in memory or temporary devicectl output.
import {execFileSync, spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'

const report = {environment: 'iOS Safari', device: 'iPhone 13', checks: [], sourceSHA256: {}}
let stage = '准备本地资源'
function source(file) {
    const bytes = readFileSync(new URL(file, import.meta.url))
    report.sourceSHA256[file] = createHash('sha256').update(bytes).digest('hex')
    return bytes
}
const kit = file => source('../../代码/项目依赖/JobsRemoteKits/代码/项目代码/' + file)
const demoFile = file => source('../../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/' + file)
const data = (type, bytes) => 'data:' + type + ';base64,' + Buffer.from(bytes).toString('base64')

// Only change asset URLs. The two peers and the WASM engine run unmodified in Safari.
function dualPage() {
    const moduleURL = code => data('text/javascript', code)
    const desk = kit('Packages/Web/Desk.mjs').toString()
        .replace('./Session.mjs', moduleURL(kit('Packages/Web/Session.mjs')))
        .replace('/sdk/remote.wasm', data('application/wasm', kit('Core/Dist/remote.wasm')))
    const demo = demoFile('Demo.mjs').toString()
        .replace('/sdk/Desk.mjs', moduleURL(desk))
        .replace('/sdk/Peer.mjs', moduleURL(kit('Packages/Web/Peer.mjs')))
    return demoFile('index.html').toString()
        .replace('./Demo.mjs', moduleURL(demo))
        .replace('/sdk/View.css', data('text/css', kit('Packages/Web/View.css')))
        .replaceAll('/kits/Mark.svg', data('image/svg+xml', source('../../代码/项目依赖/JobsRemoteKits/官网/Mark.svg')))
}

function targetPhone() {
    stage = '请以 USB 连接并解锁一台已配对的 iPhone 13'
    const dir = mkdtempSync(join(tmpdir(), 'JobsRemoteSafari-'))
    function query(...args) {
        const output = join(dir, 'state.json')
        execFileSync('xcrun', ['devicectl', ...args, '--json-output', output], {stdio: 'ignore', timeout: 15000})
        return JSON.parse(readFileSync(output, 'utf8')).result
    }
    try {
        const phones = query('list', 'devices').devices.filter(d =>
            d.hardwareProperties.productType === 'iPhone14,5' &&
            d.connectionProperties.transportType === 'wired' &&
            d.connectionProperties.pairingState === 'paired')
        if (phones.length !== 1) throw Error()
        const phone = phones[0]
        const udid = phone.hardwareProperties.udid
        const lock = query('device', 'info', 'lockState', '--device', phone.identifier)
        if (!udid || lock.passcodeRequired !== false || !lock.unlockedSinceBoot) throw Error()
        report.version = phone.deviceProperties.osVersionNumber
        return udid
    } finally {
        rmSync(dir, {recursive: true, force: true})
    }
}

async function freePort() {
    return new Promise((resolve, reject) => {
        const socket = createServer().once('error', reject)
        socket.listen(0, '127.0.0.1', () => {
            const port = socket.address().port
            socket.close(() => resolve(port))
        })
    })
}

async function exercise(page, js) {
    async function verify(name, predicate) {
        stage = name
        for (let i = 0; i < 60; i++) {
            if (await js(predicate)) {
                report.checks.push(name)
                return
            }
            await wait(200)
        }
        throw Error()
    }
    stage = '打开同机双端演练'
    await page(dualPage())
    const common = [
        "const el = id => document.getElementById(id)",
        "const video = document.querySelector('video')",
        "const status = text => el('status').textContent.includes(text)",
        "const viewOnly = () => el('viewer').textContent === '仅观看' && !el('ask').disabled",
        "const center = target => target.getContext('2d').getImageData(480,270,1,1).data[1]",
        "const sourceGreen = () => center(document.querySelector('canvas'))",
        "function decodedGreen() {",
        "  const frame = document.createElement('canvas')",
        "  frame.width = 960; frame.height = 540",
        "  frame.getContext('2d').drawImage(video,0,0,960,540)",
        "  return center(frame)",
        "}"
    ].join('\n') + '\n'
    const check = (name, condition) => verify('rtc.' + name, common + 'return ' + condition)
    const click = id => js(common + "el('" + id + "').click()")
    await check('ready', "typeof el('start').onclick === 'function' && typeof RTCPeerConnection === 'function'")
    await js(common + "el('start').click(); video.scrollIntoView({block:'center'})")
    await check('decode', 'video.currentTime > 0 && video.videoWidth > 0 && viewOnly() && decodedGreen() > 140')
    await js(common + 'window.__jobsTrack = video.srcObject.getVideoTracks()[0]')
    await click('test')
    await check('viewer', "status('已拦截') && viewOnly()")
    await click('ask')
    await check('request', "!el('deny').hidden && el('viewer').textContent === '已申请'")
    await click('deny')
    await check('deny', "status('已拒绝') && viewOnly()")
    await click('ask')
    await check('retry', "!el('grant').hidden && el('viewer').textContent === '已申请'")
    await click('grant')
    await check('grant', "video.classList.contains('enabled') && sourceGreen() > 180")
    await js(common + [
        "const r = video.getBoundingClientRect()",
        "video.dispatchEvent(new MouseEvent('click', {clientX:r.left+r.width/4, clientY:r.top+r.height/2}))"
    ].join('\n'))
    await check('accepted', "status('已接受输入') && sourceGreen() < 120")
    await check('frameChanged', 'decodedGreen() < 120')
    await click('revoke')
    await check('revoke', "viewOnly() && video.srcObject.getVideoTracks()[0] === window.__jobsTrack && !video.classList.contains('enabled')")
    await js(common + 'window.__jobsTime = video.currentTime')
    await click('test')
    await check('stale', "status('已拦截') && video.currentTime > window.__jobsTime && sourceGreen() < 120")
    await click('stop')
    await check('stop', "video.srcObject === null && window.__jobsTrack.readyState === 'ended' && !el('start').disabled && sourceGreen() === 0")

    stage = '打开离线练习页'
    await page(demoFile('Embedded/index.html'))
    await verify('wasm.ready', "return document.title.startsWith('JobsRemoteKits') && document.querySelector('#primary')?.disabled === false")
    // Keep the WebKit app and Safari assertions on the same buttons and expected coordinates.
    const test = source('DeviceChecks.swift').toString()
    const setup = test.split('(() => {')[1].split('\\(action)')[0]
    const cases = [...test.matchAll(/try await perform\("(wasm\.[^"]+)",\s+"""([\s\S]*?)"""/g)]
    if (cases.length !== 7 || new Set(cases.map(m => m[1])).size !== 7) throw Error()
    for (const [, name, action] of cases) {
        stage = name
        if (name === 'wasm.expiry') await wait(31400)
        if (!await js(setup + action)) throw Error()
        report.checks.push(name)
    }
}

async function run() {
    const phone = targetPhone()
    stage = '启动本地 SafariDriver'
    const port = await freePort()
    const driver = spawn('/usr/bin/safaridriver', ['--port', String(port)], {stdio: 'ignore'})
    let session
    async function command(method, path, body) {
        const response = await fetch('http://127.0.0.1:' + port + path, {
            method, signal: AbortSignal.timeout(25000), headers: {'Content-Type':'application/json'},
            body: body ? JSON.stringify(body) : undefined
        })
        const {value} = await response.json()
        if (!response.ok || value?.error) throw Error()
        return value
    }
    try {
        for (let i = 0; i < 20; i++) {
            await wait(250)
            if (driver.exitCode !== null) throw Error()
            let sockets
            try {
                sockets = execFileSync('/usr/sbin/lsof', ['-nP','-iTCP:' + port,'-sTCP:LISTEN','-Fcn'],
                    {encoding:'utf8', stdio:['ignore','pipe','ignore']}).split('\n').filter(l => /^[cn]/.test(l))
            } catch { sockets = [] }
            if (sockets.length) {
                if (!sockets.includes('ccom.apple.WebDriver.HTTPService') || !sockets.some(l => l.startsWith('n'))) throw Error()
                if (sockets.some(l => l !== 'ccom.apple.WebDriver.HTTPService' && !/^n(127\.0\.0\.1|\[::1\]):/.test(l))) throw Error()
                break
            }
            if (i === 19) throw Error()
        }
        stage = '建立独立会话，请确认设备已解锁，网页检查器与远程自动化已开启'
        const caps = {platformName:'iOS', browserName:'Safari', 'safari:deviceUDID':phone, 'safari:useSimulator':false}
        const response = await command('POST', '/session', {capabilities:{alwaysMatch:caps}})
        if (!response.sessionId) throw Error()
        session = '/session/' + response.sessionId
        const actual = response.capabilities
        if (actual.platformName?.toLowerCase() !== 'ios' || actual['safari:useSimulator'] !== false ||
            actual['safari:deviceUDID'] !== phone) throw Error()
        report.browser = actual.browserName + ' ' + actual.browserVersion
        const page = html => command('POST', session + '/url', {url:data('text/html;charset=utf-8',html)})
        const js = script => command('POST', session + '/execute/sync', {script,args:[]})
        await exercise(page, js)
    } finally {
        try {
            if (session) await command('DELETE',session)
        } finally {
            driver.kill('SIGTERM')
        }
    }
}

try {
    await run()
    console.log(JSON.stringify({...report, result:'passed'}, null, 2))
} catch {
    console.error('Safari 回归未完成，停止于 ' + stage)
    process.exitCode = 1
}
