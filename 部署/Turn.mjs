import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {isIP} from 'node:net'

function valid(url) {
    const match=/^(turns?):(\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::([0-9]{1,5}))?(?:\?transport=(tcp|udp))?$/i.exec(url)
    if (!match) return false
    const [,scheme,host,port,transport]=match
    if (scheme.toLowerCase()==='turns' && transport?.toLowerCase()==='udp') return false
    if (port && (+port<1 || +port>65535)) return false
    if (host.startsWith('[')) return isIP(host.slice(1,-1))===6
    return host.length<=253 && host.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
}

// The shared secret never crosses the signalling boundary. One lease per side per room.
export function turnProvider({urls=[],secret,policy='auto',hostKey}={},secure=false) {
    const enabled=urls.length>0
    if (!['auto','relay'].includes(policy) || (!enabled && (secret!==undefined || policy==='relay')) ||
        (enabled && (!urls.every(valid) || urls.length>8 || typeof secret!=='string' || secret.length<32))) {
        throw Error('中继配置无效，请检查 JR_TURN_URLS、JR_TURN_SECRET 和 JR_ICE_POLICY')
    }
    if ((secure && enabled || hostKey!==undefined) && (!hostKey || hostKey.length<32 || hostKey===secret)) {
        throw Error('请设置独立的 JR_HOST_KEY，至少 32 个字符')
    }
    function authorize(value) {
        if (!hostKey) return true
        if (typeof value!=='string') return false
        const expected=Buffer.from(hostKey),provided=Buffer.from(value)
        return provided.length===expected.length && timingSafeEqual(provided,expected)
    }
    function issue() {
        if (!enabled) return {}
        const username=(Math.floor(Date.now()/1000)+2100)+':'+randomBytes(16).toString('hex')
        const credential=createHmac('sha1',secret).update(username).digest('base64')
        return {iceTransportPolicy:policy==='relay'?'relay':'all',iceServers:[{urls,username,credential}]}
    }
    return {authorize,issue,requiresKey:!!hostKey}
}
