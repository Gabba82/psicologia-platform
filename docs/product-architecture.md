# Arquitectura y alcance MVP

## 1. Alcance MVP

- Web pública moderna y responsive.
- Área privada para clientes con login y gestión de citas.
- Panel administrativo con resumen, listado de citas y cambio de estado.
- Base de datos SQLite local con datos de ejemplo.
- API REST simple para contenido, servicios, citas, login y administración.

## 2. Arquitectura recomendada

- Frontend: HTML, CSS y JavaScript vanilla.
- Backend: Node.js + Express.
- Base de datos: SQLite para MVP, migrable a PostgreSQL.
- Autenticación: sesiones con cookies HttpOnly.
- Seguridad: bcrypt para contraseñas y control de roles admin/client.

## 3. Modelo de datos

- users
- services
- appointments
- settings
- content_blocks
- audit_logs

## 4. Roles y permisos

- admin: acceso al panel administrativo y gestión completa.
- client: acceso al área privada y reserva de citas.

## 5. Flujos principales

- Registro e inicio de sesión.
- Reserva de cita.
- Visualización de calendario y citas del cliente.
- Cambio de estado de citas desde administración.

## 6. Fases de desarrollo

1. MVP base: web pública, login, citas, panel admin.
2. Gestión avanzada: calendario visual, servicios configurables, consentimientos.
3. Mailing y KPIs: segmentación, campañas y dashboards.
4. Escalado: PostgreSQL, despliegue VPS y automatización.
