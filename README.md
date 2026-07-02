# Plataforma MVP para consulta de psicología

## Alcance MVP

Este proyecto implementa una plataforma web con:

- Sitio público moderno y responsive.
- Área de cliente con autenticación y visualización de citas.
- Panel de administración con resumen de actividad, gestión de citas y servicios.
- Base de datos relacional local con SQLite para despliegue inicial.

## Arquitectura recomendada

- Frontend estático: HTML, CSS y JavaScript vanilla.
- Backend: Node.js + Express.
- Base de datos: SQLite para MVP, preparada para migrar a PostgreSQL.
- Seguridad: autenticación basada en sesiones con cookies HttpOnly y hash de contraseñas.

## Modelo de datos principal

- users
- services
- appointments
- settings
- content_blocks
- campaigns
- campaign_recipients
- audit_logs

## Roles

- admin: gestiona citas, servicios, contenido y métricas.
- client: consulta agenda, solicita citas y gestiona perfil.

## Flujos principales

1. Registro e inicio de sesión de clientes.
2. Visualización del contenido público y servicios.
3. Reserva de citas desde el área privada.
4. Gestión administrativa de agendas y seguimiento.

## Instalación

```bash
npm install
npm start
```

La aplicación queda disponible en http://localhost:3000.

## Credenciales demo

- Administrador: admin@clinic.test / admin123
- Cliente: cliente@clinic.test / cliente123

## Próximos pasos

- Integrar correo real.
- Añadir calendario visual y rango de fechas.
- Migrar a PostgreSQL y autenticación JWT.
- Añadir módulos de RGPD, consentimientos y campañas de email completas.

## Mejoras incorporadas en esta iteración

- Nuevo resumen administrativo con métricas básicas de citas y clientes.
- Listado de clientes recientes desde el panel de administración.
- Datos demo de citas para que el administrador vea actividad desde el primer inicio.
