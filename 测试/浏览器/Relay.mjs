import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {randomBytes} from 'node:crypto'
import {createPreview} from '../../部署/Serve.mjs'
import {startTurn} from '../中继/Turn.mjs'

const require=createRequire(process.env.JOBS_WEB_DEPS?resolve(process.env.JOBS_WEB_DEPS,'package.json'):new URL('../../代码/项目依赖/JobsRemoteKits/官网/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const turn=await startTurn()
let browser
async function exercise(policy,blocked,invalid=false,size=1) {
    const hostKey=randomBytes(32).toString('hex')
    const server=createPreview(undefined,{policy,urls:turn.urls,hostKey,secret:invalid?hostKey+'-invalid':turn.secret})
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const root='http://127.0.0.1:'+server.address().port
    const guests=[]
    async function pair() {
        const pages=[]
        let filtered=0
        async function page(url) {
            const p=await browser.newPage()
            pages.push(p)
            p.setDefaultTimeout(18500)
            // Reproduce a network with no reachable direct path, leaving both PCs in all mode.
            if (blocked) await p.route('**/signal',route=>{
                const data=route.request().postDataJSON()
                if (data.action!=='publish') return route.continue()
                data.desc.sdp=data.desc.sdp.replace(/^a=candidate:.*\r\n/gm,line=>{
                    if (line.includes(' typ relay ')) return line
                    filtered++
                    return ''
                })
                return route.continue({postData:JSON.stringify(data)})
            })
            await p.goto(url)
            return p
        }
        try {
            const host=await page(root+'/app/')
            await host.fill('#hostKey',hostKey)
            await host.click('#practice')
            await host.waitForSelector('#link:visible')
            const guest=await page(await host.inputValue('#link'))
            await guest.click('#join')
            await host.click('#allow')
            if (invalid) {
                await host.locator('#status').filter({hasText:'仅中继模式'}).waitFor()
                assert(await guest.locator('video').isHidden())
                assert(await host.locator('#route').isHidden())
                console.log('PASS 中继鉴权失败，禁止降级到直连')
                return
            }
            await guest.waitForFunction(()=>document.querySelector('video')?.currentTime>0)
            for (const p of pages) {
                await p.locator('#route').filter({hasText:blocked || policy==='relay'?'中继':'直连'}).waitFor()
            }
            if (blocked) assert(filtered>0)
            if (size>1) {
                guests.push(guest)
                const deadline=Date.now()+20000
                while (guests.length<size && Date.now()<deadline) await new Promise(done=>setTimeout(done,100))
                assert.equal(guests.length,size)
                const decoded=()=>guest.evaluate(()=>document.querySelector('video').getVideoPlaybackQuality().totalVideoFrames)
                const first=await decoded()
                for (let i=0;i<6;i++) {
                    await new Promise(done=>setTimeout(done,5000))
                    assert.match(await guest.innerText('#route'),/中继/)
                    assert(await guest.locator('video').isVisible())
                }
                const frames=await decoded()-first
                assert(frames>0)
                console.log('30 秒接收端视频帧计数增量',frames)
            }
            await guest.click('#ask')
            await host.click('#grant')
            await guest.waitForSelector('video.enabled')
            const pixel=()=>host.evaluate(()=>Array.from(document.querySelector('canvas').getContext('2d').getImageData(480,270,1,1).data))
            const before=await pixel()
            await guest.locator('video').click({position:{x:100,y:100}})
            await host.waitForFunction(before=>Array.from(document.querySelector('canvas').getContext('2d').getImageData(480,270,1,1).data).some((v,i)=>v!==before[i]),before)
            await host.click('#revoke')
            await guest.waitForSelector('video:not(.enabled)')
            await host.click('#stop')
            await guest.waitForSelector('#stage:visible')
            console.log('PASS',policy,blocked?'屏蔽直连候选':'完整候选', '双端选路、视频解码、控制到达、收回和清屏')
        } catch (error) {
            for (const p of pages) console.log(await p.innerText('#status'),await p.innerText('#route'))
            throw error
        } finally {
            await Promise.all(pages.map(p=>p.close()))
        }
    }
    try {
        const results=await Promise.allSettled(Array.from({length:size},pair))
        for (const result of results) if (result.status==='rejected') throw result.reason
    } finally {
        server.close()
        server.closeAllConnections()
    }
}
try {
    browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        args:['--disable-background-networking','--allow-loopback-in-peer-connection']})
    await exercise('relay',false)
    await exercise('auto',false)
    await exercise('auto',true)
    await exercise('relay',false,true)
    if (process.env.JR_RELAY_LOAD==='1') await exercise('relay',false,false,4)
} finally {
    await browser?.close()
    await turn.stop()
}
