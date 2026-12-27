// Calls to the engine's API, with the optional key kept in this browser.
const STORE = 'gmskit-key';
let key = '';
try { key = localStorage.getItem(STORE) || ''; } catch (e) { /* storage blocked: the key lasts this visit */ }

export function getKey() { return key; }

export function setKey(value) {
  key = value;
  try { localStorage.setItem(STORE, value); } catch (e) { /* same */ }
}

export async function api(method, path, body) {
  const headers = {};
  if (key) headers['X-API-Key'] = key;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {method, headers, body: body ? JSON.stringify(body) : undefined});
  if (response.status === 401) {
    dispatchEvent(new Event('gmskit:unauthorized'));
    throw new Error('Este motor exige a chave de API. Clique em "Chave de API".');
  }
  return response;
}
