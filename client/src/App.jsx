import { useEffect, useState } from 'react';

import { api, qs, Msg, AMENITIES, CATS, TYPES } from './shared.jsx';
import Landlord from './Landlord.jsx';

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ role: 'student' });
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    try {
      const d = await api(`/auth/${mode}`, { method: 'POST', body: f });
      localStorage.setItem('cn_token', d.token);
      onAuth(d.user);
    } catch (e) { setErr(e.message); }
  };
  return (
    <div className="auth">
      <h2>{mode === 'login' ? 'Sign in to CampusNest' : 'Create your account'}</h2>
      <p className="mute">Find a room, a roommate, and the things you need nearby.</p>
      <div className="form" style={{ marginTop: 16 }}>
        {mode === 'register' && <>
          <label>Full name<input onChange={set('name')} /></label>
          <label>Phone number<input onChange={set('phone')} /></label>
          <label>I am a
            <select value={f.role} onChange={set('role')}><option value="student">Student</option><option value="landlord">Landlord</option></select>
          </label>
          {f.role === 'student' && <label>College<input onChange={set('college')} /></label>}
        </>}
        <label>Email<input type="email" onChange={set('email')} /></label>
        <label>Password<input type="password" onChange={set('password')} /></label>
        <Msg e={err} />
        <button className="primary" onClick={submit}>{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button className="ghost" style={{ color: 'var(--pine)' }} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Sign in'}
        </button>
      </div>
    </div>
  );
}

function ListingCard({ l, user }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ phone: user.phone || '', message: '', move_in: '' });
  const [msg, setMsg] = useState({});
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const send = async () => {
    try {
      await api(`/listings/${l.id}/inquiry`, { method: 'POST', body: f });
      setMsg({ ok: 'Enquiry sent. The owner will call you on the number you gave.' });
      setOpen(false);
    } catch (e) { setMsg({ e: e.message }); }
  };
  return (
    <article className="card">
      <div className="row">
        <h3>{l.title}</h3>
        {l.match != null && <div className="score" title="Match score">{l.match}%</div>}
      </div>
      <div className="rent">₹{l.rent.toLocaleString('en-IN')}<small> / month</small></div>
      <div className="mute">{l.type} in {l.locality} · by {l.owner_name}</div>
      {l.near && <div className="mute">Near {l.near}</div>}
      {l.description && <p style={{ margin: 0 }}>{l.description}</p>}
      <div className="tags">{l.amenities.map(a => <span key={a}>{a}</span>)}</div>
      {l.owner_phone && <div className="mute">Owner phone: <a href={`tel:${l.owner_phone}`}>{l.owner_phone}</a></div>}
      {open ? (
        <div className="form">
          <label>Your phone number<input value={f.phone} onChange={set('phone')} /></label>
          <label>Move-in date<input type="date" value={f.move_in} onChange={set('move_in')} /></label>
          <label>Message to the owner<textarea rows="2" value={f.message} onChange={set('message')} placeholder="Is the room available? Can I visit this weekend?" /></label>
          <button className="primary" onClick={send}>Send enquiry</button>
        </div>
      ) : <button className="primary" onClick={() => setOpen(true)}>Contact owner</button>}
      <Msg e={msg.e} ok={msg.ok} />
    </article>
  );
}

function MyEnquiries() {
  const [items, setItems] = useState(null);
  useEffect(() => { api('/inquiries/mine').then(setItems).catch(() => setItems([])); }, []);
  const label = { new: 'Waiting for the owner', contacted: 'The owner has contacted you', closed: 'Closed' };
  return (
    <>
      <h2>My enquiries</h2>
      <p className="mute">Rooms you have contacted. Owners will call you on the number you gave.</p>
      {items && !items.length ? <div className="empty" style={{ marginTop: 16 }}>You have not contacted any owners yet. Open Housing and choose Contact owner on a room.</div> :
        <div className="grid" style={{ marginTop: 16 }}>{(items || []).map(x => (
          <article className="card" key={x.id}>
            <h3>{x.title || 'Room no longer listed'}</h3>
            <div className="mute">{x.locality}{x.rent && ` · ₹${x.rent.toLocaleString('en-IN')} / month`} · {x.owner_name}</div>
            <p style={{ margin: 0 }}>{x.message}</p>
            <div className="tags"><span>{label[x.status]}</span></div>
            {x.owner_phone && <div className="mute">Owner phone: <a href={`tel:${x.owner_phone}`}>{x.owner_phone}</a></div>}
          </article>))}</div>}
    </>
  );
}

