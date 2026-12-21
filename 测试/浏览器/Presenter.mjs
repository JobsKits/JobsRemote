import {PassThrough} from 'node:stream'
import {once,EventEmitter} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createPreview} from '../../部署/Serve.mjs'
import {presenter} from '../../部署/Mac.mjs'

const require=createRequire(process.env.JOBS_WEB_DEPS?resolve(process.env.JOBS_WEB_DEPS,'package.json'):new URL('../../代码/项目依赖/JobsRemoteKits/官网/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const output=new PassThrough(),lines=new EventEmitter(),commands=[]
output.on('data',raw=>commands.push(JSON.parse(String(raw))))
const emit=message=>lines.emit('line',JSON.stringify(message))
const mac=presenter('http://127.0.0.1',lines,output)
const server=createPreview(undefined,{},mac)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const waitFor=async test=>{
    for (let i=0;i<100;i++) {
        const result=commands.find(test)
        if (result) return result
        await delay(60)
    }
    throw Error('未收到预期助手消息')
}
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try {
    const host=await browser.newPage()
    host.setDefaultTimeout(12000)
    // Use a synthetic surface so this test never selects an actual desktop.
    await host.addInitScript(()=>{
        navigator.mediaDevices.getDisplayMedia=async()=>{
            const canvas=document.createElement('canvas')
            canvas.width=640
            canvas.height=360
            const stream=canvas.captureStream(10)
            const track=stream.getVideoTracks()[0]
            Object.defineProperty(track,'label',{value:'window:1234:0'})
            track.getSettings=()=>({displaySurface:'window'})
            setInterval(()=>canvas.getContext('2d').fillRect(0,0,640,360),150)
            return stream
        }
    })
    emit({type:'ready'})
    const fragment=new URL(commands[0].url).hash
    await host.goto(origin+'/app/'+fragment)
    assert(!host.url().includes('#'))
    await host.click('#pdf')
    const {room}=await waitFor(m=>m.type==='start')
    assert.equal(mac.ready(room),false)
    assert.equal(mac.claim('other',fragment.slice(5),'window:1234:0'),false)
    emit({room,type:'state',phase:1,grant:0})
    assert.equal(mac.input(room,{type:'navigate',operation:'down',grant:0,sequence:1}),false)
    await host.waitForSelector('#link:visible')
    const guest=await browser.newPage({viewport:{width:390,height:844}})
    guest.setDefaultTimeout(12000)
    await guest.goto(await host.inputValue('#link'))
    await guest.click('#join')
    await host.click('#allow')
    await guest.click('#ask')
    await waitFor(m=>m.type==='request')
    emit({room,type:'state',phase:2,grant:0})
    await guest.locator('#status').filter({hasText:'等待确认'}).waitFor()
    assert(await host.locator('#grant').isHidden())
    assert.equal(mac.input(room,{type:'grant'}),false)
    emit({room,type:'state',phase:3,grant:13})
    await guest.click('[data-nav=previous]')
    const first=await waitFor(m=>m.type==='navigate')
    assert.deepEqual(first,{type:'navigate',room,operation:'previous',grant:13,sequence:1})
    assert.equal(mac.input(room,{...first,operation:'other'}),false)
    assert.equal(mac.input('wrong',first),false)
    await delay(250)
    await guest.focus('video')
    await guest.keyboard.press('PageDown')
    await waitFor(m=>m.operation==='next' && m.sequence===2)
    await delay(250)
    await guest.locator('video').hover()
    await guest.mouse.wheel(0,100)
    await waitFor(m=>m.operation==='down' && m.sequence===3)
    assert(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    emit({room,type:'state',phase:1,grant:0})
    await guest.waitForSelector('#navigation',{state:'hidden'})
    assert.equal(mac.input(room,{...first,sequence:4}),false)
    emit({room,type:'stop'})
    await host.waitForSelector('#stage:visible')
    await guest.waitForSelector('#stage:visible')
    console.log('PASS 合成窗口、一次性绑定、双端 WebRTC、助手授权模拟、触屏按钮、翻页键、滚轮、收回、清屏')
} finally {
    await browser.close()
    server.close()
    server.closeAllConnections()
}
