/**
 * Security utilities for sanitizing URLs, images, and inputs before DOM/API use.
 */

const SAFE_INTERNAL_PAGES = new Set([
  'index.html',
  'resources.html',
  'books.html',
  'scholarship.html',
  'faculty.html',
  'guidance.html',
  'archive.html',
  '/',
  '/resources',
  '/books',
  '/scholarship',
  '/faculty',
  '/guidance',
  '/archive',
]);

/**
 * Validate external or internal href URLs to prevent javascript: / data: injection.
 * Returns null if unsafe.
 */
export function sanitizeUrl(rawUrl, { allowInternal = true, allowMailto = false } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === '#') return null;

  if (allowInternal) {
    const cleanInternal = trimmed.replace(/^\.?\//, '');
    if (SAFE_INTERNAL_PAGES.has(trimmed) || SAFE_INTERNAL_PAGES.has(cleanInternal)) {
      return cleanInternal.startsWith('/') ? cleanInternal : `/${cleanInternal.replace(/\.html$/, '')}`.replace('/index', '/');
    }
    if (/^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(cleanInternal)) {
      return `/${cleanInternal.replace(/\.html/, '')}`;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    if (allowMailto && parsed.protocol === 'mailto:') {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Strictly validate an external http(s) URL (for downloads, WhatsApp, external links).
 */
export function sanitizeExternalUrl(rawUrl) {
  return sanitizeUrl(rawUrl, { allowInternal: false, allowMailto: false });
}

/**
 * Extract and validate an https/http image URL strictly (returns '' if invalid).
 */
export function cleanDirectImageUrl(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  const match = str.match(/https?:\/\/[^\s"'<>]+/);
  if (!match) return '';
  return sanitizeExternalUrl(match[0]) || '';
}

/**
 * Validate a WhatsApp link or Lebanese phone number into a safe https://wa.me/... URL.
 */
export function getDirectWhatsAppUrl(phoneOrLink, message = '') {
  if (!phoneOrLink) return '';
  const str = String(phoneOrLink).trim();
  if (/^https:\/\/(wa\.me|chat\.whatsapp\.com)\//i.test(str)) {
    return sanitizeExternalUrl(str) || '';
  }
  let cleaned = str.replace(/\D/g, '');
  if (cleaned.startsWith('00961')) cleaned = cleaned.slice(5);
  else if (cleaned.startsWith('961')) cleaned = cleaned.slice(3);
  else if (cleaned.startsWith('0')) cleaned = cleaned.slice(1);

  if (!cleaned || cleaned.length < 7) return '';
  const base = `https://wa.me/961${cleaned}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/**
 * Escape HTML special characters when formatting plain strings.
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Map legacy .html route names to internal SPA route paths.
 */
export function toInternalRoute(pageOrPath) {
  if (!pageOrPath) return '/';
  const clean = String(pageOrPath).trim().replace(/^\.?\//, '');
  if (clean === 'index.html' || clean === '') return '/';
  if (clean.endsWith('.html')) return '/' + clean.slice(0, -5);
  return clean.startsWith('/') ? clean : '/' + clean;
}
