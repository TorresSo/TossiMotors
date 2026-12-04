# Tossi Motors — diagrama de navegación

Las rutas corresponden a `frontend/src/main.jsx`. El visitante accede a catálogo y consultas sin sesión. `RequireAdmin` protege todo `/admin`; el backend vuelve a validar JWT y rol en cada ruta privada.

```mermaid
flowchart TD
  I[Inicio /] --> C[Catálogo /vehiculos]
  I --> N[Nosotros /nosotros]
  I --> O[Contacto /contacto]
  C --> D[Ficha /vehiculos/:id]
  D --> C
  D --> Q[Formulario de consulta en ficha]
  O --> G[Consulta general]
  I --> L[Ingresar /ingresar]
  R[Primer ADMIN /registro] -. Instalación inicial desde el manual .-> L
  L --> F[Recuperar /recuperar]
  F --> T[Restablecer /restablecer]
  L --> A[Panel /admin]
  A --> AV[Vehículos /admin/vehiculos]
  AV --> AN[Nuevo /admin/vehiculos/nuevo]
  AV --> AE[Editar /admin/vehiculos/:id]
  A --> AC[Categorías /admin/categorias]
  A --> AQ[Bandeja /admin/consultas]
  AQ --> AD[Detalle /admin/consultas/:id]
  A --> AB[Comercio /admin/comercio]
  A --> AP[Perfil /admin/perfil]
  A --> AU[Alta ADMIN /admin/usuarios/nuevo]
  A --> X[Cerrar sesión]
  X --> L
```

El registro `/registro` se abre desde el manual de instalación y sólo crea la primera cuenta cuando `Users` está vacía; no aparece como enlace en el login habitual. Las altas posteriores se hacen desde `/admin/usuarios/nuevo`. La navegación pública no expone el contenido de la bandeja; abrir una URL privada sin sesión lleva a `/ingresar`.