function Housing({ user }) {
  const [f, setF] = useState({});
  const [items, setItems] = useState([]);
  const [rec, setRec] = useState(false);
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const load = async (recommended = rec) => {
    setErr('');
    try { setItems(await api(recommended ? '/listings/recommended' : '/listings' + qs(f))); } catch (e) { setErr(e.message); setItems([]); }
  };
  useEffect(() => { load(); }, [rec]);
  return (
    <>
      <h2>Find a place to stay</h2>
      {user.role === 'student' && <div className="seg" style={{ maxWidth: 360, marginTop: 16 }}>
        <button aria-pressed={!rec} onClick={() => setRec(false)}>Browse all</button>
        <button aria-pressed={rec} onClick={() => setRec(true)}>Recommended for me</button>
      </div>}
      {!rec && <div className="bar">
        <label>Locality<input onChange={set('locality')} /></label>
        <label>Min ₹<input type="number" onChange={set('min')} style={{ width: 100 }} /></label>
        <label>Max ₹<input type="number" onChange={set('max')} style={{ width: 100 }} /></label>
        <label>Type<select onChange={set('type')}><option value="">Any</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Amenity<select onChange={set('amenity')}><option value="">Any</option>{AMENITIES.map(t => <option key={t}>{t}</option>)}</select></label>
        <button className="primary" onClick={() => load()}>Search</button>
      </div>}
      <Msg e={err} />
      {!err && !items.length ? <div className="empty">No rooms match yet. Try a wider budget or another locality.</div>
        : <div className="grid">{items.map(l => <ListingCard key={l.id} l={l} user={user} />)}</div>}
    </>
  );
}

function Roommates() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => { api('/roommates').then(setItems).catch(e => setErr(e.message)); }, []);
  const sleep = ['', 'Early riser', 'Flexible', 'Night owl'];
  return (
    <>
      <h2>Roommates who fit your lifestyle</h2>
      <p className="mute">Scores compare cleanliness, sleep schedule, guests, smoking and budget.</p>
      <Msg e={err} />
      {!err && !items.length ? <div className="empty">No other students have filled their preferences yet. Check back soon.</div> :
        <div className="grid" style={{ marginTop: 16 }}>{items.map(r => (
          <article className="card" key={r.id}>
            <div className="row"><h3>{r.name}</h3><div className="score">{r.compatibility}%</div></div>
            <div className="mute">{r.college || 'College not set'}{r.preferred_locality && ` · looking in ${r.preferred_locality}`}</div>
            <div className="tags">
              {r.budget && <span>Budget ₹{r.budget.toLocaleString('en-IN')}</span>}
              <span>{sleep[r.preferences.sleep] || 'Sleep: any'}</span>
              <span>Cleanliness {r.preferences.cleanliness ?? '–'}/5</span>
              <span>{r.preferences.smoking ? 'Smoker' : 'Non-smoker'}</span>
            </div>
          </article>))}</div>}
    </>
  );
}

