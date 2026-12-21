import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../../代码/项目代码/', import.meta.url))
const checks = fileURLToPath(new URL('.', import.meta.url))
const modes = process.argv.slice(2)
const read = path => readFileSync(join(root, path), 'utf8')
for (const mode of modes) assert(['ios','android'].includes(mode), 'Use ios and/or android')
for (const platform of ['MacOS','WindowsOS','AlibabaCloudLinux','Debian','RockyLinux','Ubuntu']) {
  const config = read(platform + '/CMakeLists.txt')
  assert(config.includes('set(JR_PLATFORM "' + platform + '")'))
  assert(config.includes('include(../DesktopCommon/Desktop.cmake)'))
}
assert(read('Web/App.mjs').includes('/sdk/Peer.mjs'))
assert(read('iOS/JobsRemote.xcodeproj/project.pbxproj').includes('JobsSwiftDSL@Pods/WebKit/WKPreferences.swift'))
assert(read('Android/AndroidManifest.xml').includes('android:usesCleartextTraffic="false"'))
const harmony = JSON.parse(read('HarmonyOS/entry/src/main/module.json5'))
assert.deepEqual(harmony.module.requestPermissions, [{name:'ohos.permission.INTERNET'}])
assert(read('HarmonyOS/entry/src/main/ets/pages/Index.ets').includes('incognitoMode: true'))
console.log('10 platform entries present')
const work = mkdtempSync(join(tmpdir(), 'JobsRemote-Routes-'))
const run = (tool, ...args) => execFileSync(tool, args, {cwd:work, stdio:'inherit'})
try {
  if (modes.includes('android')) {
    run('javac', '-encoding', 'UTF-8', '-d', work, join(root,'Android/ServiceAddress.java'), join(checks,'RouteTests.java'))
    run('java', '-cp', work, 'com.jobs.jobsremote.RouteTests')
  }
  if (modes.includes('ios')) {
    run('swiftc', join(root,'iOS/ServiceAddress.swift'), join(checks,'RouteTests.swift'), '-o', 'routes')
    run(join(work,'routes'))
  }
} finally {
  rmSync(work, {recursive:true,force:true})
}
