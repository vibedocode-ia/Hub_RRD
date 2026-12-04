const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_STATUSES = new Set(['ACTIVE', 'INACTIVE']);

export type ServicePatchValues = {
  name?: string;
  category?: string;
  description?: string;
  basePrice?: string;
  priceNotes?: string;
  warrantyDays?: number;
  defaultDurationMinutes?: number;
  requiresInspection?: boolean;
  isEmergencyEligible?: boolean;
  status?: 'ACTIVE' | 'INACTIVE';
  displayOrder?: number;
};

export type ServicePatchParseResult =
  | { ok: true; values: ServicePatchValues }
  | { ok: false; error: string };

export function isValidServiceId(id: string): boolean {
  return UUID_PATTERN.test(id);
}

function parseNonNegativeMoney(raw: unknown): string | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null;
    return raw.toFixed(2);
  }
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed || !/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return numeric.toFixed(2);
}

function parseNonNegativeInt(raw: unknown, min: number): number | null {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw.trim()) : NaN;
  if (!Number.isInteger(num) || num < min) return null;
  return num;
}

/**
 * Validates and builds a partial update object for PATCH /api/services/[id].
 * Omitted fields are left untouched instead of falling back to defaults.
 */
export function parseServicePatchPayload(raw: unknown): ServicePatchParseResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Payload inválido.' };
  }

  const body = raw as Record<string, unknown>;
  const values: ServicePatchValues = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return { ok: false, error: 'Nome do serviço inválido.' };
    }
    values.name = body.name.trim().slice(0, 160);
  }

  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category.trim()) {
      return { ok: false, error: 'Categoria inválida.' };
    }
    values.category = body.category.trim().slice(0, 80);
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { ok: false, error: 'Descrição inválida.' };
    }
    values.description = body.description.trim();
  }

  if (body.basePrice !== undefined) {
    const parsedPrice = parseNonNegativeMoney(body.basePrice);
    if (parsedPrice === null) {
      return { ok: false, error: 'Preço base inválido.' };
    }
    values.basePrice = parsedPrice;
  }

  if (body.priceNotes !== undefined) {
    if (typeof body.priceNotes !== 'string') {
      return { ok: false, error: 'Notas de preço inválidas.' };
    }
    values.priceNotes = body.priceNotes.trim();
  }

  if (body.warrantyDays !== undefined) {
    const days = parseNonNegativeInt(body.warrantyDays, 0);
    if (days === null) {
      return { ok: false, error: 'Garantia em dias inválida.' };
    }
    values.warrantyDays = days;
  }

  if (body.defaultDurationMinutes !== undefined) {
    const minutes = parseNonNegativeInt(body.defaultDurationMinutes, 1);
    if (minutes === null) {
      return { ok: false, error: 'Duração padrão inválida.' };
    }
    values.defaultDurationMinutes = minutes;
  }

  if (body.requiresInspection !== undefined) {
    if (typeof body.requiresInspection !== 'boolean') {
      return { ok: false, error: 'Campo requiresInspection inválido.' };
    }
    values.requiresInspection = body.requiresInspection;
  }

  if (body.isEmergencyEligible !== undefined) {
    if (typeof body.isEmergencyEligible !== 'boolean') {
      return { ok: false, error: 'Campo isEmergencyEligible inválido.' };
    }
    values.isEmergencyEligible = body.isEmergencyEligible;
  }

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status)) {
      return { ok: false, error: 'Status inválido.' };
    }
    values.status = body.status as 'ACTIVE' | 'INACTIVE';
  }

  if (body.displayOrder !== undefined) {
    const order = parseNonNegativeInt(body.displayOrder, 0);
    if (order === null) {
      return { ok: false, error: 'Ordem de exibição inválida.' };
    }
    values.displayOrder = order;
  }

  if (Object.keys(values).length === 0) {
    return { ok: false, error: 'Nenhum campo informado para atualização.' };
  }

  return { ok: true, values };
}
