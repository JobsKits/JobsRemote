import {ScreenPeer} from '/sdk/Peer.mjs'
import {createDesk,loadSession,clearVideo} from '/sdk/Desk.mjs'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),video=document.querySelector('video')
const localOnly=['127.0.0.1','localhost'].includes(location.hostname)
const hint=$('hint').textContent
const buttons='join allow ask grant deny revoke stop'.split(' ')
let current,requiresKey=false
function route(a,path) {
    if (current!==a) return
    $('route').hidden=false
    $('route').textContent='媒体路径 · '+({relay:'中继',direct:'直连',unknown:'待确认'}[path])
}
function controls(...names) {
    for(const name of buttons) $(name).hidden=!names.includes(name)
}
function status(text){$('status').textContent=text}
function signal({id,ticket},action,data={}) {
    return fetch('/signal',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,id,ticket,...data}),keepalive:action==='end',signal:AbortSignal.timeout(10000)})
        .then(response=>{if(!response.ok) throw Error('expired');return response.json()})
}
function end(a,message='本次协作已结束，旧邀请已失效') {
    if (!a || a!==current) return
    current=null
    clearTimeout(a.timer)
    clearInterval(a.watch)
    clearTimeout(a.timeout)
    a.s?.dispose()
    a.peer?.close()
    a.desk?.close()
    a.track?.stop()
    clearVideo(video)
    if (a.auth) signal(a.auth,'end').catch(()=>{})
    video.classList.remove('enabled')
    video.onclick=video.onplaying=video.onkeydown=video.onwheel=null
    video.removeAttribute('tabindex')
    $('navigation').hidden=$('presenter').hidden=true
    $('navigation').onclick=null
    $('link').value=$('code').textContent=''
    $('invite').hidden=$('confirm').hidden=video.hidden=canvas.hidden=true
    $('headline').textContent='一起看，一起解决'
    $('hint').textContent=hint
    $('stage').hidden=false
    $('route').hidden=true
    $('access').hidden=!requiresKey
    controls()
    status(message)
}
function unavailable(a,error) {
    if (a.native && !a.native.phase) return end(a,'未能核对 PDF 窗口或助手权限。请重新发起，或使用普通共享仅供观看。')
    if (error?.name==='NetworkError' && a.relay) return end(a,'仅中继模式下未能连接中继，已停止共享。')
    end(a,a.connected
        ? '对端已退出、连接中断或已达 30 分钟上限。本次协作已停止，请重新邀请。'
        : '未能连接或邀请已失效。请检查网络和中继配置后重新邀请。')
}
$('stop').onclick=()=>end(current)
window.addEventListener('pagehide',()=>end(current))
$('copy').onclick=async()=>{
    try {await navigator.clipboard.writeText($('link').value);status('链接已复制，请只发给信任的人。')}
    catch {$('link').select();status('已选中链接，请手动复制。')}
}
function begin(host) {
    $('stage').hidden=true
    $('stop').textContent=host?'停止共享':'退出观看'
    controls('stop')
    const a=current={host}
    a.timeout=setTimeout(()=>unavailable(a),120000)
    return a
}
function confirm(a,code) {
    if (a.code || !code) return
    a.code=code
    $('invite').hidden=true
    $('link').value=''
    $('confirm').hidden=false
    $('code').textContent=code
    if (a.host) {
        controls('allow','stop')
        status('有人请求观看。核对一致后再允许，不认识对方请停止共享。')
    } else {
        status('等待共享者确认。数字不一致请立即退出。')
    }
}
async function poll(a) {
    if (a!==current) return
    try {
        const reply=await signal(a.auth,'poll',{received:a.received})
        if (a!==current) return
        confirm(a,reply.code)
        if (reply.native && a.native) {
            a.native=reply.native
            if (a.native.phase && !a.code) $('invite').hidden=false
            shareState(a)
        }
        if (reply.desc && !a.received) {
            a.received=true
            if (a.host) await a.peer.receive(reply.desc)
            else {
                a.relay=reply.ice?.iceTransportPolicy==='relay'
                a.peer=a.makePeer(reply.ice)
                const answer=await a.peer.describe(reply.desc)
                if (a===current) await signal(a.auth,'publish',{desc:answer})
            }
        }
        if (current===a) a.timer=setTimeout(()=>poll(a),a.native?350:a.connected?1800:450)
    } catch (error) {unavailable(a,error)}
}
function connected(a) {
    if (current!==a) return
    clearTimeout(a.timeout)
    a.connected=true
    if (a.host) {
        $('headline').textContent=a.desk?'正在共享练习桌面':'正在共享屏幕'
        $('hint').textContent='画面正在传送。预览会话最长 30 分钟，随时可以停止。'
    }
    $('confirm').hidden=true
}
function shareState(a,message) {
    if (!a.connected || current!==a) return
    if (a.native) {
        const {phase,grant}=a.native
        if (a.phase===phase && a.grant===grant) return
        if (a.peer.send({type:'state',phase,grant,pdf:true})) {
            a.phase=phase
            a.grant=grant
        }
        controls('stop')
        status(['','对方仅可观看。','请切回共享的 PDF，在 Mac 浮窗核对请求。','已允许翻页和滚动，可在 Mac 浮窗随时收回。'][phase])
        return
    }
    const phase=a.s.state
    if (a.phase===phase && !message) return
    controls(...(phase===2?['grant','deny']:phase===3?['revoke']:[]),'stop')
    if (a.peer.send({type:'state',phase,practice:!!a.desk,grant:phase===3?a.grant:0})) a.phase=phase
    status(message || ['','对方仅可观看','对方申请控制练习桌面，请确认。','已授权 30 秒，可随时收回。'][phase])
}
$('allow').onclick=async()=>{
    const a=current
    if (!a?.host || !a.code || a.peer || !a.s.start()) return
    controls('stop')
    $('confirm').hidden=true
    $('headline').textContent='已同意共享'
    $('hint').textContent='正在向已确认的观看者发送画面。随时可以停止。'
    status('正在建立加密连接…')
    try {
        const {ice}=await signal(a.auth,'approve')
        if (current!==a) return
        a.relay=ice?.iceTransportPolicy==='relay'
        a.peer=new ScreenPeer({...ice,onRoute:path=>route(a,path),track:a.track,onClose:()=>unavailable(a),onReady:()=>{
            connected(a)
            shareState(a)
            a.watch=setInterval(()=>shareState(a),200)
        },onMessage:m=>{
            if (a!==current) return
            if (a.native && ['request','navigate'].includes(m.type)) {
                if (a.sending || (m.type==='navigate' && a.native.phase!==3)) return
                a.sending=true
                signal(a.auth,'input',{input:m}).catch(()=>unavailable(a)).finally(()=>{a.sending=false})
                return
            }
            if (!a.desk) return
            if (m.type==='request' && a.s.request()) shareState(a)
            if (m.type==='point') {
                const point=a.s.accept(m,960,540)
                if (point) a.desk.move(point)
            }
        }})
        const desc=await a.peer.describe()
        if (current===a) await signal(a.auth,'publish',{desc})
    } catch (error) {unavailable(a,error)}
}
$('grant').onclick=()=>{
    const a=current
    if (!a?.desk || a.s.state!==2) return
    a.grant=a.s.grant()
    shareState(a)
}
$('deny').onclick=()=>{if(current?.s.deny()) shareState(current,'已拒绝控制，保留观看。')}
$('revoke').onclick=()=>{if(current?.s.revoke()) shareState(current,'已收回控制，保留观看。')}
async function publish(practice,presenter) {
    if (current) return
    const hostKey=$('hostKey').value
    if (requiresKey && !hostKey) return $('hostKey').focus()
    $('hostKey').value=''
    $('access').hidden=true
    const a=begin(true)
    $('presenter').hidden=true
    if (presenter) a.native={phase:0,grant:0}
    try {
        if (practice) {
            a.desk=createDesk(canvas)
            a.track=a.desk.stream.getVideoTracks()[0]
            canvas.hidden=false
        } else {
            const stream=await navigator.mediaDevices.getDisplayMedia({video:presenter?{displaySurface:'window'}:true,
                audio:false,surfaceSwitching:'exclude'})
            if (current!==a) return stream.getTracks().forEach(t=>t.stop())
            a.track=stream.getVideoTracks()[0]
            if (presenter && (a.track.getSettings().displaySurface!=='window' || !/^window:[1-9]\d{0,9}:0$/.test(a.track.label))) {
                return end(a,'需要单独选择“预览”的 PDF 窗口。请在 Mac 浮窗重新发起。')
            }
            a.track.onmute=()=>{if (presenter) end(a,'窗口已不可用，已停止本次共享。')}
            video.srcObject=stream
            video.hidden=false
        }
        a.track.onended=()=>end(a,'已从系统停止共享')
        const s=await loadSession()
        if (current!==a) return s.dispose()
        a.s=s
        const {id,ticket,invite}=await signal({},'create',{hostKey,presenter,label:presenter?a.track.label:undefined})
        if (current!==a) return signal({id,ticket},'end')
        a.auth={id,ticket}
        $('headline').textContent=practice?'练习桌面':'屏幕预览'
        $('hint').textContent=(localOnly?'本机模式，请在这台电脑的另一窗口打开邀请。':'')+'仅本机预览。对方请求后，须经你确认才能看到画面。'
        $('link').value=location.origin+'/app/#'+id+'.'+invite
        $('invite').hidden=!!presenter
        status('链接限一人使用。请在两分钟内完成连接。')
        poll(a)
    } catch (error) {
        end(a,error.name==='NotAllowedError'?'已取消录屏，没有发送画面。':'无法建立共享。请检查浏览器支持、权限和本地服务。')
    }
}
$('practice').disabled=$('screen').disabled=true
fetch('/options').then(r=>r.json()).then(options=>{
    requiresKey=options.requiresKey
    $('access').hidden=!requiresKey || !!invitation
    $('practice').disabled=false
    $('pdf').disabled=$('screen').disabled=!navigator.mediaDevices?.getDisplayMedia
}).catch(()=>status('无法获取服务配置，请刷新后重试。'))
$('practice').onclick=()=>publish(true)
$('screen').onclick=()=>publish(false)
if (!navigator.mediaDevices?.getDisplayMedia) {
    $('screen').disabled=true
    $('screen').textContent='当前浏览器无法发起录屏'
}
const fragment=location.hash.slice(1)
const presenterKey=/^mac\.[\w-]{43}$/.test(fragment)?fragment.slice(4):null
const invitation=presenterKey?'':fragment
if (presenterKey) {
    history.replaceState(null,'',location.pathname)
    $('stage').hidden=true
    $('presenter').hidden=false
    $('pdf').disabled=true
    $('pdf').onclick=()=>publish(false,presenterKey)
} else if (invitation) {
    history.replaceState(null,'',location.pathname)
    $('stage').hidden=true
    $('headline').textContent='有人邀请你观看'
    $('hint').textContent='仅加入来自熟人的会话。你不需要共享自己的屏幕，也不需要开启摄像头。'
    status('点击请求后，请与邀请人核对数字。')
    controls('join')
    $('join').onclick=async()=>{
        if (current) return
        const a=begin(false)
        try {
            const [id,ticket]=invitation.split('.')
            const auth=await signal({id,ticket},'join')
            if (a!==current) return signal(auth,'end')
            a.auth={id,ticket:auth.ticket}
            confirm(a,auth.code)
            const s=await loadSession()
            if (current!==a) return s.dispose()
            a.s=s
            let grant=0, seq=0
            a.makePeer=ice=>new ScreenPeer({...ice,onRoute:path=>route(a,path),onClose:()=>unavailable(a),onReady:()=>connected(a),
                onVideo:stream=>{
                    video.onplaying=()=>{
                        if (current!==a) return
                        $('headline').textContent='正在观看'
                        $('hint').textContent='对方停止共享时，画面自动清除。'
                        a.playing=true
                        $('ask').hidden=!((a.practice || a.pdf) && a.phase===1)
                    }
                    video.srcObject=stream
                    video.hidden=false
                },onMessage:m=>{
                    if (m.type!=='state' || current!==a) return
                    a.practice=m.practice===true
                    a.pdf=m.pdf===true
                    a.phase=m.phase
                    grant=(a.practice || a.pdf) && m.phase===3 ? m.grant : 0
                    video.classList.toggle('enabled',!!grant && a.practice)
                    $('navigation').hidden=!(a.pdf && grant)
                    if (a.pdf && grant) video.tabIndex=0
                    else video.removeAttribute('tabindex')
                    status(grant?(a.pdf?'已获准翻页和滚动。聚焦画面可使用翻页键。':'已获准操作，点击练习画面移动光标。'):m.phase===2?'等待确认控制请求':'仅观看')
                    controls(...((a.practice || a.pdf) && m.phase===1 && a.playing?['ask']:[]),'stop')
                }})
            $('ask').onclick=()=>a.peer.send({type:'request'})
            const navigate=operation=>{
                if (operation && grant && a.pdf && current===a) a.peer.send({type:'navigate',operation,grant,sequence:++seq})
            }
            $('navigation').onclick=e=>navigate(e.target.dataset.nav)
            video.onkeydown=e=>{
                if (!a.pdf || !grant || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
                const op={PageUp:'previous',PageDown:'next',ArrowUp:'up',ArrowDown:'down'}[e.key]
                if (op) {e.preventDefault();navigate(op)}
            }
            video.onwheel=e=>{
                if (!a.pdf || !grant || !e.deltaY || e.ctrlKey || e.metaKey) return
                e.preventDefault()
                navigate(e.deltaY>0?'down':'up')
            }
            video.onclick=e=>{
                if (!grant || !a.practice || a!==current) return
                const p=s.point(e,video,960,540)
                if (p) a.peer.send({type:'point',...p,grant,sequence:++seq})
            }
            poll(a)
        } catch {unavailable(a)}
    }
}
