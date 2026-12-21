import assert from 'node:assert/strict'
import {randomBytes,createHmac} from 'node:crypto'
import {once} from 'node:events'
import {turnProvider} from '../../部署/Turn.mjs'
import {createPreview} from '../../部署/Serve.mjs'

const secret=randomBytes(32).toString('hex')
const hostKey=randomBytes(32).toString('hex')
const urls=['turn:localhost:3478?transport=udp','turns:localhost:443?transport=tcp']
for (const config of [{policy:'relay'},{urls},{secret},{secret,urls,hostKey:secret},
    ...['https://x','turn:foo@host','turn:redacted:65536','turns:x?transport=udp'].map(url=>({secret,urls:[url]}))]) {
    assert.throws(()=>turnProvider(config))
}
assert.throws(()=>turnProvider({secret,urls},true))
const server=createPreview(undefined,{secret,urls,hostKey,policy:'relay'})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const root='http://127.0.0.1:'+server.address().port
async function call(auth,action,status=200) {
    const res=await fetch(root+'/signal',{method:'POST',headers:{Origin:root,'Content-Type':'application/json'},
        body:JSON.stringify({...auth,action})})
    assert.equal(res.status,status)
    const text=await res.text()
    assert(!text.includes(hostKey) && !text.includes(secret))
    return JSON.parse(text)
}
try {
    assert.deepEqual(await (await fetch(root+'/options')).json(),{requiresKey:true})
    await call({},'create',410)
    await call({hostKey:'wrong'},'create',410)
    const {id,ticket,invite}=await call({hostKey},'create')
    const host={id,ticket}
    await call(host,'approve',410)
    const guest=await call({id,ticket:invite},'join')
    assert(!guest.ice)
    await call(guest,'approve',410)
    assert(!(await call(guest,'poll')).ice)
    const a=(await call(host,'approve')).ice
    assert(!(await call(guest,'poll')).ice)
    await call({...host,desc:{type:'offer',sdp:'test'}},'publish')
    const b=(await call(guest,'poll')).ice
    assert.notEqual(a.iceServers[0].username,b.iceServers[0].username)
    assert.deepEqual(b,(await call(guest,'poll')).ice)
    assert(!(await call({...guest,received:true},'poll')).ice)
    for (const ice of [a,b]) {
        const server=ice.iceServers[0]
        assert.equal(ice.iceTransportPolicy,'relay')
        assert.deepEqual(server.urls,urls)
        const remaining=Number(server.username.split(':')[0])-Date.now()/1000
        assert(remaining>2070 && remaining<=2100)
        assert(createHmac('sha1',secret).update(server.username).digest('base64')===server.credential)
    }
    await call(host,'end')
    await call(guest,'poll',410)
    console.log('PASS 配置拒绝、发起鉴权、确认前无中继凭据、双端隔离、有效期、轮询复用、结束回收')
} finally {
    server.close()
    server.closeAllConnections()
}
