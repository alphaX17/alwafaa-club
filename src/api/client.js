/**
 * Centralized Google Apps Script API client.
 */

export const SCRIPT_URL =
  import.meta.env.VITE_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycby2S217Wuobe1xxvIzMFJM9tgxbIqh6gPbMA7b7V-fZGMr0S-3x3vfGpp6ZqE7I77kWqA/exec';

export async function fetchGet(params = {}) {
  const url = new URL(SCRIPT_URL);
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      url.searchParams.set(key, String(val));
    }
  });
  url.searchParams.set('bust', String(Date.now()));

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

export async function postAction(payload, { readResponse = true } = {}) {
  if (!readResponse) {
    await fetch(SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      body: JSON.stringify(payload),
    });
    return { status: 'success' };
  }

  const response = await fetch(SCRIPT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  return data;
}

export async function verifyAdminToken(token) {
  if (!token) return false;
  try {
    const data = await postAction({ action: 'verify_token', adminToken: token });
    return Boolean(data && data.valid === true);
  } catch {
    return null; // network failure
  }
}
