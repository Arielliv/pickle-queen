export function nickname(value) {
  if (typeof value !== 'string') return '';
  const name = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  return /^(?=.*[\p{L}\p{N}])[\p{L}\p{M}\p{N} ._'׳-]{1,20}$/u.test(name) ? name : '';
}

// Check locally before any network request. This is an Easter egg, not authentication.
export async function isGuest(name) {
  const bytes = new TextEncoder().encode(name.toLowerCase());
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, b => b.toString(16).padStart(2,'0')).join('') ===
    'b6e36f251554455590197260588a10b2dd2815513ad07f51e8b660dde1cc2171';
}

export function score({served, lives, bonus}) {
  if (lives !== 0 || ![served,bonus].every(Number.isSafeInteger) ||
      served < 0 || bonus < 0 || bonus > served * 100) return null;
  const points = served * 1000 + bonus;
  return Number.isSafeInteger(points) ? points : null;
}
