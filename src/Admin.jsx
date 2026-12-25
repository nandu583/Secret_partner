import React, { useEffect, useState } from 'react';
import { api } from './api.js';

export default function Admin() {
  const [token, setToken] = useState('');
  const [login, setLogin] = useState({ user: '', password: '' });
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const auth = { headers: { Authorization: 'Bearer ' + token } };
  const fail = err => { setError(err.message); if (err.status === 401) setToken(''); };
  const load = () => api(`/admin/secrets?page=${page}&q=${encodeURIComponent(q)}`, null, auth)
    .then(d => { setData(d); setError(''); }, fail);
  useEffect(() => { if (token) load(); }, [token, q, page]);

  const signIn = e => {
    e.preventDefault();
    api('/admin/login', login).then(d => { setError(''); setToken(d.token); }, err => setError(err.message));
  };
  const remove = id => confirm('Delete this submission?') &&
    api('/admin/secrets/' + id, null, { ...auth, method: 'DELETE' }).then(load, fail);

  if (!token) return <section className="card">
    <h2>Admin login</h2>
    <form onSubmit={signIn}>
      <label>Username<input required value={login.user} onChange={e => setLogin({ ...login, user: e.target.value })} /></label>
      <label>Password<input required type="password" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} /></label>
      <button className="btn">Log in</button>
    </form>
    {error && <p className="error" role="alert">{error}</p>}
  </section>;

  return <section className="card wide">
    <h2>Dashboard</h2>
    {data && <div className="stats">
      {[['Total', data.stats.total], ['Last 24 hours', data.stats.day], ['Last 7 days', data.stats.week]].map(([label, n]) =>
        <div key={label}><b>{n}</b>{label}</div>)}
    </div>}
    <input placeholder="Search names" aria-label="Search names" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
    <div className="scroll"><table>
      <thead><tr><th>Your Name</th><th>Crush Name</th><th>Date and time</th><th></th></tr></thead>
      <tbody>{data?.items.map(s => <tr key={s._id}>
        <td>{s.yourName}</td><td>{s.crushName}</td><td>{new Date(s.createdAt).toLocaleString()}</td>
        <td><button className="btn ghost" onClick={() => remove(s._id)}>Delete</button></td>
      </tr>)}</tbody>
    </table></div>
    {data && !data.items.length && <p>No submissions found.</p>}
    {data && <p>
      <button className="btn ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      {' '}Page {page} of {data.pages}{' '}
      <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
    </p>}
    <button className="btn" onClick={() => { setToken(''); setData(null); }}>Log out</button>
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
