const nodemailer = require('nodemailer');

function createEmailSender(config) {
  const transport = config ? nodemailer.createTransport({
    host: config.host, port: config.port, secure: config.secure, auth: config.auth,
    requireTLS: !config.secure, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 5000,
    logger: false, debug: false,
  }) : null;
  return {
    async sendPasswordReset({ email, token }) {
      if (!transport) throw new Error('SMTP no configurado');
      const result = await transport.sendMail({
        from: config.from, to: email, subject: 'Tossi Motors: restablecer contraseña',
        text: `Solicitaste restablecer tu contraseña. El siguiente token vence en 20 minutos y puede utilizarse una sola vez:\n\n${token}\n\nAbrí la aplicación Tossi Motors: Ingresar → Recuperar contraseña → Ya tengo un token (pantalla /restablecer). Pegá el token en «Token del correo», escribí tu contraseña nueva y elegí «Guardar contraseña nueva». Después iniciá sesión con la nueva contraseña. Si no lo solicitaste, ignorá este mensaje.`,
        disableFileAccess: true, disableUrlAccess: true,
      });
      if (!result.accepted?.length) throw new Error('Mensaje no aceptado');
    },
  };
}
module.exports = createEmailSender;
