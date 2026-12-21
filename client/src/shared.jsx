import { useState } from 'react';

export const AMENITIES = ['WiFi', 'Food included', 'AC', 'Laundry', 'Parking', 'Power backup', 'Study desk'];
export const TYPES = ['PG', 'Shared room', 'Private room', '1BHK', '2BHK'];
export const CATS = ['Books', 'Furniture', 'Electronics', 'Kitchen', 'Other'];

export async function api(path, { method = 'GET', body } = {}) {
  const t = localStorage.getItem('cn_token');
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(t && { Authorization: `Bearer ${t}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
export const qs = o => '?' + new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v))).toString();
export const Msg = ({ e, ok }) => (e ? <p className="err" role="alert">{e}</p> : ok ? <p className="ok">{ok}</p> : null);

export function ListingForm({ onDone }) {
  const [f, setF] = useState({ type: 'PG', amenities: [] });
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const toggle = a => setF({ ...f, amenities: f.amenities.includes(a) ? f.amenities.filter(x => x !== a) : [...f.amenities, a] });
  const save = async () => {
    try { await api('/listings', { method: 'POST', body: f }); onDone(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="card form" style={{ maxWidth: 'none' }}>
      <h3>Publish a room</h3>
      <div className="two">
        <label>Title<input onChange={set('title')} /></label>
        <label>Locality<input onChange={set('locality')} /></label>
        <label>Monthly rent (₹)<input type="number" onChange={set('rent')} /></label>
        <label>Type<select value={f.type} onChange={set('type')}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Near (college or landmark)<input onChange={set('near')} /></label>
      </div>
      <label>Description<textarea rows="2" onChange={set('description')} /></label>
      <div className="tags">{AMENITIES.map(a => <label key={a} style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={f.amenities.includes(a)} onChange={() => toggle(a)} />{a}</label>)}</div>
      <Msg e={err} />
      <button className="primary" onClick={save}>Publish listing</button>
    </div>
  );
}

