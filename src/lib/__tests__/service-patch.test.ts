import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { isValidServiceId, parseServicePatchPayload } from '../validation/services';

const require = createRequire(import.meta.url);
const { harness, nr, memoryDB } = require('../../security-tests/harness.cjs');

const VALID_ID = '11111111-1111-4111-8111-111111111111';

test('parseServicePatchPayload accepts partial updates without name', () => {
  const priceOnly = parseServicePatchPayload({ basePrice: '210,50' });
  assert.deepEqual(priceOnly, { ok: true, values: { basePrice: '210.50' } });

  const statusOnly = parseServicePatchPayload({ status: 'INACTIVE' });
  assert.deepEqual(statusOnly, { ok: true, values: { status: 'INACTIVE' } });

  const descOnly = parseServicePatchPayload({ description: '  Desentupimento com hidrojato  ' });
  assert.deepEqual(descOnly, { ok: true, values: { description: 'Desentupimento com hidrojato' } });
});

test('parseServicePatchPayload rejects empty, malformed or invalid fields', () => {
  assert.equal(parseServicePatchPayload({}).ok, false);
  assert.equal(parseServicePatchPayload(null).ok, false);
  assert.equal(parseServicePatchPayload([]).ok, false);
  assert.equal(parseServicePatchPayload({ name: '   ' }).ok, false);
  assert.equal(parseServicePatchPayload({ basePrice: '-10' }).ok, false);
  assert.equal(parseServicePatchPayload({ status: 'DELETED' }).ok, false);
  assert.equal(parseServicePatchPayload({ warrantyDays: -1 }).ok, false);
  assert.equal(parseServicePatchPayload({ defaultDurationMinutes: 0 }).ok, false);
  assert.equal(isValidServiceId('not-a-uuid'), false);
  assert.equal(isValidServiceId(VALID_ID), true);
});

test('PATCH /api/services/[id] updates only provided fields without clobbering omitted ones', async () => {
  const existingRow = {
    id: VALID_ID,
    name: 'Limpeza de Caixa de Gordura',
    category: 'CAIXA_GORDURA',
    description: 'Serviço padrão',
    basePrice: '250.00',
    status: 'ACTIVE',
  };
  const db = memoryDB([existingRow]);
  const load = harness({
    'next/server': nr,
    '@/db': { ...harness()('src/db/schema.ts'), db },
    '@/lib/require-local-permission': { requireLocalPermission: async () => ({ access: { id: 'u1' } }) },
  });
  const route = load('src/app/api/services/[id]/route.ts');

  const res = await route.PATCH(
    new Request(`http://localhost/api/services/${VALID_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ basePrice: '310.00', status: 'INACTIVE' }),
    }),
    { params: Promise.resolve({ id: VALID_ID }) },
  );

  assert.equal(res.status, 200);
  assert.equal(db.writes.length, 1);
  assert.equal(db.writes[0].p.basePrice, '310.00');
  assert.equal(db.writes[0].p.status, 'INACTIVE');
  assert.equal('name' in db.writes[0].p, false);
  assert.equal('category' in db.writes[0].p, false);
  assert.equal(res.body.service.name, 'Limpeza de Caixa de Gordura');
});

test('PATCH /api/services/[id] rejects malformed UUID and empty payload safely', async () => {
  const db = memoryDB([]);
  const load = harness({
    'next/server': nr,
    '@/db': { ...harness()('src/db/schema.ts'), db },
    '@/lib/require-local-permission': { requireLocalPermission: async () => ({ access: { id: 'u1' } }) },
  });
  const route = load('src/app/api/services/[id]/route.ts');

  const badIdRes = await route.PATCH(
    new Request('http://localhost/api/services/bad-id', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ basePrice: '100.00' }),
    }),
    { params: Promise.resolve({ id: 'bad-id' }) },
  );
  assert.equal(badIdRes.status, 404);

  const emptyRes = await route.PATCH(
    new Request(`http://localhost/api/services/${VALID_ID}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }),
    { params: Promise.resolve({ id: VALID_ID }) },
  );
  assert.equal(emptyRes.status, 400);
  assert.equal(db.writes.length, 0);
});
