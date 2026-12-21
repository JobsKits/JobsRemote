import {once} from 'node:events'
import assert from 'node:assert/strict'
import {createPreview} from '../../部署/Serve.mjs'
const server=createPreview()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const root='http://127.0.0.1:'+server.address().port
async function call(data,status=200,origin=root) {
    const r=await fetch(root+'/signal',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)})
    assert.equal(r.status,status)
    if (r.ok) return r.json()
}
try {
    await call({action:'create'},403,'https://example.invalid')
    await call({action:'create',padding:'a'.repeat(66000)},413)
    const {id,ticket,invite}=await call({action:'create'})
    const host={id,ticket}
    await call({...host,action:'publish',desc:{type:'offer',sdp:'test'}},410)
    const guest=await call({id,ticket:invite,action:'join'})
    assert.equal(guest.code,(await call({...host,action:'poll'})).code)
    await call({id,ticket:invite,action:'join'},410)
    await call({id,ticket:invite,action:'poll'},410)
    await call({...guest,action:'publish',desc:{type:'answer',sdp:'test'}},410)
    await call({...guest,action:'publish',desc:{type:'offer',sdp:'test'}},410)
    await call({...host,action:'publish',desc:{type:'offer',sdp:'test'}},410)
    await call({...guest,action:'approve'},410)
    await call({...host,action:'approve'})
    await call({...host,action:'approve'},410)
    await call({...host,action:'publish',desc:{type:'offer',sdp:'test'}})
    assert.equal((await call({...guest,action:'poll'})).desc.type,'offer')
    await call({...host,action:'publish',desc:{type:'offer',sdp:'test'}},410)
    await call({...guest,action:'publish',desc:{type:'answer',sdp:'ok'}})
    assert.equal((await call({...host,action:'poll'})).desc.sdp,'ok')
    await call({...guest,action:'end'})
    await call({...host,action:'poll'},410)
    const rooms=await Promise.all(Array.from({length:64},()=>call({action:'create'})))
    assert.equal(new Set(rooms.map(r=>r.id)).size,64)
    await call({action:'create'},410)
    await Promise.all(rooms.map(({id,ticket})=>call({action:'end',id,ticket})))
    await call({action:'create'})
    console.log('PASS 同源、请求上限、单次邀请、身份隔离、协商顺序、回收、64 个临时房间')
} finally {
    server.close()
    server.closeAllConnections()
}
