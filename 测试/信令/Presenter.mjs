import assert from 'node:assert/strict'
import {once,EventEmitter} from 'node:events'
import {PassThrough} from 'node:stream'
import {setTimeout as delay} from 'node:timers/promises'
import {createPreview} from '../../部署/Serve.mjs'
import {presenter} from '../../部署/Mac.mjs'

const lines=new EventEmitter(),output=new PassThrough()
const notes=[]
output.on('data',raw=>notes.push(JSON.parse(raw.toString())))
const mac=presenter('http://127.0.0.1',lines,output)
const server=createPreview(undefined,{},mac)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const root='http://127.0.0.1:'+server.address().port
const emit=data=>lines.emit('line',JSON.stringify(data))
async function call(action,auth,status=200) {
    const response=await fetch(root+'/signal',{method:'POST',headers:{Origin:root,'Content-Type':'application/json'},
        body:JSON.stringify({action,...auth})})
    assert.equal(response.status,status)
    return response.json()
}
try {
    emit({type:'ready'})
    const presenter=new URL(notes[0].url).hash.slice(5)
    const create={presenter,label:'window:112:0'}
    await call('create',{...create,label:'file.pdf'},410)
    await call('create',{...create,presenter:'not-issued'},410)
    const {id,ticket,invite}=await call('create',create)
    const host={id,ticket}
    await call('create',create,410)
    const guest=await call('join',{id,ticket:invite})
    await call('approve',host,410)
    emit({type:'state',room:id,phase:1})
    await call('approve',host)
    await call('publish',{...host,desc:{type:'offer',sdp:'test'}})
    await call('publish',{...guest,desc:{type:'answer',sdp:'test'}})
    await call('input',{...guest,input:{type:'request'}},410)
    assert.equal((await call('input',{...host,input:{type:'grant'}})).ok,false)
    assert.equal((await call('input',{...host,input:{type:'request'}})).ok,true)
    emit({type:'state',room:id,phase:3,grant:9})
    assert.equal((await call('poll',host)).native.phase,3)
    assert.equal((await call('poll',guest)).native,undefined)
    // The wire remains writable while the native process stops acknowledging.
    await delay(4150)
    assert.equal(mac.ready(id),false)
    assert.equal(mac.input(id,{type:'navigate',operation:'next',sequence:1,grant:9}),false)
    await call('poll',host,410)
    await call('poll',guest,410)
    assert(notes.some(m=>m.type==='stop'))
    console.log('PASS 窗口类型、未确认拒绝共享、一次性入口、角色隔离、越权拒绝、助手心跳超时')
} finally {
    server.close()
    server.closeAllConnections()
}
