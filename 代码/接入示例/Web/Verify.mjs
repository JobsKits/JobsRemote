import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { createPreview } from '../../../部署/Serve.mjs';
import { remoteService } from './Service.mjs';

const run = promisify(execFile);
const desktop = process.argv.slice(2);
await assert.rejects(remoteService('http://remote.invalid/'));
await assert.rejects(remoteService('https://remote.invalid/app/#invite'));
for (const requiresKey of [false, true]) {
  const server = createPreview(undefined, requiresKey ? { hostKey: randomBytes(32).toString('hex') } : {});
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const result = await remoteService(origin);
    assert.equal(result.entry.href, origin + '/app/');
    assert.equal(result.requiresKey, requiresKey);
    const page = await fetch(result.entry);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /App\.mjs/);
    for (const file of desktop) {
      const { stdout } = await run(file, [origin], { timeout: 12000 });
      assert.equal(stdout.trim(), 'requiresKey=' + requiresKey);
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
console.log('JobsRemote /options + /app/ OK, desktop probes:', desktop.length);
