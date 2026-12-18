import { readFile } from 'node:fs/promises';

const configPath = new URL('./config.json', import.meta.url);
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const endpoints = { status: 'GET', static: 'GET', config: 'POST', restart: 'POST' };

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

async function loadConfig(file) {
  const config = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  if (!Array.isArray(config.clients)) throw new Error('Invalid client configuration');
  return config;
}

export function agentUrl(client, endpoint) {
  const scheme = client.scheme ?? 'http';
  if (!['http', 'https'].includes(scheme) || typeof client.host !== 'string' ||
      !Number.isInteger(client.port) || client.port < 1 || client.port > 65535 ||
      typeof client.password !== 'string' || !client.password.trim() || client.password === 'your-password-here') {
    throw new Error('Invalid agent configuration');
  }
  if (!/^(?:[a-zA-Z0-9.-]+|\[[0-9a-fA-F:]+\])$/.test(client.host)) throw new Error('Invalid agent host');
  if (scheme === 'http' && !loopbackHosts.has(client.host.toLowerCase()) && client.allowInsecureHttp !== true) {
    throw new Error('Remote agent requires HTTPS');
  }
  return new URL(`${scheme}://${client.host}:${client.port}/${endpoint}`);
}

export function dashboardApi(file = configPath) {
  return async (request, response, next) => {
    let path;
    try { path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { return sendJson(response, 400, { error: 'Invalid URL' }); }
    if (/\/(?:config\.json|config\.previous\.local)(?:\/|$)/i.test(path)) {
      return sendJson(response, 404, { error: 'Not found' });
    }
    if (!path.startsWith('/api/')) return next();
    const host = request.headers.host ?? '';
    if (!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host) ||
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress) ||
        request.headers['x-dashboard-request'] !== '1' ||
        (request.headers.origin && request.headers.origin !== `http://${host}`)) {
      return sendJson(response, 403, { error: 'Forbidden' });
    }
    try {
      const config = await loadConfig(file);
      if (path === '/api/config' && request.method === 'GET') {
        return sendJson(response, 200, {
          clients: config.clients.map(({ host, port }) => ({ host, port })),
          intervalSecondsDynamic: config.intervalSecondsDynamic,
          intervalSecondsStatic: config.intervalSecondsStatic,
        });
      }
      const match = /^\/api\/clients\/(\d+)\/(status|static|config|restart)$/.exec(path);
      if (!match) return sendJson(response, 404, { error: 'Not found' });
      const [, index, endpoint] = match;
      if (request.method !== endpoints[endpoint]) return sendJson(response, 405, { error: 'Method not allowed' });
      const client = config.clients[Number(index)];
      if (!client) return sendJson(response, 404, { error: 'Client not found' });
      const options = { method: request.method, headers: { 'X-Auth': client.password }, redirect: 'error', signal: AbortSignal.timeout(15000) };
      if (endpoint === 'config') {
        const chunks = [];
        let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > 16384) return sendJson(response, 413, { error: 'Request too large' });
          chunks.push(chunk);
        }
        options.body = Buffer.concat(chunks);
        options.headers['Content-Type'] = 'application/json';
      }
      const upstream = await fetch(agentUrl(client, endpoint), options);
      const body = await upstream.text();
      response.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') ?? 'text/plain',
        'Cache-Control': 'no-store',
      });
      response.end(body);
    } catch (error) {
      // Avoid returning private connection details or credentials to the browser.
      console.error('Dashboard API request failed:', error.name);
      if (!response.headersSent) sendJson(response, 502, { error: 'Agent or configuration unavailable' });
      else response.end();
    }
  };
}
