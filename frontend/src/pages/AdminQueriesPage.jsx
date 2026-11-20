import { useCallback, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import useResource from '../hooks/useResource.js';
import ResourceState from '../components/ResourceState.jsx';
import QueryActions from '../components/QueryActions.jsx';
const statusLabels = { PENDING: 'Pendiente', READ: 'Leída', ANSWERED: 'Respondida' };
const date = (value) => new Date(value).toLocaleString('es-AR');
export function AdminLayout() {
  const auth = useAuth(); const navigate = useNavigate(); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const lock = useRef(false);
  async function logout() {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    try { await auth.logout(); navigate('/ingresar', { replace: true }); }
    catch { setError('No pudimos cerrar la sesión en el servidor. Intentá nuevamente.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="container section admin-shell"><div className="admin-heading"><div><p className="eyebrow">ADMINISTRACIÓN</p><nav className="account-links" aria-label="Administración"><NavLink to="/admin/vehiculos">Vehículos</NavLink><NavLink to="/admin/consultas">Bandeja de consultas</NavLink><NavLink to="/admin/categorias">Categorías</NavLink><NavLink to="/admin/comercio">Información del comercio</NavLink><NavLink to="/admin/perfil">Mi perfil</NavLink><NavLink to="/admin/usuarios/nuevo">Alta de administrador</NavLink></nav></div><button className="secondary" onClick={logout} disabled={busy}>{busy ? 'Cerrando sesión…' : 'Cerrar sesión'}</button></div>{error && <p role="alert" className="field-error">{error}</p>}<div className="admin-content"><Outlet /></div></div>;
}
export function AdminIndex() { return <Navigate to="vehiculos" replace />; }
export function AdminQueriesPage() {
  const { privateRequest } = useAuth(); const [search, setSearch] = useSearchParams();
  const raw = search.get('page'); const page = /^[1-9]\d*$/.test(raw || '') && Number(raw) <= 1000000 ? Number(raw) : 1;
  const status = Object.hasOwn(statusLabels, search.get('status')) ? search.get('status') : '';
  const returnSearch = new URLSearchParams({page:String(page), ...(status?{status}:{})}).toString();
  const load = useCallback((signal) => privateRequest(`/queries?page=${page}&limit=20&sortBy=createdAt&sortOrder=desc${status ? `&status=${status}` : ''}`, { signal }), [privateRequest, page, status]);
  const queries = useResource(load);
  return <><h1>Consultas</h1><p className="muted">Abrir una consulta no cambia su estado.</p><label>Filtrar por estado<select value={status} onChange={event=>setSearch({page:'1',...(event.target.value?{status:event.target.value}:{})})}><option value="">Todos</option>{Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><ResourceState resource={queries} label="las consultas" />
    {queries.data && (queries.data.length ? <div className="query-list">{queries.data.map((query) => <article key={query.id} className="query-row"><div><span className="query-status">{statusLabels[query.status]} · {query.status}</span><h2><Link to={`${query.id}?${returnSearch}`}>#{query.id} · {query.subject}</Link></h2><p>{query.vehicleId ? `Vehículo #${query.vehicleId}` : 'Consulta general o sin vehículo vinculado'} · {date(query.createdAt)}</p></div><Link to={`${query.id}?${returnSearch}`} aria-label={`Abrir consulta ${query.id}`}>Ver detalle →</Link></article>)}</div> : <p role="status">No hay consultas en esta página.</p>)}
    {queries.meta && <nav className="pagination" aria-label="Páginas de consultas"><button disabled={page === 1} onClick={() => setSearch({ page: String(page - 1), ...(status?{status}:{}) })}>Anterior</button><span>Página {page}</span><button disabled={page * queries.meta.limit >= queries.meta.total} onClick={() => setSearch({ page: String(page + 1), ...(status?{status}:{}) })}>Siguiente</button></nav>}
  </>;
}
export function AdminQueryPage() {
  const { id } = useParams(); const [search] = useSearchParams(); const { privateRequest } = useAuth();
  const load = useCallback((signal) => privateRequest(`/queries/${encodeURIComponent(id)}`, { signal }), [privateRequest, id]);
  const resource = useResource(load);
  const [saved,setSaved] = useState(null);
  const query = {...resource, data: saved?.id===Number(id)?saved:resource.data};
  const page = /^[1-9]\d*$/.test(search.get('page') || '') ? search.get('page') : '1';
  const back = `/admin/consultas?${new URLSearchParams({page,...(Object.hasOwn(statusLabels,search.get('status'))?{status:search.get('status')}:{})})}`;
  return <><Link className="back-link" to={back}>← Volver a consultas</Link><ResourceState resource={query} label="la consulta" />{query.data && <article className="query-detail"><p className="query-status">{statusLabels[query.data.status]} · {query.data.status}</p><h1>Consulta #{query.data.id}</h1><h2>{query.data.subject}</h2>
    <dl className="technical-data">{[['Nombre', query.data.name], ['Email', query.data.email], ['Teléfono', query.data.phone || 'No informado'], ['Vehículo', query.data.vehicle ? `#${query.data.vehicle.id} · ${[query.data.vehicle.brand, query.data.vehicle.model, query.data.vehicle.version].filter(Boolean).join(' ')}` : 'Consulta general o sin vehículo vinculado'], ['Fecha', date(query.data.createdAt)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><h2>Mensaje</h2><p className="query-message">{query.data.message}</p>
  {query.data.vehicle && <Link to={`/admin/vehiculos/${query.data.vehicle.id}`}>Ver vehículo asociado</Link>}<QueryActions key={query.data.id} query={query.data} back={back} onUpdated={setSaved}/></article>}</>;
}
