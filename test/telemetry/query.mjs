import assert from 'node:assert/strict';

export async function get(path) {
  const response = await fetch('http://127.0.0.1:13000/api/' + path, {signal: AbortSignal.timeout(5000)});
  assert.equal(response.status, 200);
  return response.json();
}

export const proxy = 'datasources/proxy/uid/';
export const prom = async expr => (await get(proxy + 'prometheus/api/v1/query?query=' + encodeURIComponent(expr))).data.result;
