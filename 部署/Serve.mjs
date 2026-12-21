// Foreground preview. No public listener unless an explicit HTTPS origin and certificate are supplied.
import http from 'node:http'
import {turnProvider} from './Turn.mjs'
import {openPresenter} from './Mac.mjs'
import https from 'node:https'
import {readFileSync} from 'node:fs'
import {randomBytes, randomInt} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {kitFiles, serveFile, site} from '../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/Preview.mjs'

const files = new Map(kitFiles)
for (const [path, dir, names] of [['/', '官网', site], ['/app/', '代码/项目代码/Web', 'index.html App.mjs']]) {
    for (const name of names.split(' ')) {
        const file = new URL('../'+dir+'/'+name, import.meta.url)
        files.set(path+name, file)
        if (name==='index.html') files.set(path,file)
    }
}

const key = () => randomBytes(24).toString('base64url')
export function createPreview(tls,config,mac) {
    const turn=turnProvider(config,!!tls)
    const rooms = new Map()
    function remove(id) {
        mac?.release(id)
        rooms.delete(id)
    }
    function expire() {
        const now=Date.now()
        for (const [id,r] of rooms) {
            if (now>=r.until || now-r.hostSeen>(r.native?4500:45000) || (r.guest && now-r.guestSeen>45000)) remove(id)
        }
    }
    function signal(body) {
        expire()
        const now=Date.now()
        const {action,id,ticket,desc} = body
        if (action==='create' && rooms.size<64 && turn.authorize(body.hostKey)) {
            const id=key(), host=key(), invite=key()
            const native=body.presenter!==undefined
            if (native && !mac?.claim(id,body.presenter,body.label)) return
            rooms.set(id,{host,invite,native,hostSeen:now,until:now+120000})
            return {id,ticket:host,invite}
        }
        const room=rooms.get(id)
        if (!room || !ticket) return
        if (action==='join' && room.invite===ticket && !room.guest) {
            delete room.invite
            room.guest=key()
            room.guestSeen=now
            room.code=String(randomInt(100000,1000000))
            return {id,ticket:room.guest,code:room.code}
        }
        const host=room.host===ticket
        if (!host && room.guest!==ticket) return
        if (action==='end') { remove(id); return {} }
        if (action==='input' && host && room.native && room.answer) {
            return {ok:mac.input(id,body.input)}
        }
        if (room.native && ['approve','publish'].includes(action) && !mac.ready(id)) return
        if (action==='approve' && host && room.guest && !room.approved) {
            room.approved=true
            return {ice:turn.issue()}
        }
        if (action==='publish' && room.approved) {
            if (!room.guest || typeof desc?.sdp!=='string' || desc.sdp.length>48000) return
            if (host && desc.type==='offer' && !room.offer) room.offer={type:'offer',sdp:desc.sdp}
            else if (!host && desc.type==='answer' && room.offer && !room.answer) {
                room.answer={type:'answer',sdp:desc.sdp}
                room.until=now+1800000
            } else return
            return {}
        }
        if (action!=='poll') return
        if (host) room.hostSeen=now
        else room.guestSeen=now
        const pending=body.received ? undefined : host ? room.answer : room.offer
        if (!host && pending && !room.ice) room.ice=turn.issue()
        const native=host && room.native ? mac.heartbeat(id) : undefined
        if (host && room.native && !native) {remove(id);return}
        return {code:room.code,desc:pending,ice:!host && pending ? room.ice : undefined,native}
    }
    async function handler(req,res) {
        const secure=!!tls
        const host=req.headers.host
        const origin=secure ? tls.origin : 'http://'+host
        const send=(status,body='')=>{res.writeHead(status);res.end(body)}
        res.setHeader('Cache-Control','no-store')
        res.setHeader('Referrer-Policy','no-referrer')
        res.setHeader('X-Content-Type-Options','nosniff')
        res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
        res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; script-src 'self' 'wasm-unsafe-eval'"+(req.url.startsWith('/offline/')?" 'unsafe-inline'":"")+"; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:")
        if (secure ? 'https://'+host!==origin : !/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return send(403)
        try {
            if (req.url==='/options' && req.method==='GET') {
                res.setHeader('Content-Type','application/json')
                return send(200,JSON.stringify({requiresKey:turn.requiresKey}))
            }
            if (req.url==='/signal' && req.method==='POST') {
                if (req.headers.origin!==origin || req.headers['content-type']!=='application/json') return send(403)
                let data=''
                req.setEncoding('utf8')
                for await (const part of req) {
                    data+=part
                    if (data.length>65536) return send(413)
                }
                const result=signal(JSON.parse(data))
                res.setHeader('Content-Type','application/json')
                return result ? send(200,JSON.stringify(result)) : send(410,'{}')
            }
            return serveFile(req,res,files)
        } catch { return send(400) }
    }
    const server=tls ? https.createServer(tls,handler) : http.createServer(handler)
    const timer=setInterval(expire,5000).unref()
    server.on('close',()=>{ clearInterval(timer);rooms.clear();mac?.close() })
    return server
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
    const {JR_ORIGIN,JR_KEY,JR_CERT,PORT}=process.env
    const url=new URL(JR_ORIGIN||'http://127.0.0.1:'+(PORT||4280))
    if (JR_ORIGIN && url.protocol!=='https:') throw Error('指定跨设备地址时请使用 HTTPS')
    const tls=JR_ORIGIN && {origin:url.origin,key:readFileSync(JR_KEY),cert:readFileSync(JR_CERT)}
    const {JR_TURN_URLS,JR_TURN_SECRET,JR_ICE_POLICY,JR_HOST_KEY}=process.env
    const server=createPreview(tls,{urls:JR_TURN_URLS?.split(',').map(url=>url.trim()),
        secret:JR_TURN_SECRET,policy:JR_ICE_POLICY,hostKey:JR_HOST_KEY},
        process.argv.includes('--mac')?openPresenter(url.origin):undefined)
    server.on('error',e=>{console.error('启动失败',e.code);process.exitCode=1})
    server.listen(Number(url.port||443),url.hostname,()=>{
        console.log('JobsRemote  '+url.origin+'/app/\n独立演练    '+url.origin+'/demo/\n产品官网    '+url.origin+'/\n开发者官网  '+url.origin+'/kits/\n关闭此运行终端，服务将结束')
    })
    for (const event of ['SIGINT','SIGTERM','SIGHUP']) process.once(event,()=>{
        server.close()
        server.closeAllConnections()
    })
}
