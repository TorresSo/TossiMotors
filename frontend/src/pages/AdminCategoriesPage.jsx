import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import useResource from '../hooks/useResource.js';
import ResourceState from '../components/ResourceState.jsx';
import CategoryForm from '../components/CategoryForm.jsx';
export default function AdminCategoriesPage() {
  const { privateRequest } = useAuth(); const load = useCallback(signal => privateRequest('/admin/categories', { signal }), [privateRequest]);
  const categories = useResource(load); const [editing, setEditing] = useState(null); const [deleting, setDeleting] = useState(null); const [notice, setNotice] = useState(''); const [failure, setFailure] = useState(''); const [busy, setBusy] = useState(false); const lock = useRef(false);
  async function save(body) {
    const { data } = await privateRequest(`/admin/categories${editing.id ? `/${editing.id}` : ''}`, { method: editing.id ? 'PATCH' : 'POST', body, expectedStatus: editing.id ? 200 : 201 });
    setEditing(null); setNotice(`Categoría «${data.name}» guardada (#${data.id}).`); categories.retry();
  }
  async function remove() {
    if (lock.current) return; lock.current = true; setBusy(true); setFailure('');
    try { await privateRequest(`/admin/categories/${deleting.id}`, { method: 'DELETE', expectedStatus: 204 }); setNotice(`Categoría «${deleting.name}» eliminada.`); setDeleting(null); categories.retry(); }
    catch (error) { setFailure(error.message || 'No pudimos eliminar. Reintentá.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <><h1>Categorías</h1><p>Listado completo: activas e inactivas. <Link to="/vehiculos">Ver selector del catálogo público</Link></p>
    {notice && <p role="status" className="form-success">{notice}</p>}
    {editing ? <section className="account-panel"><CategoryForm key={editing.id || 'new'} category={editing.id ? editing : undefined} onSave={save} onCancel={() => setEditing(null)} /></section> : deleting ? <section className="account-panel" role="region" aria-labelledby="delete-category-title"><h2 id="delete-category-title">Eliminar «{deleting.name}»</h2><p>¿Confirmás eliminar esta categoría? Sólo se puede eliminar si no tiene vehículos asociados, incluso inactivos.</p>{failure && <p role="alert" className="field-error">{failure}</p>}<div className="account-links"><button disabled={busy} onClick={remove}>{busy ? 'Eliminando…' : 'Confirmar eliminación'}</button><button className="secondary" disabled={busy} onClick={() => setDeleting(null)}>Cancelar</button></div></section> : <button onClick={() => { setEditing({}); setNotice(''); }}>Nueva categoría</button>}
    <ResourceState resource={categories} label="las categorías" />{categories.data && (categories.data.length ? <div className="query-list">{categories.data.map(category => <article className="query-row" key={category.id}><div><h2>{category.name}</h2><p>#{category.id} · {category.active ? 'Activa' : 'Inactiva'}</p><p>{category.description || 'Sin descripción'}</p></div><div className="account-links"><button className="secondary" disabled={!!editing || !!deleting} onClick={() => { setEditing(category); setNotice(''); }} aria-label={`Editar ${category.name}`}>Editar</button><button className="secondary" disabled={!!editing || !!deleting} onClick={() => { setDeleting(category); setFailure(''); setNotice(''); }} aria-label={`Eliminar ${category.name}`}>Eliminar</button></div></article>)}</div> : <p role="status">Todavía no hay categorías.</p>)}</>;
}
