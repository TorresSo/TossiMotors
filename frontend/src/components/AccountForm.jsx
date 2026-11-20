import { useId, useRef, useState } from 'react';
import { fieldErrors } from '../lib/forms.js';
import { accountInput, validateAccount } from '../lib/accounts.js';
const labels = { name: 'Nombre', surname: 'Apellido', email: 'Correo', phone: 'Teléfono', password: 'Contraseña', currentPassword: 'Contraseña actual', newPassword: 'Contraseña nueva', token: 'Token del correo' };
export default function AccountForm({ fields, initial = {}, submitLabel, onSubmit }) {
  const id = useId(); const lock = useRef(false);
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(field => [field, initial[field] || ''])));
  const [errors, setErrors] = useState({}); const [failure, setFailure] = useState(''); const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); if (lock.current) return;
    const required = fields.filter(field => field !== 'currentPassword' || values.email.trim().toLowerCase() !== initial.email);
    const invalid = validateAccount(values, required); setErrors(invalid); setFailure(''); setSuccess('');
    if (Object.keys(invalid).length) return;
    lock.current = true; setBusy(true);
    try {
      const result = await onSubmit(accountInput(values, required));
      setSuccess(result || 'Operación completada.');
      setValues(current => Object.fromEntries(Object.entries(current).map(([field, value]) => [field, /password/i.test(field) || field === 'token' ? '' : value])));
    } catch (error) {
      const mapped = fieldErrors(error, fields);
      if (error.code === 'EMAIL_IN_USE') mapped.email = 'Este correo ya está registrado.';
      if (error.code === 'INVALID_CREDENTIALS' && fields.includes('currentPassword')) mapped.currentPassword = 'Contraseña actual incorrecta. Tu sesión sigue abierta.';
      if (error.code === 'INVALID_RESET_TOKEN') mapped.token = 'Token inválido, vencido o ya utilizado. Solicitá uno nuevo.';
      setErrors(mapped);
      setFailure(error.code === 'REGISTRATION_CLOSED' ? 'El registro inicial está cerrado. Un administrador debe dar de alta tu cuenta desde el panel.' : Object.keys(mapped).length ? 'Revisá el campo señalado.' : error.message || 'No pudimos completar la solicitud. Reintentá.');
    } finally { lock.current = false; setBusy(false); }
  }
  return <form noValidate onSubmit={submit} aria-busy={busy}>{fields.map(field => <div className="form-field" key={field}>
    <label htmlFor={`${id}-${field}`}>{labels[field]}{field === 'currentPassword' ? ' (sólo al cambiar el correo)' : ''}</label>
    <input id={`${id}-${field}`} name={field} type={/password/i.test(field) || field === 'token' ? 'password' : field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'} autoComplete={field === 'token' ? 'off' : field === 'currentPassword' ? 'current-password' : /password/i.test(field) ? 'new-password' : field === 'name' ? 'given-name' : field === 'surname' ? 'family-name' : field === 'phone' ? 'tel' : 'email'} spellCheck={false} value={values[field]} readOnly={busy} required={field !== 'currentPassword'} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${id}-${field}-error` : undefined} onChange={event => setValues(current => ({ ...current, [field]: event.target.value }))} />
    {errors[field] && <p id={`${id}-${field}-error`} role="alert" className="field-error">{errors[field]}</p>}
  </div>)}{failure && <p role="alert" className="field-error">{failure}</p>}{success && <p role="status" className="form-success">{success}</p>}<button disabled={busy}>{busy ? 'Procesando…' : submitLabel}</button></form>;
}
