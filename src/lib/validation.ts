import { ALL_STATUSES } from '@/lib/site-content';
import { MOBILE_HINT, MOBILE_PATTERN, NAME_HINT, NAME_PATTERN, REFERENCE_HINT, REFERENCE_PATTERN } from '@/lib/payment-fields';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readText(value: unknown, field: string, maxLength: number, required = true) {
  if (typeof value !== 'string') {
    if (!required && (value === undefined || value === null)) return null;
    throw new Error(`${field} must be text.`);
  }

  const normalized = value.trim();
  if (required && !normalized) throw new Error(`${field} is required.`);
  if (normalized.length > maxLength) throw new Error(`${field} is too long.`);
  return normalized || null;
}

export function readEmail(value: unknown) {
  const email = readText(value, 'Email address', 254);
  if (!email || !EMAIL_PATTERN.test(email)) throw new Error('Enter a valid email address.');
  return email.toLowerCase();
}

export function readOptionalEmail(value: unknown) {
  return readText(value, 'Email address', 254, false) ? readEmail(value) : null;
}

function readPattern(value: unknown, field: string, maxLength: number, pattern: string, hint: string) {
  const text = readText(value, field, maxLength);
  if (!text || !new RegExp(`^(?:${pattern})$`).test(text)) throw new Error(`${field}: ${hint}`);
  return text;
}

export function readMobile(value: unknown) {
  return readPattern(value, 'Mobile number', 20, MOBILE_PATTERN, MOBILE_HINT);
}

export function readPersonName(value: unknown, field: string) {
  return readPattern(value, field, 120, NAME_PATTERN, NAME_HINT);
}

export function readPaymentReference(value: unknown) {
  return readPattern(value, 'Transaction reference / UTR', 120, REFERENCE_PATTERN, REFERENCE_HINT);
}

export function readStatus(value: unknown) {
  const status = readText(value, 'Status', 20);
  if (!status || !(ALL_STATUSES as readonly string[]).includes(status)) {
    throw new Error('Invalid enquiry status.');
  }
  return status;
}

export function readBoolean(value: unknown, field: string) {
  if (typeof value !== 'boolean') throw new Error(`${field} must be true or false.`);
  return value;
}

export function readRecord(value: unknown, field: string) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${field} must be an object.`);
  }
  const serialized = JSON.stringify(value);
  if (serialized.length > 60_000) throw new Error(`${field} is too large.`);
  return value as Record<string, unknown>;
}

export function readInteger(value: unknown, field: string, min = -100000, max = 100000) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${field} must be a whole number.`);
  }
  return value;
}

export function readUuid(value: unknown, field: string) {
  const text = readText(value, field, 36);
  if (!text || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)) {
    throw new Error(`${field} must be a valid identifier.`);
  }
  return text;
}

export function safeSearchTerm(value: string) {
  return value
    .replace(/[(),.%*\\:"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export function jsonError(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : 'Request could not be completed.';
  return Response.json({ error: message }, { status });
}
