// Build unsigned. The development machine and CI retain their own signing policies.
import {execFileSync} from 'node:child_process'
import {cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const source = fileURLToPath(new URL('.', import.meta.url))
const root = resolve(source, '../../..')
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
if (!sdk) throw Error('请先设置 ANDROID_HOME')
const jar = join(sdk, 'platforms/android-36/android.jar')
const tool = name => join(sdk, 'build-tools/36.0.0', name + (process.platform === 'win32' ? '.exe' : ''))
const out = resolve(process.argv[2] || join(root, '发布包/Android'))
const apk = join(out, 'JobsRemote-unsigned.apk')
if (existsSync(apk)) throw Error('请指定新的输出目录')
const work = mkdtempSync(join(tmpdir(), 'JobsRemote-APK-'))
const run = (name, ...args) => execFileSync(name, args, {cwd:work, stdio:'inherit'})
try {
  mkdirSync(join(work, 'classes'))
  run('javac', '-encoding', 'UTF-8', '--release', '8', '-cp', jar, '-d', 'classes',
      join(source,'ServiceAddress.java'), join(source,'RemoteActivity.java'))
  const classes = readdirSync(join(work,'classes'), {recursive:true}).filter(p => p.endsWith('.class'))
  run('java', '-cp', join(sdk,'build-tools/36.0.0/lib/d8.jar'), 'com.android.tools.r8.D8',
      '--min-api', '29', '--lib', jar, ...classes.map(p => join('classes',p)))
  run(tool('aapt2'), 'link', '--manifest', join(source,'AndroidManifest.xml'), '-I', jar, '-o', 'app.apk')
  run('jar', 'uf', 'app.apk', 'classes.dex')
  run(tool('zipalign'), '-f', '4', 'app.apk', 'ready.apk')
  run(tool('zipalign'), '-c', '4', 'ready.apk')
  run(tool('aapt2'), 'dump', 'badging', 'ready.apk')
  mkdirSync(out, {recursive:true})
  cpSync(join(work,'ready.apk'), apk, {force:false,errorOnExist:true})
  console.log(apk)
} finally {
  rmSync(work, {recursive:true,force:true})
}
