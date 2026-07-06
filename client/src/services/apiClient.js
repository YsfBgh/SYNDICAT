const SESSION_KEY = 'syndicpro_ui_session';

function readToken() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
    return session.token || '';
  } catch {
    return '';
  }
}

export async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.auth !== false) {
    const token = readToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const message = typeof payload === 'string'
      ? payload || 'Erreur API'
      : payload?.error || payload?.message || 'Erreur API';
    throw new Error(message);
  }

  return payload;
}

export async function downloadFile(path, filename) {
  const headers = {};
  const token = readToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(path, { headers });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Telechargement impossible');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
