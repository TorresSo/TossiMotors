import { useId, useRef, useState } from 'react';
export default function CategoryForm({ category, onSave, onCancel }) {
  const id = useId(); const lock = useRef(false);
  const [values, setValues] = useState({ name: category?.name || '', description: category?.description || '', active: category?.active ?? true });
  const [errors, setErrors] = useState({}); const [failure, setFailure] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); if (lock.current) return;
    const name = values.name.trim(); const description = values.description.trim(); const invalid = {};
    if (!name || name.length > 80 || name.includes('\0')) invalid.name = 'Ingresá un nombre de hasta 80 caracteres.';
    if (description.length > 500 || description.includes('\0')) invalid.description = 'La descripción admite hasta 500 caracteres.';
    setErrors(invalid); setFailure(''); if (Object.keys(invalid).length) return;
    lock.current = true; setBusy(true);
    try { await onSave({ name, description: description || null, active: values.active }); }
    catch (error) { if (error.status === 409) setErrors({ name: error.message }); else setFailure(error.message || 'No pudimos guardar. Reintentá.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <form noValidate onSubmit={submit} aria-busy={busy}><h2>{category ? `Editar ${category.name}` : 'Nueva categoría'}</h2>
    {['name','description'].map(field => <div className="form-field" key={field}><label htmlFor={`${id}-${field}`}>{field === 'name' ? 'Nombre' : 'Descripción (opcional)'}</label>
      {field === 'name' ? <input id={`${id}-${field}`} value={values[field]} readOnly={busy} required aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${id}-${field}-error` : undefined} onChange={event => setValues({ ...values, [field]: event.target.value })} /> : <textarea id={`${id}-${field}`} value={values[field]} readOnly={busy} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${id}-${field}-error` : undefined} onChange={event => setValues({ ...values, [field]: event.target.value })} />}
      {errors[field] && <p id={`${id}-${field}-error`} role="alert" className="field-error">{errors[field]}</p>}</div>)}
    <label className="category-check"><input type="checkbox" checked={values.active} disabled={busy} onChange={event => setValues({ ...values, active: event.target.checked })} />Categoría activa</label><p className="muted">Al desactivarla, la categoría y sus vehículos dejan de mostrarse al público. Los vehículos conservan su estado individual.</p>
    {failure && <p role="alert" className="field-error">{failure}</p>}<div className="account-links"><button disabled={busy}>{busy ? 'Guardando…' : 'Guardar categoría'}</button><button type="button" className="secondary" disabled={busy} onClick={onCancel}>Cancelar</button></div>
  </form>;
}
