import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { createSocket } from 'node:dgram'
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { startTurn } from './Turn.mjs'

const require = createRequire(process.env.JOBS_WEB_DEPS
    ? resolve(process.env.JOBS_WEB_DEPS, 'package.json')
    : new URL('../../代码/项目依赖/JobsRemoteKits/官网/package.json', import.meta.url))
const { chromium } = require('playwright-core')

function issue(turn, viewer) {
    const username = String(Math.floor(Date.now() / 1000) + 90) + ':' + viewer
    const credential = createHmac('sha1', turn.secret).update(username).digest('base64')
    return { urls: turn.urls, username, credential }
}

async function exercise(servers) {
    const peers = servers.map(server => new RTCPeerConnection({
        iceServers: [server],
        iceTransportPolicy: 'relay'
    }))
    const [a, b] = peers
    const errors = []
    const pending = [[], []]
    let deadline
    const timeout = new Promise((_, reject) => {
        deadline = setTimeout(() => {
            const states = peers.map(p => [p.iceGatheringState, p.iceConnectionState])
            reject(Error(JSON.stringify({ states, errors })))
        }, 16000)
    })
    const done = new Promise((resolve, reject) => {
        peers.forEach((sender, i) => {
            const receiver = peers[1 - i]
            sender.onicecandidateerror = e => errors.push(e.errorCode)
            sender.onicecandidate = ({ candidate }) => {
                if (!candidate) return
                if (candidate.type !== 'relay' || candidate.address !== '127.0.0.1') {
                    reject(Error('unexpected candidate type or address'))
                } else if (receiver.remoteDescription) {
                    receiver.addIceCandidate(candidate).catch(reject)
                } else {
                    pending[1 - i].push(candidate)
                }
            }
        })
        const outgoing = a.createDataChannel('local-fixture')
        outgoing.onopen = () => outgoing.send('JobsRemote loopback')
        b.ondatachannel = ({ channel }) => {
            channel.onmessage = e => channel.send('echo ' + e.data)
        }
        outgoing.onmessage = e => resolve(e.data)
    })
    async function signal() {
        for (const i of [0, 1]) {
            const peer = peers[i]
            const remote = peers[1 - i]
            await peer.setLocalDescription()
            await remote.setRemoteDescription(peer.localDescription)
            for (const c of pending[1 - i]) await remote.addIceCandidate(c)
        }
    }
    try {
        const message = await Promise.race([timeout, Promise.all([done, signal()]).then(([msg]) => msg)])
        const pairs = await Promise.all(peers.map(async peer => {
            const stats = await peer.getStats()
            const transport = [...stats.values()].find(x => x.type === 'transport' && x.selectedCandidatePairId)
            const pair = stats.get(transport.selectedCandidatePairId)
            const local = stats.get(pair.localCandidateId)
            const remote = stats.get(pair.remoteCandidateId)
            return {
                nominated: pair.nominated,
                state: pair.state,
                local: local.candidateType,
                remote: remote.candidateType,
                bidirectional: pair.bytesSent > 0 && pair.bytesReceived > 0
            }
        }))
        return { message, pairs }
    } finally {
        clearTimeout(deadline)
        peers.forEach(peer => peer.close())
    }
}

const turn = await startTurn()
let browser
try {
    assert(!JSON.stringify(turn).includes(turn.secret))
    browser = await chromium.launch({
        executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        args: ['--disable-background-networking']
    })
    const page = await browser.newPage()
    const result = await page.evaluate(exercise, [issue(turn, 'alice'), issue(turn, 'bob')])
    assert.equal(result.message, 'echo JobsRemote loopback')
    for (const pair of result.pairs) {
        assert.deepEqual(pair, {
            nominated: true, state: 'succeeded', local: 'relay', remote: 'relay', bidirectional: true
        })
    }
    console.log(JSON.stringify({ browser: browser.version(), ...result }))
} finally {
    try { await browser?.close() } finally { await turn.stop() }
}

const probe = createSocket('udp4')
try {
    probe.bind(turn.port, turn.host)
    await once(probe, 'listening')
    console.log('TURN socket released')
} finally {
    probe.close()
}
