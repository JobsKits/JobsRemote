// Build in isolation, then run the product tests against the files extracted from the ZIP.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {once} from 'node:events'

const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)))
const [destination, ...extra] = process.argv.slice(2)
assert(destination && !extra.length, 'Usage: node .github/Distribution/build.mjs <new-directory>')
const output = resolve(destination)
assert(!existsSync(output), 'Use a new output directory')
const name = 'JobsRemote-Web.zip'
assert.deepEqual(JSON.parse(readFileSync(new URL('assets.json', import.meta.url))), [name])
const kitRoot = '代码/项目依赖/JobsRemoteKits'
const examples = kitRoot + '/代码/接入示例'
const kit = kitRoot + '/代码/项目代码'
const kitSite = kitRoot + '/官网'
const home = '官网'
const group = (dir, names) => names.split(' ').map(file => dir + '/' + file)
const assets = 'index.html Mark.svg Style.css App.js THREE.txt'
const runtime = [
  ...group('部署', 'Serve.mjs Mac.mjs Turn.mjs'),
  ...group('代码/项目代码/Web', 'App.mjs index.html'),
  ...group(examples + '/Web', 'Preview.mjs Demo.mjs index.html'),
  ...group(kit + '/Packages/Web', 'Session.mjs Peer.mjs Desk.mjs View.css'),
  kitSite + '/Results.json'
]
const generated = [
  ...group(home, assets), ...group(kitSite, assets),
  kit + '/Core/Dist/remote.wasm', examples + '/Web/Embedded/index.html', 'README.txt'
]
const inputs = [
  ...group(kit + '/Core', 'Build.mjs Include/JobsRemoteKits.h Sources/Session.rs Sources/Mapping.cpp'),
  ...group(examples + '/Web', 'BuildEmbedded.mjs Source/Offline.html'),
  ...group(kitSite, 'build.mjs Src/App.js Src/Page.mjs Src/Engineering.mjs Src/Style.css Src/Scene.js')
]
const checks = [
  kit + '/Core/Tests/Wasm.mjs',
  ...group('测试/信令', 'Verify.mjs Turn.mjs Presenter.mjs'),
  kitSite + '/verify.mjs',
  ...group('测试/浏览器', 'Verify.mjs Presenter.mjs'),
  '测试/中继/Verify.mjs', '测试/浏览器/Relay.mjs'
]

function stage(target, files) {
  for (const file of files) {
    const source = join(root, file)
    assert.equal(realpathSync(source), source, 'Unexpected link: ' + file)
    assert(lstatSync(source).isFile(), file)
    const dest = join(target, file)
    mkdirSync(dirname(dest), {recursive: true})
    copyFileSync(source, dest)
  }
}

async function smoke(target) {
  const {createPreview} = await import(pathToFileURL(join(target, '部署/Serve.mjs')))
  const server = createPreview()
  server.listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port
    for (const path of ['/', '/app/', '/kits/', '/demo/', '/offline/', '/sdk/remote.wasm']) {
      const response = await fetch(base + path)
      assert.equal(response.status, 200, path)
      assert((await response.arrayBuffer()).byteLength > 0, path)
    }
    assert.equal((await fetch(base + '/部署/Serve.mjs')).status, 404)
  } finally {
    server.close()
    server.closeAllConnections()
  }
}

const work = mkdtempSync(join(tmpdir(), 'JobsRemote-product-'))
const source = join(work, 'source')
const unpacked = join(work, 'unpacked')
const archive = join(work, name)
const env = {
  ...process.env, COPYFILE_DISABLE: '1', TMPDIR: work, GOWORK: 'off', CGO_ENABLED: '0',
  JOBS_WEB_DEPS: resolve(process.env.JOBS_WEB_DEPS || join(root, kitSite)),
  JOBS_TURN_BIN: join(work, 'turn-local'), JR_RELAY_LOAD: '1'
}
function run(cwd, executable, ...args) {
  execFileSync(executable, args, {
    cwd, stdio: 'inherit', timeout: 480000,
    env: {...env, JOBS_REMOTE_SITE: join(cwd, home)}
  })
}

try {
  stage(source, [...runtime, ...inputs])
  mkdirSync(join(source, home), {recursive: true})
  run(source, process.execPath, kit + '/Core/Build.mjs', 'wasm32-unknown-unknown')
  run(source, process.execPath, examples + '/Web/BuildEmbedded.mjs')
  run(source, process.execPath, kitSite + '/build.mjs')
  writeFileSync(join(source, 'README.txt'), [
    'JobsRemote · 网页体验版',
    '完整解压到新目录，保留中文文件名。在解压目录使用 Node.js 24 运行 node 部署/Serve.mjs。',
    '打开 http://127.0.0.1:4280/app/ ，用另一窗口接受一次性邀请。共享前请核对数字和窗口内容。',
    '默认仅本机访问。屏幕共享只允许观看，练习画布支持申请和撤销操作。按 Ctrl+C 停止服务。',
    '产品官网 / ，开发者官网 /kits/ ，双端演练 /demo/ ，离线练习 /offline/ 。',
    '不含原生演示助手、网络中继或证书。两站使用 Three.js，授权见各站目录中的 THREE.txt。',
    ''
  ].join('\n'))
  const expected = [...runtime, ...generated].sort()
  // bsdtar marks UTF-8 paths explicitly so Windows extractors keep the Chinese directory names.
  run(source, 'bsdtar', '--format', 'zip', '-cf', archive, ...runtime, ...generated)
  assert(readFileSync(archive).readUInt16LE(6) & 0x800, 'ZIP paths require a UTF-8 locale')
  run(work, 'unzip', '-tq', archive)
  run(work, 'unzip', '-q', archive, '-d', unpacked)
  const files = readdirSync(unpacked, {recursive: true}).filter(file => !lstatSync(join(unpacked, file)).isDirectory())
  assert.deepEqual(files.sort(), expected)
  for (const file of files) {
    const path = join(unpacked, file)
    assert(lstatSync(path).isFile() && lstatSync(path).size > 0, file)
    assert(readFileSync(path).equals(readFileSync(join(source, file))), file)
  }
  await smoke(unpacked)
  // Add fixtures only to the verified extraction. No compiler, test credentials or logs in the archive.
  stage(unpacked, [...checks, '测试/中继/Turn.mjs',
    ...group('测试/中继', 'go.mod go.sum main.go main_test.go')])
  const go = process.env.GO || 'go'
  const relay = join(unpacked, '测试/中继')
  run(relay, go, 'test', '-mod=readonly', './...')
  run(relay, go, 'build', '-mod=readonly', '-trimpath', '-buildvcs=false', '-o', env.JOBS_TURN_BIN, '.')
  for (const check of checks) run(unpacked, process.execPath, check)
  mkdirSync(dirname(output), {recursive: true})
  mkdirSync(output)
  copyFileSync(archive, join(output, name))
  console.log('Verified', name, expected.length, 'files')
} finally {
  rmSync(work, {recursive: true, force: true})
}
