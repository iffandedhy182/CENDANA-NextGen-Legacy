import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStoredZipBytes, computeCrc32 } from './zipBuilder';

test('computeCrc32 matches standard IEEE 802.3 CRC-32 check vector', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(computeCrc32(bytes), 0xcbf43926);
});

test('buildStoredZipBytes produces valid PKZIP local headers, central directory, and EOCD', () => {
  const fileA = new TextEncoder().encode('Halo KasBon');
  const fileB = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]); // PNG signature bytes

  const zipBytes = buildStoredZipBytes([
    { name: '/folder/a.txt', data: fileA, modifiedAt: new Date(2026, 10, 26, 10, 30, 0) },
    { name: '01-login-page.png', data: fileB, modifiedAt: new Date(2026, 10, 26, 10, 30, 0) },
  ]);

  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);

  // Local header #1 signature PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  const firstNameLen = view.getUint16(26, true);
  assert.equal(firstNameLen, 'folder/a.txt'.length);
  assert.equal(
    new TextDecoder().decode(zipBytes.slice(30, 30 + firstNameLen)),
    'folder/a.txt'
  );
  assert.equal(view.getUint32(14, true), computeCrc32(fileA));

  // Verify End of Central Directory signature PK\x05\x06 at the end
  const eocdOffset = zipBytes.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);
});
