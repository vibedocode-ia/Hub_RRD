import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { harness, memoryDB } = require('../../security-tests/harness.cjs');

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');

test('Leads list uses valid /portal/leads/[id]?edit=1 route with prefetch disabled', () => {
  const client = read('src/app/portal/leads/LeadsClient.tsx');
  assert.doesNotMatch(client, /\/portal\/leads\/\$\{lead\.id\}\/editar/);
  assert.match(client, /\/portal\/leads\/\$\{lead\.id\}\?edit=1/);
  assert.match(client, /prefetch=\{false\}/);

  const detailPage = read('src/app/portal/leads/[id]/page.tsx');
  assert.match(detailPage, /searchParams/);
  assert.match(detailPage, /initialEdit/);

  const detailClient = read('src/app/portal/leads/[id]/LeadDetailClient.tsx');
  assert.match(detailClient, /initialEdit=false/);
  assert.match(detailClient, /useState\(Boolean\(initialEdit&&!readOnly\)\)/);
});

test('all previously untitled portal pages export explicit metadata titles', () => {
  const expected: Array<[string, RegExp]> = [
    ['src/app/portal/contatos/page.tsx', /export const metadata\s*=\s*\{\s*title:\s*'Contatos · Hub RR'\s*\}/],
    ['src/app/portal/agenda/page.tsx', /export const metadata\s*=\s*\{\s*title:\s*'Agenda · Hub RR'\s*\}/],
    ['src/app/portal/financeiro/contas/page.tsx', /export const metadata\s*=\s*\{\s*title:\s*'Contas Bancárias · Hub RR'\s*\}/],
    ['src/app/portal/settings/google/page.tsx', /export const metadata\s*=\s*\{\s*title:\s*'Integração Google · Hub RR'\s*\}/],
    ['src/app/portal/settings/sofia/page.tsx', /export const metadata\s*=\s*\{\s*title:\s*'Configuração da Sofia · Hub RR'\s*\}/],
  ];
  for (const [file, pattern] of expected) {
    assert.match(read(file), pattern, `${file} must declare a dedicated page title`);
  }
});

test('Sofia settings SSR page enforces settings.manage before DB access and never inserts on GET', async () => {
  const dbDenied = memoryDB([]);
  const loadDenied = harness({
    '@/db': { ...harness()('src/db/schema.ts'), db: dbDenied },
    '@/lib/require-local-permission': { requireLocalPermission: async () => null },
    'next/navigation': { redirect() { throw Error('DENIED'); } },
    '../SofiaProfileEditor': () => null,
    '../SettingsNav': () => null,
    'lucide-react': { Bot: () => null, ArrowLeft: () => null },
    'next/link': () => null,
    'react/jsx-runtime': { jsx: () => null, jsxs: () => null },
  });
  await assert.rejects(() => loadDenied('src/app/portal/settings/sofia/page.tsx').default(), /DENIED/);
  assert.equal(dbDenied.selections.length, 0);
  assert.equal(dbDenied.writes.length, 0);

  const dbAllowed = memoryDB([]);
  const loadAllowed = harness({
    '@/db': { ...harness()('src/db/schema.ts'), db: dbAllowed },
    '@/lib/require-local-permission': { requireLocalPermission: async () => ({ access: { id: 'admin-1' } }) },
    'next/navigation': { redirect() { throw Error('REDIRECT'); } },
    '../SofiaProfileEditor': () => null,
    '../SettingsNav': () => null,
    'lucide-react': { Bot: () => null, ArrowLeft: () => null },
    'next/link': () => null,
    'react/jsx-runtime': { jsx: () => null, jsxs: () => null },
  });
  await loadAllowed('src/app/portal/settings/sofia/page.tsx').default();
  assert.equal(dbAllowed.writes.length, 0, 'SSR render must never insert rows on GET');

  const editor = read('src/app/portal/settings/SofiaProfileEditor.tsx');
  assert.match(editor, /\/api\/settings\/sofia-profiles/);
});
