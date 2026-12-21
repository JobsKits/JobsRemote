import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {createPreview} from '../../部署/Serve.mjs'

if (process.argv.length !== 3) throw Error('请传入 JobsRemote 应用内的可执行文件路径')
const server = createPreview()
server.listen(0, '127.0.0.1')
try {
  await once(server, 'listening')
  const child = spawn(resolve(process.argv[2]), ['--smoke'], {
    env: {...process.env, JR_TEST_PORT: String(server.address().port)},
    stdio:'inherit', timeout: 30000
  })
  const [code] = await once(child, 'exit')
  assert.equal(code, 0, '协作页载入、WebRTC 或退出清理失败')
  console.log('PASS desktop app, real WebEngine session, WebRTC and teardown')
} finally {
  server.close()
  server.closeAllConnections()
}
