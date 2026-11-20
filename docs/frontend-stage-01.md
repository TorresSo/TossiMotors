# Entrega 2 · Etapa 01

Implementación del 16/11/2026: React, JavaScript, React Router, Vite, layout compartido y lectura pública E22. No se avanzó a etapas posteriores.

## Arranque local

Terminal PowerShell 1:

```powershell
Set-Location C:\TossiMotors
$env:DB_NAME = 'TossiMotors_tpo_test'
npm run dev
```

Terminal PowerShell 2:

```powershell
Set-Location C:\TossiMotors\frontend
npm run dev
```

Abrir http://127.0.0.1:5173/. API: http://127.0.0.1:3000/api/business. Si faltan dependencias, ejecutar npm ci en la carpeta correspondiente. Requiere Node >=22.12. Ctrl+C detiene cada proceso. Si el puerto está ocupado, usar el proceso existente o detenerlo desde su terminal. No iniciar duplicados.

Cada proyecto conserva manifiesto y lockfile propios. La plantilla frontend/.env.example documenta VITE_API_BASE_URL=/api y API_PROXY_TARGET=http://127.0.0.1:3000; no es necesario copiarla para los valores predeterminados. Para personalizar, usar frontend/.env.local y reiniciar Vite. VITE_* es público: nunca secretos. Otro origen absoluto requiere CORS explícito del backend. El caso probado usa proxy local. Build: npm run build; preview local: npm run preview, puerto 4173. No se configuró hosting de producción.

Se leyó src/config/env.js: dotenv conserva las variables del proceso. El .env actual apunta a TossiMotors; la variable de la terminal selecciona TossiMotors_tpo_test sin editarlo. Se confirmó con DB_NAME() en la conexión compartida. No ejecutar creación/seed sobre bases existentes: los SQL 001/002/003 fijan USE TossiMotors. Ver [manual SQL](database-installation.md).

## Prueba de la profesora

RF-01 → E22 → abrir Inicio → GET /api/business → data.openingHours visible y coincidente con BusinessInfo (S6). RF-02 queda cubierto aquí sólo en el horario; los demás datos de contacto corresponden a etapas posteriores. Ver [contrato](api-contract.md) y [trazabilidad](traceability.md).

1. Abrir DevTools con F12 o Ctrl+Shift+I, seleccionar Network/Red y Fetch/XHR.
2. Recargar con Ctrl+R y filtrar business. Elegir la petición que terminó en 200.
3. Headers muestra GET y /api/business en el puerto 5173: Vite la reenvía a Express en 3000. No se adjunta Authorization.
4. En Response/Respuesta, abrir data y comparar businessName y openingHours con Inicio.
5. StrictMode puede cancelar una primera petición en desarrollo; usar la completada.
6. Activar dispositivos, Responsive, 390×844; recargar y comprobar horario legible y ausencia de desplazamiento horizontal.

«Elegimos separar React, Express y SQL porque cada uno tiene una responsabilidad, y lo puedo mostrar así: React pide el horario por HTTP; Express pasa por sus capas hasta consultar SQL con Sequelize y devuelve JSON. React muestra ese dato. El horario no está escrito en JSX y las credenciales de SQL quedan en el servidor.»

Pregunta: ¿por qué Network muestra el puerto 5173 si Express escucha en 3000?

## Evidencia y pendientes

- Las cinco láminas enlazadas en [segunda presentación](segunda-presentacion.md) fueron localizadas y revisadas. Se aplicaron cabecera carbón, superficie clara, acento azul y error con reintento. Portada automotriz, catálogo y formularios quedan para sus etapas.
- SQL real, sólo SELECT: DB_NAME()=TossiMotors_tpo_test; BusinessInfo id=1, businessName=Tossi Motors, openingHours=Lunes a viernes de 9 a 18 (horario de demostración). Vehicles tenía 21 filas. No se modificaron datos ni se reinstaló la precarga.
- HTTP real por http://127.0.0.1:5173/api/business devuelve el mismo id, nombre y horario: integración proxy → Express → SQL comprobada mediante PowerShell.
- Frontend: build correcto y 5 pruebas aprobadas con fetch sustituido: data/meta, 204, público sin Bearer, privado con Bearer, acceso obligatorio, errores HTTP/red/JSON y cancelación.
- Backend: tests/business-info.test.js y tests/contact-repositories.test.js, 30 pruebas aprobadas con dobles/SQL generado. La primera ejecución falló por EACCES del sandbox; la repetición con acceso local pasó. No se ejecutaron suites SQL de escritura.
- Pendiente visual: el navegador integrado no abrió localhost (ERR_CONNECTION_TIMED_OUT). Computer Use detuvo el intento en Opera porque no pudo determinar su URL con confianza. No se afirma verificación visual, Network, móvil, carga o reintento. Completar los pasos manuales anteriores; móvil aún no probado ni en emulación ni en celular físico.
- Backend y Vite iniciados para la prueba. Sin cambios en código backend, endpoints ni esquema. Sin push ni deploy.
