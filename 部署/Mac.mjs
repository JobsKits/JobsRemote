import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'

// No network-facing command listener. Only the foreground child can initiate a handoff.
export function openPresenter(origin) {
    const bin=fileURLToPath(new URL('../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/.build/release/JobsPresenter',import.meta.url))
    if (process.platform!=='darwin' || !existsSync(bin)) throw Error('请先构建 MacOS 演示助手')
    const child=spawn(bin,[],{stdio:['pipe','pipe','inherit'],env:{HOME:process.env.HOME,PATH:'/usr/bin:/bin'}})
    const lines=createInterface({input:child.stdout})
    return presenter(origin,lines,child.stdin)
}

const actions=new Set(['previous','next','up','down'])
export function presenter(origin,lines,output) {
    let token,expires,id,state,last=0,deadline=0
    const live=room=>!!id && room===id && performance.now()<deadline
    const write=data=>!output.destroyed && output.writableLength<2048 && output.write(JSON.stringify(data)+'\n')
    const clear=()=>{id=token=state=undefined}
    lines.on('close',clear)
    output.on('error',clear)
    lines.on('line',line=>{
        let data
        try { data=JSON.parse(line) } catch { return }
        if (data?.type==='ready' && !id) {
            token=randomBytes(32).toString('base64url')
            expires=Date.now()+120000
            write({type:'open',url:origin+'/app/#mac.'+token})
        } else if (id && data?.room===id) {
            if (data.type==='stop') clear()
            else if (live(id) && data.type==='state' && [1,2,3].includes(data.phase)) {
                deadline=performance.now()+4000
                state={phase:data.phase,grant:data.phase===3?data.grant:0}
            }
        }
    })
    return {
        claim(room,key,label) {
            if (!key || key!==token || id || Date.now()>=expires ||
                typeof label!=='string' || !/^window:[1-9]\d{0,9}:0$/.test(label)) return false
            id=room
            token=undefined
            state={phase:0,grant:0}
            deadline=performance.now()+4000
            if (write({type:'start',room,label})) return true
            clear()
            return false
        },
        ready(room) {return live(room) && state.phase>0},
        heartbeat(room) {
            if (!live(room) || !write({type:'heartbeat',room})) return
            return state
        },
        input(room,input) {
            if (!live(room) || !input || !state) return false
            if (input.type==='request' && state.phase===1) return write({type:'request',room})
            const {operation,grant,sequence}=input
            if (input.type!=='navigate' || state.phase!==3 || state.grant!==grant || !actions.has(operation) ||
                !Number.isSafeInteger(sequence) || sequence<=0 || sequence>0xffffffff) return false
            const now=performance.now()
            if (now-last<100) return false
            last=now
            return write({type:'navigate',room,operation,grant,sequence})
        },
        release(room) {
            if (id && id===room) {
                write({type:'stop',room})
                clear()
            }
        },
        close() {clear();output.end()}
    }
}
