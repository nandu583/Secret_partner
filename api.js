export async function api(url, body, options = {}) {
  const res = await fetch('/api' + url, {
    method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Server is not reachable.'), { status: res.status });
  return data;
}