function Resources({ user }) {
  const [f, setF] = useState({});
  const [items, setItems] = useState([]);
  const [inc, setInc] = useState([]);
  const [n, setN] = useState({ category: 'Books', mode: 'lend' });
  const [msg, setMsg] = useState({});
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const load = () => { api('/resources' + qs(f)).then(setItems); api('/requests/incoming').then(setInc); };
  useEffect(load, []);
  const act = async (fn, ok) => { try { await fn(); setMsg({ ok }); load(); } catch (e) { setMsg({ e: e.message }); } };
  return (
    <>
      <h2>Share what you don't need, find what you do</h2>
      <div className="card form" style={{ maxWidth: 'none', margin: '16px 0' }}>
        <h3>List an item</h3>
        <div className="two">
          <label>Item<input onChange={e => setN({ ...n, title: e.target.value })} /></label>
          <label>Locality<input onChange={e => setN({ ...n, locality: e.target.value })} /></label>
          <label>Category<select onChange={e => setN({ ...n, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Offer to<select onChange={e => setN({ ...n, mode: e.target.value })}><option value="lend">Lend (free)</option><option value="rent">Rent</option><option value="sell">Sell</option></select></label>
          {n.mode !== 'lend' && <label>Price (₹)<input type="number" onChange={e => setN({ ...n, price: e.target.value })} /></label>}
        </div>
        <button className="primary" onClick={() => act(() => api('/resources', { method: 'POST', body: n }), 'Item listed')}>List item</button>
      </div>
      <Msg e={msg.e} ok={msg.ok} />
      {inc.length > 0 && <div className="card" style={{ marginBottom: 16 }}><h3>Requests for your items</h3>
        {inc.map(r => <div className="row" key={r.id}><span>{r.requester} wants <b>{r.title}</b></span>
          {r.status === 'pending' ? <span className="seg">
            <button onClick={() => act(() => api(`/requests/${r.id}`, { method: 'PATCH', body: { status: 'approved' } }), 'Request approved')}>Approve</button>
            <button onClick={() => act(() => api(`/requests/${r.id}`, { method: 'PATCH', body: { status: 'declined' } }), 'Request declined')}>Decline</button></span>
            : <span className="mute">{r.status}</span>}</div>)}</div>}
      <div className="bar">
        <label>Category<select onChange={set('category')}><option value="">All</option>{CATS.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Mode<select onChange={set('mode')}><option value="">All</option><option value="lend">Lend</option><option value="rent">Rent</option><option value="sell">Sell</option></select></label>
        <label>Locality<input onChange={set('locality')} /></label>
        <button className="primary" onClick={load}>Search</button>
      </div>
      {!items.length ? <div className="empty">Nothing listed here yet. Be the first to share something.</div> :
        <div className="grid">{items.map(r => (
          <article className="card" key={r.id}>
            <h3>{r.title}</h3>
            <div className="mute">{r.category} · {r.locality || 'Locality not set'} · by {r.owner_name}</div>
            <div className="row"><span className="rent">{r.mode === 'lend' ? 'Free to borrow' : `₹${r.price}`}<small>{r.mode === 'rent' ? ' / month' : ''}</small></span>
              {r.owner_id !== user.id && <button className="primary" onClick={() => act(() => api(`/resources/${r.id}/request`, { method: 'POST' }), 'Request sent to the owner')}>Request</button>}</div>
          </article>))}</div>}
    </>
  );
}

function Profile({ user, setUser }) {
  const p = user.preferences || {};
  const [f, setF] = useState({ phone: user.phone || '', looking: !!user.looking, name: user.name, college: user.college || '', budget: user.budget || '', preferred_locality: user.preferred_locality || '',
    sleep: p.sleep || 2, cleanliness: p.cleanliness || 3, guests: p.guests || 3, smoking: !!p.smoking, amenities: p.amenities || [] });
  const [msg, setMsg] = useState({});
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const toggle = a => setF({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter(x => x !== a) : [...f.amenities, a] });
  const save = async () => {
    try {
      const { sleep, cleanliness, guests, smoking, amenities, ...rest } = f;
      const u = await api('/profile', { method: 'PUT', body: { ...rest, preferences: { sleep: +sleep, cleanliness: +cleanliness, guests: +guests, smoking, amenities } } });
      setUser(u); setMsg({ ok: 'Profile saved' });
    } catch (e) { setMsg({ e: e.message }); }
  };
  return (
    <div className="form">
      <h2>Your profile</h2>
      <p className="mute">These details power your housing recommendations and roommate matches.</p>
      <div className="two">
        <label>Name<input value={f.name} onChange={set('name')} /></label>
        <label>College<input value={f.college} onChange={set('college')} /></label>
        <label>Phone number<input value={f.phone} onChange={set('phone')} /></label>
        <label>Monthly budget (₹)<input type="number" value={f.budget} onChange={set('budget')} /></label>
        <label>Preferred locality<input value={f.preferred_locality} onChange={set('preferred_locality')} /></label>
        <label>Sleep schedule<select value={f.sleep} onChange={set('sleep')}><option value="1">Early riser</option><option value="2">Flexible</option><option value="3">Night owl</option></select></label>
        <label>Smoking<select value={f.smoking} onChange={e => setF({ ...f, smoking: e.target.value === 'true' })}><option value="false">Non-smoker</option><option value="true">Smoker</option></select></label>
        <label>Cleanliness (1 relaxed – 5 spotless)<input type="range" min="1" max="5" value={f.cleanliness} onChange={set('cleanliness')} /></label>
        <label>Guests (1 rarely – 5 often)<input type="range" min="1" max="5" value={f.guests} onChange={set('guests')} /></label>
      </div>
      <fieldset style={{ border: 0, padding: 0 }}><legend className="mute">Must-have amenities</legend>
        <div className="tags">{AMENITIES.map(a => <label key={a} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={f.amenities.includes(a)} onChange={() => toggle(a)} />{a}</label>)}</div></fieldset>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)' }}>
        <input type="checkbox" checked={f.looking} onChange={e => setF({ ...f, looking: e.target.checked })} />
        Show my budget, area and phone number to landlords, so they can contact me about rooms
      </label>
      <Msg e={msg.e} ok={msg.ok} />
      <button className="primary" onClick={save}>Save profile</button>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('housing');
  useEffect(() => { api('/me').then(setUser).catch(() => {}).finally(() => setReady(true)); }, []);
  if (!ready) return null;
  if (!user) return <Auth onAuth={setUser} />;
  const signOut = () => { localStorage.removeItem('cn_token'); setUser(null); };
  if (user.role === 'landlord') return <Landlord user={user} setUser={setUser} onSignOut={signOut} />;
  const tabs = [['housing', 'Housing'], ['roommates', 'Roommates'], ['resources', 'Resources'], ['enquiries', 'My enquiries'], ['profile', 'Profile']];
  return (
    <>
      <header>
        <h1>Campus<span>Nest</span></h1>
        <nav>{tabs.map(([k, label]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{label}</button>)}</nav>
        <button className="ghost" onClick={signOut}>Sign out ({user.name})</button>
      </header>
      <main>
        {tab === 'housing' && <Housing user={user} />}
        {tab === 'roommates' && <Roommates />}
        {tab === 'enquiries' && <MyEnquiries />}
        {tab === 'resources' && <Resources user={user} />}
        {tab === 'profile' && <Profile user={user} setUser={setUser} />}
      </main>
    </>
  );
}
