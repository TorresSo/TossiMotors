import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import AccountForm from '../components/AccountForm.jsx';
import ResourceState from '../components/ResourceState.jsx';
import useResource from '../hooks/useResource.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { request } from '../api/session.js';
import { accountFields } from '../lib/accounts.js';
function Panel({ title, children }) { return <section className="container section"><div className="account-panel"><h1>{title}</h1>{children}</div></section>; }
export function RegisterPage({ admin = false }) {
  const auth = useAuth(); const [created, setCreated] = useState(null);
  return <Panel title={admin ? 'Alta de administrador' : 'Registrar primer administrador'}><p>{admin ? 'La nueva cuenta podrá acceder al panel.' : 'Disponible únicamente si todavía no existe ningún usuario. Las altas siguientes se hacen desde el panel.'}</p><p>Contraseña: al menos 12 caracteres; máximo 72 bytes UTF-8.</p>
    {created ? <div role="status"><p>Administrador #{created.id} creado.</p>{admin ? <button onClick={() => setCreated(null)}>Crear otra cuenta</button> : <Link to="/ingresar">Iniciar sesión</Link>}</div> : <AccountForm fields={[...accountFields, 'password']} submitLabel="Crear administrador" onSubmit={async body => {
      const { data } = await (admin ? auth.privateRequest('/admin/users', { method: 'POST', body, expectedStatus: 201 }) : request('/auth/register', { access: 'public', method: 'POST', body, expectedStatus: 201 })); setCreated(data);
    }} />}
  </Panel>;
}
export function ForgotPasswordPage() {
  return <Panel title="Recuperar contraseña"><p>Si la cuenta existe, recibirás un token que vence en 20 minutos. Revisá también correo no deseado.</p><AccountForm fields={['email']} submitLabel="Solicitar recuperación" onSubmit={async body => {
    await request('/auth/forgot-password', { access: 'public', method: 'POST', body, expectedStatus: 202 }); return 'Solicitud recibida. Si la cuenta está habilitada, recibirás instrucciones por correo.';
  }} /><p><Link to="/restablecer">Ya tengo un token</Link></p><Link to="/ingresar">Volver a ingresar</Link></Panel>;
}
export function ResetPasswordPage() {
  const auth = useAuth(); const [done, setDone] = useState(false);
  return <Panel title="Restablecer contraseña"><p>Pegá el token del correo y elegí una contraseña de al menos 12 caracteres (máximo 72 bytes UTF-8). El token se usa una sola vez.</p>{done ? <p role="status">Contraseña actualizada. <Link to="/ingresar">Ingresá con la nueva contraseña</Link>.</p> : <AccountForm fields={['token', 'newPassword']} submitLabel="Guardar contraseña nueva" onSubmit={async body => {
    await request('/auth/reset-password', { access: 'public', method: 'POST', body, expectedStatus: 200 }); auth.clear('Contraseña actualizada. Iniciá sesión nuevamente.'); setDone(true);
  }} />}<p><Link to="/recuperar">Solicitar otro token</Link></p></Panel>;
}
export function ProfilePage() {
  const auth = useAuth();
  const load = useCallback(signal => auth.privateRequest('/users/me', { signal }), [auth.privateRequest]);
  const profile = useResource(load); const [saved, setSaved] = useState(null);
  const current = saved || profile.data;
  return <Panel title="Mi perfil"><ResourceState resource={profile} label="tu perfil" />{current && <AccountForm key={JSON.stringify(current)} initial={current} fields={[...accountFields, 'currentPassword']} submitLabel="Guardar perfil" onSubmit={async body => {
    const { data } = await auth.privateRequest('/users/me', { method: 'PATCH', body, expectedStatus: 200 });
    if (data.reauthenticationRequired) auth.clear('Correo actualizado. Iniciá sesión con tu nuevo correo.');
    else setSaved(data);
    return 'Perfil guardado.';
  }} />}{saved && <p role="status">Perfil guardado.</p>}</Panel>;
}
