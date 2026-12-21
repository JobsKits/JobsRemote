import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {createPreview} from '../../部署/Serve.mjs'
const require=createRequire(process.env.JOBS_WEB_DEPS?resolve(process.env.JOBS_WEB_DEPS,'package.json'):new URL('../../代码/项目依赖/JobsRemoteKits/官网/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const report=mkdtempSync(join(tmpdir(),'JobsRemote-Web-'))
const browser=await chromium.launch({
    executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args:['--disable-background-networking','--auto-select-tab-capture-source-by-title=JR Test Surface','--enable-usermedia-screen-capturing']
})
const server=createPreview()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const root='http://127.0.0.1:'+server.address().port
const errors=[]
async function page(path, phone=false) {
    const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:920}})
    p.setDefaultTimeout(9000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error' && !m.text().includes('410')) console.log(m.text().slice(0,130))})
    await p.goto(new URL(path,root).href)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true)
    return p
}
const wait=(p,text)=>p.locator('#status').filter({hasText:text}).waitFor()
const playing=p=>p.waitForFunction(()=>{let v=document.querySelector('video');return v.readyState>=2 && v.videoWidth>0 && v.currentTime>0})
const shot=(p,file)=>p.screenshot({path:join(report,file+'.png'),fullPage:true})
async function invite(host) {
    await host.waitForSelector('#link:visible')
    const link=await host.inputValue('#link')
    const guest=await page(link,true)
    await guest.click('#join')
    await host.waitForSelector('#allow:visible')
    assert.equal(await host.innerText('#code'),await guest.innerText('#code'))
    const replay=await page(link)
    await replay.click('#join')
    await wait(replay,'未能连接')
    await replay.close()
    assert.equal(await guest.locator('video').isVisible(),false)
    await host.click('#allow')
    await playing(guest)
    return guest
}
try {
    console.log('截图证据',report)
    const offline=await page('/offline/',true)
    for(const id of ['primary','primary','deny','primary','primary']) await offline.click('#'+id)
    await offline.click('canvas')
    assert.match(await offline.innerText('#result'),/已接受/)
    await offline.click('#primary')
    await offline.click('canvas')
    assert.match(await offline.innerText('#result'),/拦截/)
    await shot(offline,'offline')
    console.log('PASS 离线 WebAssembly')
    const demo=await page('/demo/')
    // Simulate a transient send failure before the first state can be delivered.
    await demo.evaluate(()=>{
        const send=RTCDataChannel.prototype.send
        RTCDataChannel.prototype.send=function(payload) {
            RTCDataChannel.prototype.send=send
            throw new DOMException('Channel opening','InvalidStateError')
        }
    })
    for(let i=0;i<3;i++) {
        await demo.click('#start')
        await playing(demo)
        await demo.click('#test')
        await wait(demo,'拦截')
        await demo.click('#ask')
        await demo.click('#deny')
        await demo.click('#ask')
        await demo.click('#grant')
        await demo.waitForSelector('video.enabled')
        await demo.click('video')
        await wait(demo,'接受输入')
        if (!i) await shot(demo,'demo')
        await demo.click('#revoke')
        await demo.waitForSelector('video:not(.enabled)')
        await demo.click('#test')
        await wait(demo,'拦截')
        await demo.click('#stop')
        assert.equal(await demo.locator('video').evaluate(v=>v.srcObject),null)
    }
    console.log('PASS 双端 WebRTC ×3')
    const host=await page('/app/')
    await host.click('#practice')
    const guest=await invite(host)
    await host.waitForFunction(()=>document.getElementById('headline').textContent==='正在共享练习桌面')
    assert(!((await host.innerText('#hint')).includes('仅本机预览')))
    await guest.click('#ask')
    await host.click('#grant')
    await guest.waitForSelector('video.enabled')
    await guest.click('video')
    await guest.locator('video').evaluate(video=>video.dispatchEvent(new Event('playing')))
    assert.equal(await guest.locator('#ask').isVisible(),false)
    await shot(guest,'viewer')
    await shot(host,'host')
    const track=()=>guest.locator('video').evaluate(v=>v.srcObject.getVideoTracks()[0].id)
    const before=await track()
    await host.click('#revoke')
    await guest.waitForSelector('video:not(.enabled)')
    assert.equal(before,await track())
    await host.click('#stop')
    await guest.waitForSelector('video',{state:'hidden'})
    console.log('PASS 双上下文邀请、拒绝重放、授权和收回保持原视频轨道、停止清屏')
    const source=await page('/offline/')
    await source.evaluate(()=>document.title='JR Test Surface')
    await host.bringToFront()
    await host.click('#screen')
    const viewer=await invite(host)
    await wait(viewer,'仅观看')
    await host.waitForFunction(()=>document.getElementById('headline').textContent==='正在共享屏幕')
    assert.equal(await viewer.locator('#ask').isVisible(),false)
    await viewer.click('#stop')
    await host.waitForSelector('#stage:visible')
    console.log('PASS Chrome 独立测试标签页采集，仅观看，观看端退出后停发')
    assert.deepEqual(errors,[])
} catch(e) {
    console.log('ERRORS',errors)
    for(const ctx of browser.contexts()) for(const p of ctx.pages()) console.log((await p.innerText('body')).slice(-155))
    throw e
} finally {
    await browser.close()
    server.close()
    server.closeAllConnections()
}
