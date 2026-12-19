import { useCallback, useEffect, useMemo, useState } from 'react';

const STATUSES = ['Investigating', 'Identified', 'Monitoring', 'Resolved'];
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const EMPTY_FORM = { title: '', service: '', severity: 'Medium', owner: '', description: '' };

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || 'Could not complete that request.');
    error.details = body.details || [];
    throw error;
  }
  return body;
}

function Icon({ name, size = 18 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></>,
    pulse: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function timeAgo(value) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function initials(name) {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function IncidentForm({ incident, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(incident ? {
    title: incident.title, service: incident.service, severity: incident.severity,
    status: incident.status, owner: incident.owner, description: incident.description,
  } : EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try { await onSave(form); onClose(); }
    catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <div className="modal-head">
        <div><span className="eyebrow">{incident ? 'INCIDENT DETAILS' : 'NEW RECORD'}</span><h2 id="form-title">{incident ? 'Update incident' : 'Report an incident'}</h2></div>
        <button className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
      </div>
      <form onSubmit={submit} className="incident-form">
        <label className="field wide"><span>Incident title</span><input autoFocus required minLength="4" maxLength="120" value={form.title} onChange={set('title')} placeholder="e.g. Elevated API latency in ap-south-1" /></label>
        <label className="field"><span>Service</span><input required minLength="2" maxLength="60" value={form.service} onChange={set('service')} placeholder="Customer API" /></label>
        <label className="field"><span>Severity</span><select value={form.severity} onChange={set('severity')}>{SEVERITIES.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="field"><span>Owner</span><input required minLength="2" maxLength="60" value={form.owner} onChange={set('owner')} placeholder="Team member" /></label>
        {incident && <label className="field"><span>Status</span><select value={form.status} onChange={set('status')}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>}
        <label className="field wide"><span>What is happening?</span><textarea required minLength="8" maxLength="1000" rows="4" value={form.description} onChange={set('description')} placeholder="Share impact, symptoms, or the latest update…" /></label>
        {error && <p className="form-error wide" role="alert">{error}</p>}
        <div className="form-footer wide">
          {incident ? <button className="delete-button" type="button" onClick={onDelete}>Delete incident</button> : <span className="form-hint">All fields are required</span>}
          <div className="form-actions"><button className="button button-quiet" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : incident ? 'Save changes' : 'Create incident'}</button></div>
        </div>
      </form>
    </section>
  </div>;
}

function StatCard({ label, value, note, icon, tone }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={icon} /></div><div className="stat-copy"><span>{label}</span><div className="stat-value">{value}</div><small>{note}</small></div></article>;
}

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, critical: 0, monitoring: 0, resolved: 0 });
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All incidents');
  const [severityFilter, setSeverityFilter] = useState('All severities');
  const [modalIncident, setModalIncident] = useState(undefined);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [toast, setToast] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (statusFilter !== 'All incidents') params.set('status', statusFilter);
      if (severityFilter !== 'All severities') params.set('severity', severityFilter);
      const [list, totals] = await Promise.all([api(`/incidents?${params}`), api('/incidents/summary')]);
      setIncidents(list.data);
      setSummary(totals);
    } catch (error) { setApiError(error.message); }
    finally { setLoading(false); }
  }, [query, statusFilter, severityFilter]);

  useEffect(() => { const timer = setTimeout(refresh, 180); return () => clearTimeout(timer); }, [refresh]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const topSeverity = useMemo(() => incidents.filter((item) => item.severity === 'Critical' && item.status !== 'Resolved').length, [incidents]);

  const saveIncident = async (data) => {
    if (modalIncident) await api(`/incidents/${modalIncident._id}`, { method: 'PATCH', body: JSON.stringify(data) });
    else await api('/incidents', { method: 'POST', body: JSON.stringify(data) });
    await refresh();
    setToast(modalIncident ? 'Incident updated' : 'Incident added to the queue');
  };

  const updateStatus = async (incident, status) => {
    try {
      await api(`/incidents/${incident._id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refresh();
      setToast(status === 'Resolved' ? 'Incident marked as resolved' : 'Status updated');
    } catch (error) { setToast(error.message); }
  };

  const deleteIncident = async () => {
    if (!modalIncident || !window.confirm('Delete this incident permanently?')) return;
    try {
      await api(`/incidents/${modalIncident._id}`, { method: 'DELETE' });
      setModalIncident(undefined);
      await refresh();
      setToast('Incident deleted');
    } catch (error) { setToast(error.message); }
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#top" aria-label="BeaconOps home"><span className="brand-mark"><span /></span><span>beacon<span className="brand-light">ops</span><small>INCIDENT RESPONSE</small></span></a>
      <div className="workspace"><span className="workspace-dot">N</span><div><strong>Northstar Labs</strong><small>Engineering workspace</small></div><span className="chevron">⌄</span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        <a className="nav-link active" href="#incidents"><Icon name="grid"/><span>Overview</span><span className="nav-pill">{summary.active}</span></a>
        <a className="nav-link" href="#incidents"><Icon name="pulse"/><span>Incidents</span><span className="nav-count">{summary.total}</span></a>
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-orbit">✳</div><strong>Calm in the chaos.</strong><p>Keep every update, owner, and next step in one place.</p><a href="#incidents">Explore incidents <Icon name="arrow" size={15}/></a></div><div className="profile"><span className="avatar avatar-olive">DR</span><div><strong>Demo Responder</strong><small>Incident commander</small></div></div></div>
    </aside>

    <main className="main-content" id="top">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><strong>Overview</strong></div><div className="topbar-actions"><span className={`live-indicator ${apiError ? 'offline' : ''}`}><i/> {apiError ? 'API unavailable' : 'API connected'}</span><span className="topbar-divider"/><button className="button button-primary top-create" onClick={() => setModalIncident(null)}><Icon name="plus" size={17}/> New incident</button></div></header>

      <section className="page-content" id="incidents">
        <div className="page-heading"><div><div className="eyebrow">{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase()} <span className="heading-dot">·</span> GOOD {new Date().getHours() < 12 ? 'MORNING' : new Date().getHours() < 18 ? 'AFTERNOON' : 'EVENING'}</div><h1>Incident overview<span className="heading-period">.</span></h1><p>Stay ahead of what's happening across your services.</p></div><div className="date-chip"><Icon name="clock" size={16}/> Last 24 hours <span>⌄</span></div></div>

        <div className="stats-grid">
          <StatCard label="Active incidents" value={summary.active} note="Across all services" icon="pulse" tone="tone-orange" />
          <StatCard label="Critical issues" value={summary.critical} note="Needs immediate attention" icon="layers" tone="tone-red" />
          <StatCard label="Monitoring" value={summary.monitoring} note="Watching for recovery" icon="clock" tone="tone-blue" />
          <StatCard label="Resolved in 24h" value={summary.resolved} note="Nice work, team" icon="check" tone="tone-green" />
        </div>

        <section className="incidents-panel" aria-labelledby="incidents-title">
          <div className="panel-heading"><div><div className="eyebrow">LIVE QUEUE <span className="live-dot"/></div><h2 id="incidents-title">Incidents <span className="panel-total">{incidents.length}</span></h2></div><button className="button button-outline" onClick={() => setModalIncident(null)}><Icon name="plus" size={16}/> Report incident</button></div>
          <div className="toolbar"><div className="filter-tabs" role="group" aria-label="Filter by status">{['All incidents', 'Investigating', 'Monitoring', 'Resolved'].map((item) => <button key={item} className={`filter-tab ${statusFilter === item ? 'selected' : ''}`} onClick={() => setStatusFilter(item)}>{item}{item === 'All incidents' && <span>{summary.total}</span>}</button>)}</div><div className="filter-controls"><label className="search-field"><Icon name="search" size={17}/><input aria-label="Search incidents" placeholder="Search incidents…" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌘ K</kbd></label><label className="select-filter"><Icon name="filter" size={16}/><select aria-label="Filter by severity" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}><option>All severities</option>{SEVERITIES.map((item) => <option key={item}>{item}</option>)}</select><span>⌄</span></label></div></div>

          <div className="table-wrap"><table className="incident-table"><thead><tr><th>INCIDENT</th><th>SEVERITY</th><th>STATUS</th><th>OWNER</th><th>LAST UPDATE</th><th aria-label="Actions"/></tr></thead><tbody>
            {loading && incidents.length === 0 ? <tr><td colSpan="6"><div className="empty-state"><span className="loading-spinner"/> Loading incident queue…</div></td></tr> : incidents.length === 0 ? <tr><td colSpan="6"><div className="empty-state"><span className="empty-symbol"><Icon name="pulse" size={22}/></span><strong>{query || statusFilter !== 'All incidents' || severityFilter !== 'All severities' ? 'No incidents match these filters' : 'Your queue is clear'}</strong><span>{query || statusFilter !== 'All incidents' || severityFilter !== 'All severities' ? 'Try another search or filter.' : 'New incidents will appear here when they are reported.'}</span>{!query && statusFilter === 'All incidents' && <button className="button button-outline" onClick={() => setModalIncident(null)}><Icon name="plus" size={15}/> Report an incident</button>}</div></td></tr> : incidents.map((incident) => <tr key={incident._id}>
              <td><button className="incident-name" onClick={() => setModalIncident(incident)}>{incident.title}</button><span className="incident-service">{incident.service}</span></td>
              <td><span className={`severity severity-${incident.severity.toLowerCase()}`}><i/>{incident.severity}</span></td>
              <td><label className={`status-chip status-${incident.status.toLowerCase()}`}><span className="status-dot"/><select aria-label={`Status for ${incident.title}`} value={incident.status} onChange={(event) => updateStatus(incident, event.target.value)}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select><span className="status-chevron">⌄</span></label></td>
              <td><div className="owner-cell"><span className={`avatar avatar-${(incident.owner.charCodeAt(0) % 4)}`}>{initials(incident.owner)}</span><span>{incident.owner}</span></div></td>
              <td><span className="update-time">{timeAgo(incident.updatedAt || incident.startedAt)}</span></td>
              <td><button className="row-menu icon-button" aria-label={`Edit ${incident.title}`} onClick={() => setModalIncident(incident)}><Icon name="dots" size={17}/></button></td>
            </tr>)}
          </tbody></table></div>
          <div className="panel-footer"><span>{apiError ? <span className="connection-error" role="alert">API unavailable: {apiError}</span> : <><span className="footer-live"/> Showing {incidents.length} of {summary.total} incidents</>}</span><button className="text-button" onClick={refresh}>Refresh queue <span>↻</span></button></div>
        </section>

        <footer className="page-footer"><span>BeaconOps <span className="footer-separator">·</span> Built for clearer incident response</span><span>API <span className={`api-status ${apiError ? 'offline' : ''}`}>{apiError ? 'Disconnected' : 'Connected'}</span></span></footer>
      </section>
    </main>

    {modalIncident !== undefined && <IncidentForm incident={modalIncident} onClose={() => setModalIncident(undefined)} onSave={saveIncident} onDelete={deleteIncident} />}
    {toast && <div className="toast" role="status"><span className="toast-check"><Icon name="check" size={15}/></span>{toast}</div>}
  </div>;
}
