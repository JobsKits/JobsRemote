// Compare only our exact release payload. Never replace a host's changes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const here=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(here,'../..')
const hosts=resolve(process.argv[2]||resolve(root,'../../JobsBaseConfig'))
const oc=resolve(process.argv[3]||resolve(hosts,'../JobsOCBaseConfigDemo@ByPods'))
const payload=readFileSync(join(root,'代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/Embedded/index.html'),'utf8')
const binary=readFileSync(join(root,'代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/Dist/remote.wasm'))
assert(payload.includes(binary.toString('base64')),'内嵌模块需要更新')
const directory='Demo@JobsRemoteKits/JobsRemoteKitsDemo.html'
const objectiveC='JobsOCBaseConfigDemo/业务逻辑/Demo@功能列表/Section@数据、网络与文本/'+directory
const list={
    AndroidJava:'demos/src/main/assets/jobsremote.html',
    AndroidKotlin:'demos/src/main/assets/jobsremote.html',
    Flutter:'lib/pages/demos/Section@微应用与容器技术学习/Demo@JobsRemoteKits远程协作/index.html',
    HarmonyOSArkTS:'entry/src/main/resources/rawfile/jobsremote.html',
    HarmonyOSCangjie:'entry/src/main/resources/rawfile/jobsremote.html',
    JavaScript:'public/JobsRemoteKits/index.html',
    OC:objectiveC,
    RN:'JobsByRNPackages/JobsRNContainers/src/Sections/micro-apps/JobsRemoteKits.json',
    Swift:'JobsSwiftBaseConfigDemo/业务逻辑/控制器/Demo@功能列表根目录/Section@系统能力与硬件通信/'+directory,
    SwiftUI:'JobsSwiftUIBaseConfigDemo/Demos/Section@实用UI@Sys/'+directory,
    UniApp:'src/static/JobsRemoteKits/index.html',
    Vue3:'public/JobsRemoteKits/index.html',
    OCByPods:objectiveC
}
const modules=readFileSync(join(hosts,'.gitmodules'),'utf8')
const paths=Object.keys(list).slice(0,-1).map(k=>'JobsBaseConfig@Jobs'+k+'BaseConfigDemo')
assert.deepEqual([...modules.matchAll(/^\s*path\s*=\s*(.+)$/gm)].map(m=>m[1].trim()).sort(),paths.sort())
for(const [name,path] of Object.entries(list)) {
    const dir=name==='OCByPods'?oc:join(hosts,'JobsBaseConfig@Jobs'+name+'BaseConfigDemo')
    const source=readFileSync(join(dir,path),'utf8')
    const actual=name==='RN'?JSON.parse(source).html:source
    assert(actual===payload,name+' 离线文件和组件版本不同')
    console.log(name,'OK')
}
console.log('13 host payloads OK',createHash('sha256').update(payload).digest('hex'))
