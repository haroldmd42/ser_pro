/**
 * Security utilities for input sanitization, validation, and rate limiting.
 * Prevents injection, CSS style tampering, oversized payloads, and brute-force bursts.
 */

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Strips invisible control characters, normalizes Unicode, trims whitespace,
 * and enforces a strict maximum character length.
 */
export function sanitizeText(input: unknown, maxLength: number = 300): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(CONTROL_CHARS_REGEX, '')
    .normalize('NFC')
    .trim()
    .slice(0, maxLength);
}

function parseFlexibleNumber(input: unknown): number {
  if (typeof input === 'number') return input;
  if (typeof input === 'string') {
    const normalized = input.trim().replace(/,/g, '.');
    if (!normalized) return Number.NaN;
    return Number(normalized);
  }
  return Number(input);
}

/**
 * Cleans user decimal text input while typing (allows digits and one '.' or ',' decimal separator).
 */
export function normalizeDecimalInput(raw: string): string {
  const replaced = raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const firstDot = replaced.indexOf('.');
  if (firstDot === -1) return replaced;
  return (
    replaced.slice(0, firstDot + 1) +
    replaced.slice(firstDot + 1).replace(/\./g, '')
  );
}

/**
 * Formats a percentage cleanly (e.g. 30 -> "30", 33.33 -> "33.33", 66.67 -> "66.67").
 */
export function formatPercentValue(
  value: number,
  fixedDecimals?: number
): string {
  if (!Number.isFinite(value)) return '0';
  if (fixedDecimals !== undefined) {
    return value.toFixed(fixedDecimals);
  }
  return Number(value.toFixed(2)).toString();
}

/**
 * Validates and clamps a numeric value within [min, max].
 */
export function sanitizeNumber(
  input: unknown,
  min: number,
  max: number,
  fallback: number,
  decimals: number = 2
): number {
  const num = parseFlexibleNumber(input);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.max(min, Math.min(max, num));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

/**
 * Validates a nullable numeric value (such as an optional grade or weight_percent).
 */
export function sanitizeNullableNumber(
  input: unknown,
  min: number,
  max: number,
  decimals: number = 2
): number | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input === 'string' && input.trim() === '') return null;
  const num = parseFlexibleNumber(input);
  if (!Number.isFinite(num)) return null;
  const clamped = Math.max(min, Math.min(max, num));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

/**
 * Validates that a color string is a strict 6-digit hex color to prevent CSS injection.
 */
export function sanitizeHexColor(
  input: unknown,
  fallback: string = '#FF6B4A'
): string {
  if (typeof input === 'string' && HEX_COLOR_REGEX.test(input.trim())) {
    return input.trim().toUpperCase();
  }
  return fallback;
}

/**
 * Validates UUID format before sending to database queries.
 */
export function isValidUUID(id: unknown): id is string {
  return typeof id === 'string' && UUID_REGEX.test(id.trim());
}

/**
 * Validates an ISO date string or returns null.
 */
export function sanitizeISODate(input: unknown): string | null {
  if (typeof input !== 'string' || !input.trim()) return null;
  const parsed = Date.parse(input);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

/**
 * Client-side sliding-window rate limiter to prevent brute-force bursts on auth endpoints.
 */
export class ClientRateLimiter {
  private timestamps: number[] = [];
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(maxAttempts: number = 5, windowMs: number = 60_000) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  canProceed(): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    this.timestamps = this.timestamps.filter((ts) => now - ts < this.windowMs);

    if (this.timestamps.length >= this.maxAttempts) {
      const oldest = this.timestamps[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((this.windowMs - (now - oldest)) / 1000)
      );
      return { allowed: false, retryAfterSeconds };
    }

    this.timestamps.push(now);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}
