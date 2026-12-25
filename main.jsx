import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import Admin from './Admin.jsx';
import { api } from './api.js';

const go = url => { history.pushState(null, '', url); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); };
const Loader = () => <div className="loader" role="status" aria-label="Loading">❤</div>;

function Hearts() {
  return <div className="hearts" aria-hidden="true">{Array.from({ length: 18 }, (_, i) =>
    <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `-${(i * 1.7) % 12}s`, fontSize: 12 + (i % 5) * 6 }}>♥</i>)}</div>;
}

// A soft music-box melody made in the browser, so no audio file is needed
function Music() {
  const [on, setOn] = useState(false);
  const ctx = useRef();
  useEffect(() => {
    if (!on) return;
    const notes = [523, 659, 784, 659, 440, 523, 659, 523, 349, 440, 523, 440, 392, 494, 587, 494];
    let i = 0;
    const timer = setInterval(() => {
      const a = ctx.current, o = a.createOscillator(), g = a.createGain();
      o.frequency.value = notes[i++ % notes.length];
      g.gain.setValueAtTime(0.06, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.4);
      o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 1.5);
    }, 450);
    return () => clearInterval(timer);
  }, [on]);
  const toggle = () => { ctx.current ||= new AudioContext(); ctx.current.resume(); setOn(!on); };
  return <button className="music" onClick={toggle} aria-pressed={on}>{on ? '🔊 Mute' : '🔇 Music'}</button>;
}

function Home() {
  return <section className="card">
    <h1>Someone Special is on Your Mind? ❤️</h1>
    <p>Let's keep your little secret safe!</p>
    <div className="bigheart">❤</div>
    <button className="heartbtn" onClick={() => go('/share')}>Share Your Crush ❤️</button>
  </section>;
}

function CopyRow({ label, value }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard.writeText(value).then(() => setDone(true), () => prompt('Copy this link', value));
  return <label>{label}
    <input readOnly value={value} onFocus={e => e.target.select()} />
    <button type="button" className="btn" onClick={copy}>{done ? 'Copied ✓' : 'Copy Link'}</button>
  </label>;
}

function Share() {
  const empty = { yourName: '', crushName: '' };
  const [form, setForm] = useState(empty);
  const [result, setResult] = useState(null);
  const [popup, setPopup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try { setResult(await api('/secrets', form)); setPopup(true); }
    catch (err) { setError(err.message); }
    setBusy(false);
  };
  const field = (name, label) => <label>{label}
    <input required maxLength={50} autoComplete="off" value={form[name]} onChange={e => setForm({ ...form, [name]: e.target.value })} />
  </label>;

  if (!result) return <section className="card">
    <h2>Whisper your secret</h2>
    <form onSubmit={submit}>
      {field('yourName', 'Your Name ❤️')}
      {field('crushName', 'Your Crush Name 💕')}
      {busy ? <Loader /> : <button className="heartbtn">Submit Secret 💌</button>}
    </form>
    <p className="note">You (with your private link) and the site admin can see these names.</p>
    {error && <p className="error" role="alert">{error}</p>}
  </section>;

  const link = `${location.origin}/s/${result.publicId}`;
  const mine = `/s/${result.publicId}#key=${result.key}`;
  return <section className="card">
    {popup && <div className="popup" role="dialog" aria-modal="true"><div className="card">
      <div className="bigheart">💌</div><h2>Thank you!</h2>
      <p>Your secret has been saved successfully!</p>
      <button className="btn" autoFocus onClick={() => setPopup(false)}>Get my links</button>
    </div></div>}
    <h2>Your links</h2>
    <CopyRow label="Private link: keep it to yourself. It is shown only now." value={location.origin + mine} />
    <button className="btn ghost" onClick={() => go(mine)}>Open my secret</button>
    <CopyRow label="Share link: friends see a locked page, not the names." value={link} />
    <a className="btn" target="_blank" rel="noreferrer"
      href={`https://wa.me/?text=${encodeURIComponent('I locked a secret 💌 ' + link)}`}>WhatsApp Share</a>
    <button className="btn ghost" onClick={() => { setResult(null); setForm(empty); }}>Make Another Secret</button>
  </section>;
}

function SecretPage({ id }) {
  const [key, setKey] = useState(new URLSearchParams(location.hash.slice(1)).get('key') || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const unlock = async k => {
    setBusy(true); setError('');
    try {
      // accepts a pasted private link or the key alone
      setData(await api(`/secrets/${encodeURIComponent(id)}/unlock`, { key: k.trim().split('#key=').pop() }));
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  useEffect(() => { if (key) unlock(key); }, []);
  return <section className="card">
    {data ? <>
      <h2>Your secret</h2>
      <p className="names">{data.yourName} ❤️ {data.crushName}</p>
      <p>Saved {new Date(data.createdAt).toLocaleString()}</p>
    </> : <>
      <div className="bigheart">🔒</div><h2>This secret is private</h2>
      <p>Only its owner can open it, using the private link.</p>
      <form onSubmit={e => { e.preventDefault(); unlock(key); }}>
        <input type="password" required aria-label="Private link" placeholder="Paste private link" value={key} onChange={e => setKey(e.target.value)} />
        {busy ? <Loader /> : <button className="btn">Unlock</button>}
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </>}
    <button className="btn ghost" onClick={() => go('/share')}>Make Another Secret</button>
  </section>;
}

const About = () => <section className="card">
  <h2>About</h2>
  <p>Secret Crush is a little place to write down who is on your mind and keep it behind a private link.</p>
</section>;

const Privacy = () => <section className="card">
  <h2>Privacy policy</h2>
  <p>We store the two names you enter and the time you sent them.</p>
  <p>They can be viewed with your private link, and by the site admin, who can also delete them.</p>
  <p>Your private key is stored only as a hash, so a lost link cannot be recovered. Ask the site owner to delete your entry.</p>
  <p>Please do not enter full names or other personal details.</p>
</section>;

function App() {
  const [url, setUrl] = useState(location.pathname + location.hash);
  useEffect(() => {
    const change = () => setUrl(location.pathname + location.hash);
    addEventListener('popstate', change);
    return () => removeEventListener('popstate', change);
  }, []);
  const path = location.pathname;
  const nav = (to, text) => <a href={to} onClick={e => { e.preventDefault(); go(to); }}>{text}</a>;
  const pages = { '/share': <Share />, '/about': <About />, '/privacy': <Privacy />, '/admin': <Admin /> };
  return <>
    <Hearts />
    <nav>{nav('/', 'Secret Crush ❤️')}<span>{nav('/share', 'Share')}{nav('/about', 'About')}{nav('/privacy', 'Privacy')}</span></nav>
    <main key={url}>{path.startsWith('/s/') ? <SecretPage id={path.slice(3)} /> : pages[path] || <Home />}</main>
    <Music />
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
