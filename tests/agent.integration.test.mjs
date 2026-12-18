import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, writeFile, readdir, unlink, rmdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

// Uses a temporary agent with mock hardware modules and an unused loopback port.
// Windows must permit the current user to start a local HTTP.sys listener.
test('agent authentication, configuration, restart and shutdown', { skip: process.platform !== 'win32' }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'dashboard-agent-test-'));
  const scripts = join(folder, 'scripts');
  await mkdir(scripts);
  let processHandle;
  let base;
  let log = '';
  const headers = { 'X-Auth': 'test-fixture-token' };

  async function waitForAgent() {
    for (let attempt = 0; attempt < 80; attempt++) {
      try {
        const response = await fetch(`${base}/health`, { headers, signal: AbortSignal.timeout(500) });
        if (response.ok) return;
      } catch {
        // Retry while the isolated agent starts.
      }
      await delay(100);
    }
    throw new Error(`Isolated agent unavailable: ${log.slice(-1500)}`);
  }

  try {
    const source = resolve(import.meta.dirname, '../server/scripts');
    for (const name of ['agent.ps1', 'functions.ps1', 'endpoints.ps1']) {
      await copyFile(join(source, name), join(scripts, name));
    }
    await writeFile(join(scripts, 'hardware-static.ps1'), 'function Update-StaticInfo { $Global:StaticInfo = @{ hostname = "fixture"; ram = @{ total = 16GB } }; $Global:LastStaticUpdate = Get-Date }');
    await writeFile(join(scripts, 'hardware-smart.ps1'), 'function Update-SmartData { $Global:LastSmartUpdate = Get-Date }');
    await writeFile(join(scripts, 'hardware-dynamic.ps1'), 'function Update-HardwareData { $Global:DynamicData = @{ cpu = @{ usedPercent = 1 }; ram = @{ usedPercent = 2 }; timestampData = (Get-Date -Format o) }; $Global:LastUpdate = Get-Date }');
    const socket = createServer();
    await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
    const port = socket.address().port;
    await new Promise(resolve => socket.close(resolve));
    base = `http://localhost:${port}`;
    await writeFile(join(folder, 'config.json'), JSON.stringify({ port, authToken: 'test-fixture-token', enableCORS: false, allowedIPs: [], allowedSubnet: '', scheme: 'http', allowInsecureHttp: true, logFile: 'agent.log' }));
    processHandle = spawn('pwsh', ['-NoProfile', '-File', join(scripts, 'agent.ps1')], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    processHandle.stdout.on('data', data => { log += String(data); });
    processHandle.stderr.on('data', data => { log += String(data); });
    await waitForAgent();
    assert.equal((await fetch(`${base}/status`, { headers })).status, 200);
    assert.equal((await fetch(`${base}/status?auth=test-fixture-token`)).status, 403);
    assert.equal((await fetch(`${base}/status`, { headers: { 'X-Auth': 'TEST-FIXTURE-TOKEN' } })).status, 403);
    assert.equal((await fetch(`${base}/restart`, { headers })).status, 405);
    const postHeaders = { ...headers, 'Content-Type': 'application/json' };
    const invalid = await fetch(`${base}/config`, { method: 'POST', headers: postHeaders, body: JSON.stringify({ intervalSecondsDynamic: -1 }) });
    assert.equal(invalid.status, 400);
    const valid = await fetch(`${base}/config`, { method: 'POST', headers: postHeaders, body: JSON.stringify({ intervalSecondsDynamic: 5 }) });
    assert.equal(valid.status, 200);
    assert.equal((await valid.json()).success, true);
    assert.equal((await fetch(`${base}/restart`, { method: 'POST', headers })).status, 202);
    if (processHandle.exitCode === null) await new Promise(resolve => processHandle.once('exit', resolve));
    await waitForAgent();
    assert.equal((await fetch(`${base}/shutdown`, { method: 'POST', headers })).status, 200);
    await delay(500);
  } finally {
    if (base) {
      try { await fetch(`${base}/shutdown`, { method: 'POST', headers, signal: AbortSignal.timeout(500) }); } catch { /* Agent has already stopped. */ }
    }
    if (processHandle && processHandle.exitCode === null) {
      processHandle.kill();
      await delay(200);
    }
    await delay(250);
    // Delete only the temporary test directory's own files.
    for (const name of await readdir(scripts)) await unlink(join(scripts, name));
    await rmdir(scripts);
    for (const name of await readdir(folder)) await unlink(join(folder, name));
    await rmdir(folder);
  }
});
