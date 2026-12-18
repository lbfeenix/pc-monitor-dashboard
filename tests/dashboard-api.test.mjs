import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { agentUrl, dashboardApi } from '../client/dashboard-api.mjs';

const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const close = server => new Promise(resolve => server.close(resolve));
const url = server => `http://127.0.0.1:${server.address().port}`;
const headers = { 'X-Dashboard-Request': '1' };

test('remote HTTP requires explicit opt-in', () => {
  const client = { host: 'example.test', port: 8790, password: 'test-fixture-token' };
  assert.throws(() => agentUrl(client, 'status'), /HTTPS/);
  assert.equal(agentUrl({ ...client, scheme: 'https' }, 'status').protocol, 'https:');
  assert.equal(agentUrl({ ...client, allowInsecureHttp: true }, 'status').protocol, 'http:');
});

test('API protects credentials and restricts state-changing requests', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'dashboard-api-'));
  const file = join(folder, 'config.json');
  const upstream = createServer((request, response) => {
    assert.equal(request.headers['x-auth'], 'test-fixture-token');
    assert.equal(new URL(request.url, 'http://localhost').search, '');
    response.writeHead(request.url === '/restart' ? 202 : 200, { 'Content-Type': 'application/json' });
    response.end('{"ok":true}');
  });
  const gateway = createServer(dashboardApi(file));
  try {
    await listen(upstream);
    await writeFile(file, JSON.stringify({ clients: [{ host: '127.0.0.1', port: upstream.address().port, password: 'test-fixture-token' }] }));
    await listen(gateway);
    const base = url(gateway);
    assert.equal((await fetch(`${base}/api/config`)).status, 403);
    const config = await (await fetch(`${base}/api/config`, { headers })).json();
    assert.equal('password' in config.clients[0], false);
    assert.equal((await fetch(`${base}/config.json`, { headers })).status, 404);
    assert.equal((await fetch(`${base}/api/clients/0/status`, { headers })).status, 200);
    assert.equal((await fetch(`${base}/api/clients/0/restart`, { headers })).status, 405);
    assert.equal((await fetch(`${base}/api/clients/0/restart`, { method: 'POST', headers: { ...headers, Origin: 'https://other.example' } })).status, 403);
    assert.equal((await fetch(`${base}/api/clients/0/restart`, { method: 'POST', headers })).status, 202);
  } finally {
    await close(gateway);
    await close(upstream);
    await rm(file, { force: true });
    await rmdir(folder);
  }
});
