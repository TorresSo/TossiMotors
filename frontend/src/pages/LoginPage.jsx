import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { validateLogin } from '../lib/forms.js';
export default function LoginPage() {
  const auth = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({}); const [failure, setFailure] = useState(''); const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const from = location.state?.from;
  const destination = typeof from === 'string' && /^\/admin(?:\/|\?|$)/.test(from) ? from : '/admin/vehiculos';
  if (auth.authenticated) return <Navigate to={destination} replace />;
  async function submit(event) {
    event.preventDefault(); if (lock.current) return;
    const invalid = validateLogin(values); setErrors(invalid); setFailure('');
    if (Object.keys(invalid).length) return;
    lock.current = true; setBusy(true);
    try {
      await auth.login({ email: values.email.trim().toLowerCase(), password: values.password });
      navigate(destination, { replace: true });
    } catch (error) { setFailure(error.message); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="container section"><div className="login-panel"><p className="eyebrow">ADMINISTRACIÓN</p><h1>Iniciar sesión</h1><p>Ingresá con tu cuenta de administrador.</p>
    {auth.notice && <p role="status" className="session-notice">{auth.notice}</p>}<form noValidate onSubmit={submit} aria-busy={busy}>{[['email', 'Email'], ['password', 'Contraseña']].map(([field, label]) => <div className="form-field" key={field}>
      <label htmlFor={`login-${field}`}>{label}</label><input id={`login-${field}`} name={field} type={field === 'password' ? 'password' : 'email'} value={values[field]} autoComplete={field === 'password' ? 'current-password' : 'username'} required readOnly={busy} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `login-${field}-error` : undefined} onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))} />
      {errors[field] && <p id={`login-${field}-error`} className="field-error" role="alert">{errors[field]}</p>}
    </div>)}{failure && <p role="alert" className="field-error">{failure}</p>}<button disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button></form><nav className="account-links" aria-label="Acceso a la cuenta"><Link to="/recuperar">Recuperar contraseña</Link><Link to="/registro">Registrar primer administrador</Link></nav>
  </div></div>;
}
