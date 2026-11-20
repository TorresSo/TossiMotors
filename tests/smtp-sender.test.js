jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));
const nodemailer = require('nodemailer');
const createEmailSender = require('../src/infrastructure/email/smtp-sender');

test('correo envía el token sólo al destinatario configurado para la solicitud', async () => {
  const sendMail = jest.fn().mockResolvedValue({ accepted: ['ana@example.com'] });
  nodemailer.createTransport.mockReturnValue({ sendMail });
  const sender = createEmailSender({ host: 'smtp.example.com', port: 587, secure: false, from: 'no-reply@example.com' });
  await sender.sendPasswordReset({ email: 'ana@example.com', token: 'token-de-prueba' });
  expect(sendMail.mock.calls[0][0].text).toContain('Ya tengo un token (pantalla /restablecer)');
  expect(sendMail.mock.calls[0][0].text).not.toContain('POST /api');
  expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({ requireTLS: true, logger: false, debug: false }));
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: 'no-reply@example.com', to: 'ana@example.com', text: expect.stringContaining('token-de-prueba'), disableFileAccess: true, disableUrlAccess: true }));
});
test('sin SMTP no se simula envío exitoso', async () => {
  await expect(createEmailSender(null).sendPasswordReset({ email: 'ana@example.com', token: 'prueba' })).rejects.toThrow('SMTP');
});
test('rechazo del destinatario se considera fallo de envío', async () => {
  nodemailer.createTransport.mockReturnValue({ sendMail: jest.fn().mockResolvedValue({ accepted: [] }) });
  const sender = createEmailSender({ host: 'smtp.example.com', port: 465, secure: true, from: 'no-reply@example.com' });
  await expect(sender.sendPasswordReset({ email: 'ana@example.com', token: 'prueba' })).rejects.toThrow('no aceptado');
});
