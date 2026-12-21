import { useEffect, useState } from 'react';
import { api, Msg, ListingForm } from './shared.jsx';

function useLoad(path) {
  const [data, setData] = useState(null);
  const load = () => api(path).then(setData).catch(() => setData([]));
  useEffect(() => { load(); }, [path]);
  return [data, load];
}
const when = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const Call = ({ phone }) => phone ? <a href={`tel:${phone}`}>{phone}</a> : <span>no phone given</span>;

function EnquiryCard({ i, onChange }) {
  const set = status => api(`/host/inquiries/${i.id}`, { method: 'PATCH', body: { status } }).then(onChange);
  const label = { new: 'New', contacted: 'Contacted', closed: 'Closed' }[i.status];
  return (
    <article className="card">
      <div className="row"><h3>{i.student_name}</h3><span className="mute">{label}</span></div>
      <div className="mute">{i.college || 'College not set'} · for {i.listing_title} · {when(i.created_at)}</div>
      <p style={{ margin: 0 }}>{i.message}</p>
      <div className="mute">{i.move_in && `Wants to move in ${i.move_in} · `}Call <Call phone={i.phone} /></div>
      {i.status !== 'closed' && <div className="seg">
        {i.status === 'new' && <button onClick={() => set('contacted')}>Mark as contacted</button>}
        <button onClick={() => set('closed')}>Close enquiry</button>
      </div>}
    </article>
  );
}

function StudentCard({ s }) {
  return (
    <article className="card">
      <h3>{s.name}</h3>
      <div className="mute">{s.college || 'College not set'}</div>
      <div className="tags">
        {s.budget ? <span>Budget ₹{s.budget.toLocaleString('en-IN')}</span> : null}
        {s.preferred_locality && <span>Wants {s.preferred_locality}</span>}
        {s.amenities.map(a => <span key={a}>{a}</span>)}
      </div>
      <div>{s.fits ? <b>Fits {s.fits} of your rooms</b> : <span className="mute">None of your rooms fit right now</span>}</div>
      <div className="mute">Call <Call phone={s.phone} /></div>
    </article>
  );
}

function Rooms({ rooms, reload }) {
  const [adding, setAdding] = useState(false);
  const toggle = r => api(`/host/listings/${r.id}`, { method: 'PATCH', body: { available: !r.available } }).then(reload);
  const del = r => window.confirm(`Delete "${r.title}"? Its enquiries will be removed too.`) && api(`/host/listings/${r.id}`, { method: 'DELETE' }).then(reload);
  return (
    <>
      <div className="row"><h2>My rooms</h2>
        <button className="primary" onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'Add a room'}</button></div>
      {adding && <div style={{ marginTop: 16 }}><ListingForm onDone={() => { setAdding(false); reload(); }} /></div>}
      {!rooms.length ? <div className="empty" style={{ marginTop: 16 }}>You have not listed any rooms yet. Add your first room to start getting enquiries.</div> :
        <div className="grid" style={{ marginTop: 16 }}>{rooms.map(r => (
          <article className="card" key={r.id}>
            <div className="row"><h3>{r.title}</h3><span className="mute">{r.available ? 'Live' : 'Full'}</span></div>
            <div className="rent">₹{r.rent.toLocaleString('en-IN')}<small> / month</small></div>
            <div className="mute">{r.type} in {r.locality}{r.near && ` · near ${r.near}`}</div>
            <div className="mute">{r.enquiries} enquir{r.enquiries === 1 ? 'y' : 'ies'}</div>
            <div className="seg">
              <button onClick={() => toggle(r)}>{r.available ? 'Mark as full' : 'Make available'}</button>
              <button onClick={() => del(r)}>Delete</button>
            </div>
          </article>))}</div>}
    </>
  );
}

function HostProfile({ user, setUser }) {
  const [f, setF] = useState({ name: user.name, phone: user.phone || '' });
  const [msg, setMsg] = useState({});
  const save = async () => {
    try { setUser(await api('/profile', { method: 'PUT', body: f })); setMsg({ ok: 'Details saved' }); }
    catch (e) { setMsg({ e: e.message }); }
  };
  return (
    <div className="form">
      <h2>Your details</h2>
      <p className="mute">Students see your name and phone number on your room listings.</p>
      <label>Name<input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label>Phone number<input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      <Msg e={msg.e} ok={msg.ok} />
      <button className="primary" onClick={save}>Save details</button>
    </div>
  );
}

export default function Landlord({ user, setUser, onSignOut }) {
  const [tab, setTab] = useState('overview');
  const [rooms, loadRooms] = useLoad('/host/listings');
  const [inq, loadInq] = useLoad('/host/inquiries');
  const [students] = useLoad('/host/students');
  const R = rooms || [], I = inq || [], S = students || [];
  const fresh = I.filter(i => i.status === 'new');
  const reload = () => { loadRooms(); loadInq(); };
  const nav = [['overview', 'Overview'], ['rooms', 'My rooms'], ['enquiries', 'Enquiries', fresh.length], ['students', 'Students looking', S.length], ['profile', 'Your details']];
  return (
    <>
      <header className="host">
        <h1>Campus<span>Nest</span> Host</h1>
        <span style={{ flex: 1 }} />
        <button className="ghost" onClick={onSignOut}>Sign out ({user.name})</button>
      </header>
      <div className="hostwrap">
        <aside className="side">
          {nav.map(([k, label, n]) => (
            <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              {label}{n > 0 && <span className="badge">{n}</span>}
            </button>))}
        </aside>
        <section className="hostmain">
          {tab === 'overview' && <>
            <h2>Welcome, {user.name}</h2>
            <div className="stats">
              <div className="card stat"><b>{R.filter(r => r.available).length}</b><span className="mute">Rooms live</span></div>
              <div className="card stat"><b>{fresh.length}</b><span className="mute">New enquiries</span></div>
              <div className="card stat"><b>{S.length}</b><span className="mute">Students looking</span></div>
            </div>
            <h3 className="sec">New enquiries</h3>
            {!fresh.length ? <div className="empty">No new enquiries. Keep your rooms up to date to attract students.</div> :
              <div className="grid">{fresh.slice(0, 3).map(i => <EnquiryCard key={i.id} i={i} onChange={reload} />)}</div>}
            <h3 className="sec">Students who fit your rooms</h3>
            {!S.some(s => s.fits) ? <div className="empty">No matching students yet.</div> :
              <div className="grid">{S.filter(s => s.fits).slice(0, 3).map(s => <StudentCard key={s.id} s={s} />)}</div>}
          </>}
          {tab === 'rooms' && <Rooms rooms={R} reload={reload} />}
          {tab === 'enquiries' && <>
            <h2>Enquiries from students</h2>
            {!I.length ? <div className="empty" style={{ marginTop: 16 }}>No enquiries yet.</div> :
              <div className="grid" style={{ marginTop: 16 }}>{I.map(i => <EnquiryCard key={i.id} i={i} onChange={reload} />)}</div>}
          </>}
          {tab === 'students' && <>
            <h2>Students looking for rooms</h2>
            <p className="mute">Only students who chose to share their details appear here. Rooms that fit are matched on budget and area.</p>
            {!S.length ? <div className="empty" style={{ marginTop: 16 }}>No students are looking right now.</div> :
              <div className="grid" style={{ marginTop: 16 }}>{S.map(s => <StudentCard key={s.id} s={s} />)}</div>}
          </>}
          {tab === 'profile' && <HostProfile user={user} setUser={setUser} />}
        </section>
      </div>
    </>
  );
}
