import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, serviceCatalog } from '@/db';
import { requireLocalPermission } from '@/lib/require-local-permission';
import { isValidServiceId, parseServicePatchPayload } from '@/lib/validation/services';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const authorized = await requireLocalPermission('settings.manage');
  if (!authorized) return NextResponse.json({ error: 'Permissão insuficiente' }, { status: 403 });
  if (!db) return NextResponse.json({ error: 'Banco de dados não disponível' }, { status: 500 });
  const { id } = await params;
  if (!isValidServiceId(id)) return NextResponse.json({ error: 'Serviço não encontrado.' }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  const parsed = parseServicePatchPayload(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const [updated] = await db
    .update(serviceCatalog)
    .set({ ...parsed.values, updatedAt: new Date() })
    .where(eq(serviceCatalog.id, id))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Serviço não encontrado.' }, { status: 404 });
  return NextResponse.json({ success: true, service: updated });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const authorized = await requireLocalPermission('settings.manage');
  if (!authorized) return NextResponse.json({ error: 'Permissão insuficiente' }, { status: 403 });
  if (!db) return NextResponse.json({ error: 'Banco de dados não disponível' }, { status: 500 });
  const { id } = await params;
  if (!isValidServiceId(id)) return NextResponse.json({ error: 'Serviço não encontrado.' }, { status: 404 });
  const [archived] = await db.update(serviceCatalog).set({ status: 'INACTIVE', updatedAt: new Date() }).where(eq(serviceCatalog.id, id)).returning({ id: serviceCatalog.id });
  if (!archived) return NextResponse.json({ error: 'Serviço não encontrado.' }, { status: 404 });
  return NextResponse.json({ success: true, archived: true });
}
