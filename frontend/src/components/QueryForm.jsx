import { useId, useRef, useState } from 'react';
import { createQuery } from '../api/session.js';
import { fieldErrors, queryInput, validateQuery } from '../lib/forms.js';

export default function QueryForm({ vehicle }) {
  const id = useId();
  const initial = () => ({ name: '', email: '', phone: '', subject: vehicle ? `Consulta por ${vehicle.name}`.slice(0, 160) : '', message: '' });
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    const invalid = validateQuery(values);
    setErrors(invalid); setFailure('');
    if (Object.keys(invalid).length) return;
    lock.current = true; setBusy(true);
    try {
      const { data } = await createQuery(queryInput(values, vehicle?.id));
      setReceipt(data);
    } catch (error) {
      setErrors(fieldErrors(error, ['name', 'email', 'phone', 'subject', 'message', 'vehicleId']));
      setFailure(error.status === 0 || error.code === 'UNEXPECTED_STATUS' ? 'No pudimos confirmar el envío. Conservamos tu mensaje; verificá si se recibió antes de volver a enviarlo.' : error.message);
    } finally { lock.current = false; setBusy(false); }
  }
  if (receipt) return <div className="form-success" role="status"><h2>Consulta enviada correctamente</h2><p>Tu número de consulta es <strong>#{receipt.id}</strong>.</p><p>Recibimos tu mensaje.</p><button className="secondary" onClick={() => { setReceipt(null); setValues(initial()); setErrors({}); setFailure(''); }}>Escribir otra consulta</button></div>;
  return <section className="query-form-panel" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{vehicle ? 'Consultá por este vehículo' : 'Envianos una consulta'}</h2>
    {vehicle && <p id={`${id}-vehicle`}>{vehicle.name} · Publicación #{vehicle.id}</p>}
    {errors.vehicleId && <p className="field-error" role="alert">{errors.vehicleId}</p>}
    <p className="small muted">Los campos con * son obligatorios.</p>
    <form noValidate onSubmit={submit} aria-busy={busy}>
      {['name', 'email', 'phone', 'subject', 'message'].map((field) => {
        const label = { name: 'Nombre', email: 'Email', phone: 'Teléfono (opcional)', subject: 'Asunto', message: 'Mensaje' }[field];
        const props = { id: `${id}-${field}`, name: field, value: values[field], readOnly: busy,
          required: field !== 'phone', maxLength: { name: 160, email: 254, phone: 30, subject: 160, message: 4000 }[field],
          'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${id}-${field}-error` : undefined,
          onChange: (event) => setValues((current) => ({ ...current, [field]: event.target.value })) };
        return <div className="form-field" key={field}><label htmlFor={props.id}>{label}{field !== 'phone' && ' *'}</label>
          {field === 'message' ? <textarea {...props} rows={5} /> : <input {...props} type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'} autoComplete={{ name: 'name', email: 'email', phone: 'tel', subject: 'off' }[field]} />}
          {errors[field] && <p id={`${id}-${field}-error`} className="field-error" role="alert">{errors[field]}</p>}
        </div>;
      })}
      {failure && <p role="alert" className="field-error">{failure}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar consulta'}</button>
    </form>
  </section>;
}
