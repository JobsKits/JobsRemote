// Launched only by the local XCTest with a unique, synthetic PDF.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline'
import {Writable} from 'node:stream'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {createPreview} from '../../部署/Serve.mjs'
import {presenter} from '../../部署/Mac.mjs'
import {startTurn} from '../中继/Turn.mjs'

const title=process.argv[2]
const fixture=title.match(/JR-[0-9a-f-]{36}/i)?.[0]
assert(fixture)
const require=createRequire(process.env.JOBS_WEB_DEPS?resolve(process.env.JOBS_WEB_DEPS,'package.json'):new URL('../../代码/项目依赖/JobsRemoteKits/官网/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const relay=process.env.JR_WINDOW_RELAY==='1'?await startTurn():null
const child=spawn(fileURLToPath(new URL('../../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/.build/release/JobsPresenter',import.meta.url)),
    [],{stdio:['pipe','pipe','inherit'],env:{HOME:process.env.HOME,PATH:'/usr/bin:/bin'}})
console.log(child.pid)
let open
const link=new Promise(resolve=>{open=resolve})
const output=new Writable({write(data,encoding,done){
    const note=JSON.parse(data.toString())
    if (note.type==='open') open(new URL(note.url).hash)
    else child.stdin.write(data)
    done()
}})
const lines=createInterface({input:child.stdout})
const mac=presenter('http://127.0.0.1',lines,output)
const server=createPreview(undefined,relay?{policy:'relay',urls:relay.urls,secret:relay.secret}:{},mac)
let browser
const deadline=setTimeout(()=>{child.stdin.end();process.exit(1)},35000)
try {
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const origin='http://127.0.0.1:'+server.address().port
    browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        args:['--disable-background-networking','--auto-select-window-capture-source-by-title='+fixture,'--enable-usermedia-screen-capturing']})
    const host=await browser.newPage()
    host.setDefaultTimeout(9500)
    await host.goto(origin+'/app/'+await link)
    await host.click('#pdf')
    await host.waitForSelector('#link:visible')
    const match=await host.evaluate(title=>{
        const track=document.querySelector('video').srcObject?.getVideoTracks()[0]
        return track?.getSettings().displaySurface==='window' && track.label===title
    },process.argv[3])
    assert(match,'无法识别生成的 PDF，终止本机测试')
    const guest=await browser.newPage()
    guest.setDefaultTimeout(8500)
    await guest.goto(await host.inputValue('#link'))
    await guest.click('#join')
    await host.click('#allow')
    await guest.waitForFunction(()=>document.querySelector('video')?.currentTime>0)
    for (const page of [guest,host]) {
        await page.locator('#route').filter({hasText:relay?'中继':'直连'}).waitFor()
    }
    await guest.click('#ask')
    await host.locator('#status').filter({hasText:'切回'}).waitFor()
    console.log('paired')
    await guest.click('[data-nav=next]')
    await guest.waitForSelector('#navigation',{state:'hidden'})
    await host.click('#stop')
    await guest.waitForSelector('#stage:visible')
    console.error('PASS',relay?'强制中继':'直连','浏览器真实 PDF 画面、原生助手授权、翻页、收回、停止')
} finally {
    child.stdin.end()
    await browser?.close()
    server.close()
    server.closeAllConnections()
    await relay?.stop()
    clearTimeout(deadline)
}
