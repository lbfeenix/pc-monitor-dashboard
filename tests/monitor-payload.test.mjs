import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../client/package.json', import.meta.url));
const ts = require('typescript');
const source = await readFile(new URL('../client/src/helpers/mergeMonitorPayload.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { mergeMonitorPayload } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputText).toString('base64')}`);

test('hardware metrics stay attached to the correct device when array order changes', () => {
  const staticPayload = {
    ram: { total: 16 * 1024 ** 3 },
    gpu: [{ pnpDeviceId: 'GPU-A', name: 'GPU A' }, { pnpDeviceId: 'GPU-B', name: 'GPU B' }],
    network: [{ interfaceIndex: 4, name: 'Ethernet' }, { interfaceIndex: 7, name: 'Wi-Fi' }],
    disks: [{ name: 'C', model: 'Disk A' }, { name: 'D', model: 'Disk B' }],
  };
  const dynamicPayload = {
    gpu: [{ pnpDeviceId: 'GPU-B', usedPercent: 70 }, { pnpDeviceId: 'GPU-A', usedPercent: 20 }],
    network: [{ interfaceIndex: 7, bytesReceivedPerSec: 700 }, { interfaceIndex: 4, bytesReceivedPerSec: 400 }],
    disk: [{ name: 'D', free: 500 }, { name: 'C', free: 300 }],
    ram: { used: 8 * 1024 ** 3 },
  };
  const result = mergeMonitorPayload(staticPayload, dynamicPayload);
  assert.deepEqual(result.data.gpu.map(item => item.usedPercent), [20, 70]);
  assert.deepEqual(result.data.network.map(item => item.bytesReceivedPerSec), [400, 700]);
  assert.deepEqual(result.data.disk.map(item => item.free), [300, 500]);
  assert.equal(result.data.ram.total, 16 * 1024 ** 3);
  assert.equal(result.data.ram.used, 8 * 1024 ** 3);
});

test('new or missing device identities cannot attach data to an unrelated device', () => {
  const result = mergeMonitorPayload({ gpu: [{ pnpDeviceId: 'GPU-A', name: 'GPU A' }] },
    { gpu: [{ pnpDeviceId: 'GPU-B', usedPercent: 70 }, { usedPercent: 99 }] });
  assert.deepEqual(result.data.gpu, [{ pnpDeviceId: 'GPU-A', name: 'GPU A' }, { pnpDeviceId: 'GPU-B', usedPercent: 70 }]);
});
