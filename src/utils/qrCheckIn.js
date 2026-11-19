/**
 * Builds and parses structured CampusHub QR check-in payloads.
 * Supports:
 * 1. Canonical JSON QR payload: {"app":"campushub","ref":"R-0004","eventId":"ev-2"}
 * 2. Colon-delimited token: CAMPUSHUB:v1:ev-2:R-0004
 * 3. Direct registration reference (e.g., "R-0004") or ID (e.g., "reg-4")
 */
export function buildCheckInPayload(registration) {
  if (!registration) return '';
  return JSON.stringify({
    app: 'campushub',
    ref: registration.reference,
    eventId: registration.eventId,
  });
}

export function parseCheckInCode(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return null;

  // 1. Canonical JSON payload
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const ref = typeof parsed.ref === 'string' ? parsed.ref.trim() : '';
        const regId = typeof parsed.regId === 'string' ? parsed.regId.trim() : '';
        const eventId = typeof parsed.eventId === 'string' ? parsed.eventId.trim() : '';
        if (ref || regId) {
          return {
            ref: ref.toUpperCase(),
            regId,
            eventId,
            raw,
            format: 'qr-json',
          };
        }
      }
    } catch {
      // Fall through to other formats
    }
  }

  // 2. Colon-delimited token: CAMPUSHUB:v1:<eventId>:<reference>
  if (raw.toUpperCase().startsWith('CAMPUSHUB:')) {
    const parts = raw.split(':').map((p) => p.trim());
    if (parts.length >= 4) {
      return {
        eventId: parts[2],
        ref: parts[3].toUpperCase(),
        regId: '',
        raw,
        format: 'qr-token',
      };
    }
  }

  // 3. Direct reference (R-0004) or registration id (reg-4)
  if (/^r-\d+$/i.test(raw)) {
    return {
      ref: raw.toUpperCase(),
      regId: '',
      eventId: '',
      raw,
      format: 'reference',
    };
  }

  if (/^reg-\d+$/i.test(raw)) {
    return {
      ref: '',
      regId: raw.toLowerCase(),
      eventId: '',
      raw,
      format: 'reg-id',
    };
  }

  return null;
}
