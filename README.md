# Sistema de Gestión de Consultas Académicas — Backend (Hono + TypeScript)

Reescritura del backend original en **Kotlin + Spring Boot** usando **TypeScript**, **Hono**, **PostgreSQL** y **Drizzle ORM**. Mantiene las mismas URLs, métodos HTTP, códigos de estado, reglas de negocio y estructura JSON de respuesta del proyecto original.

- Runtime Node.js con `@hono/node-server` para desarrollo local (`src/node.ts`) y export default de la app Hono (`src/index.ts`) para despliegues serverless (por ejemplo Vercel).
- Acceso a datos con el driver genérico `pg` (`Pool`) y `drizzle-orm/node-postgres`. Funciona con cualquier PostgreSQL (Neon, Supabase o local).
- Sin dependencias de APIs exclusivas de un proveedor en la capa HTTP; el `AppEnv` de Hono es el contrato.

---

## 1. Requisitos

- Node.js 20 o superior (probado con Node 24).
- Una base de datos PostgreSQL (por ejemplo [Neon](https://neon.tech), Supabase o un PostgreSQL autoalojado). El driver usado es el genérico `pg`, por lo que la cadena de conexión puede apuntar a cualquier PostgreSQL.

---

## 2. Instalación

```bash
cd sistemaconsultas-hono
npm install
```

---

## 3. Variables de entorno

Copia el archivo de ejemplo y completa los valores:

```bash
cp .env.example .env
```

| Variable | Descripción |
|---|---|
| `PORT` | Puerto HTTP del servidor (por defecto `8080`). Solo para desarrollo local. |
| `DATABASE_URL` | Cadena de conexión de PostgreSQL (`postgresql://usuario:password@host:5432/dbname?sslmode=require`). |
| `PG_POOL_MAX` | Conexiones máximas del pool de PostgreSQL por instancia (por defecto `5`). |
| `JWT_SECRET` | Secreto para firmar los JWT. Usa una cadena larga y aleatoria. |
| `JWT_EXPIRATION_MINUTES` | Vigencia del token en minutos (por defecto `30`). |
| `CORS_ORIGIN` | Origen permitido (`*` replica el comportamiento original). |

---

## 4. Crear las tablas en PostgreSQL

1. Crea un proyecto/base de datos en PostgreSQL (por ejemplo Neon) y copia su **Connection String** en `DATABASE_URL`.
2. Genera el SQL de migración a partir del esquema Drizzle:

   ```bash
   npm run db:generate
   ```

   Esto crea los archivos en `drizzle/`.

3. Aplica la migración a la base de datos:

   ```bash
   npm run db:migrate
   ```

   Alternativa rápida para desarrollo (sincroniza el esquema sin generar migraciones):

   ```bash
   npm run db:push
   ```

4. (Opcional) Explora la base de datos con Drizzle Studio:

   ```bash
   npm run db:studio
   ```

5. (Opcional) Crea el usuario administrador inicial:

   ```bash
   npm run db:seed
   ```

   El seed crea el administrador (`admin@test.com` / `Admin1234`) si no existe. Cambiar las credenciales antes de cualquier despliegue real.

---

## 5. Levantar el servidor

Desarrollo con recarga en caliente:

```bash
npm run dev
```

Producción / ejecución simple:

```bash
npm start
```

La app se expone desde `src/node.ts` (con `@hono/node-server`) para desarrollo local. Para despliegues serverless (por ejemplo Vercel) se exporta la misma app desde `src/index.ts` (`export { default } from './app'`).

Verificación de tipos:

```bash
npm run typecheck
```

La API queda disponible en `http://localhost:8080`.

---

## 6. Estructura del proyecto

```text
sistemaconsultas-hono/
├── drizzle/                 # Migraciones SQL generadas por Drizzle Kit
├── src/
│   ├── app.ts               # App Hono (exportable para serverless y Workers)
│   ├── index.ts             # Entrypoint para despliegues serverless (export default app)
│   ├── node.ts              # Arranque con @hono/node-server (desarrollo local)
│   ├── config/              # env, CORS, JWT, BCrypt
│   ├── controllers/         # Rutas y endpoints
│   ├── db/                  # Conexion PostgreSQL (pg Pool) y esquema Drizzle
│   ├── dto/                 # Esquemas Zod (validacion)
│   ├── mappers/             # Entidad -> respuesta JSON
│   ├── middleware/          # auth, roles, manejo global de errores, validacion
│   ├── repositories/        # Acceso a datos con Drizzle
│   ├── services/            # Reglas de negocio
│   ├── types/               # Enums y tipos de contexto
│   └── utils/               # Fechas, generador de numero de consulta, errores
├── drizzle.config.ts
├── .env.example
└── package.json
```

---

## 7. Endpoints

### Autenticación (`/auth`)

| Método | Ruta | Código | Descripción |
|---|---|---|---|
| POST | `/auth/register` | 201 | Registra un usuario **público** con rol `ESTUDIANTE`. No acepta rol arbitrario. |
| POST | `/auth/login` | 200 | Autentica y devuelve JWT. |
| POST | `/auth/forgot-password` | 200 | Genera token de recuperación. |
| POST | `/auth/reset-password` | 200 | Restablece la contraseña. |

### Usuarios (`/usuarios`)

| Método | Ruta | Código | Descripción |
|---|---|---|---|
| POST | `/usuarios` | 201 | Crea un usuario con el rol indicado (solo `ADMINISTRADOR`). |
| GET | `/usuarios` | 200 | Lista usuarios activos con su programa. El `ADMINISTRADOR` recibe todos; el resto de usuarios autenticados recibe solo los docentes (para la disponibilidad). |
| GET | `/usuarios/{id}` | 200 | Obtiene un usuario. El `ADMINISTRADOR` accede a cualquier usuario; un usuario autenticado accede al propio. |
| PUT | `/usuarios/{id}` | 200 | Actualiza usuario (solo `ADMINISTRADOR`). |
| DELETE | `/usuarios/{id}` | 204 | Desactiva usuario (solo `ADMINISTRADOR`). |

### Recursos

| Modulo | Endpoints |
|---|---|
| Programas | `GET /programas` (publico), `GET /programas/{id}`, `POST /programas`, `PUT /programas/{id}`, `DELETE /programas/{id}` |
| Modulos | `GET /modulos`, `GET /modulos/{id}`, `POST /modulos`, `PUT /modulos/{id}`, `DELETE /modulos/{id}` |
| Sedes | `GET /sedes`, `GET /sedes/{id}`, `POST /sedes`, `PUT /sedes/{id}`, `DELETE /sedes/{id}` |
| Bloques | `GET /bloques`, `GET /bloques/{id}`, `POST /bloques`, `PUT /bloques/{id}`, `DELETE /bloques/{id}` |
| Recursos fisicos | `GET /recursos-fisicos`, `GET /recursos-fisicos/{id}`, `POST /recursos-fisicos`, `PUT /recursos-fisicos/{id}`, `DELETE /recursos-fisicos/{id}` |
| Solicitudes | `GET /solicitudes-consultas`, `GET /solicitudes-consultas/{id}`, `POST /solicitudes-consultas`, `PUT /solicitudes-consultas/{id}`, `PATCH /solicitudes-consultas/{id}/recurso-fisico`, `PATCH /solicitudes-consultas/{id}/estado`, `PATCH /solicitudes-consultas/{id}/docente` |
| Solicitudes (extra) | `GET /solicitudes-consultas/mis-solicitudes`, `GET /solicitudes-consultas/{id}/eventos` |
| Comentarios | `POST /comentarios`, `GET /comentarios/{id}`, `GET /comentarios/solicitud/{solicitudId}`, `PUT /comentarios/{id}` |
| Notificaciones | `GET /notificaciones`, `GET /notificaciones/no-leidas/count`, `PATCH /notificaciones/{id}/leer` |

> Autenticacion: todos los endpoints protegidos exigen JWT (`Authorization: Bearer <JWT>`), salvo los indicados como publicos.

> Roles y permisos:
>
> - **Publico:** `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /programas`.
> - **ESTUDIANTE:** `POST /solicitudes-consultas`, `GET /solicitudes-consultas/mis-solicitudes`, `GET /solicitudes-consultas`, `GET /usuarios`, `GET /usuarios/{id}` (propio).
> - **DOCENTE:** `GET /solicitudes-consultas`, `GET /solicitudes-consultas/{id}`, `GET /solicitudes-consultas/{id}/eventos`, `GET /notificaciones`, `GET /notificaciones/no-leidas/count`, `PATCH /notificaciones/{id}/leer`.
> - **ADMINISTRADOR:** todo lo anterior y los cambios de catalogos, usuarios y asignaciones (`POST /usuarios`, `PUT /usuarios/{id}`, `DELETE /usuarios/{id}`, `POST /programas`, `PUT /programas/{id}`, `DELETE /programas/{id}`, `PATCH /solicitudes-consultas/{id}/recurso-fisico`, `PATCH /solicitudes-consultas/{id}/docente`).
>
> `GET /solicitudes-consultas/{id}` y `GET /solicitudes-consultas/{id}/eventos` solo estan disponibles para el estudiante o el docente participante de la solicitud, o para un administrador.
>
> `mis-solicitudes` y `{id}/eventos` ya existian en la capa de servicios del backend original pero no estaban expuestos; aqui se exponen y requieren JWT.

---

## 8. Autenticación

- Envía el token en cada peticion protegida:

  ```http
  Authorization: Bearer <JWT>
  ```

- El login responde con:

  ```json
  {
    "token": "eyJ...",
    "id_usuario": 1,
    "correo": "usuario@correo.com",
    "nombre": "Nombre Apellido",
    "rol": "ESTUDIANTE",
    "tipo": "Bearer"
  }
  ```

- Contraseñas almacenadas con **BCrypt**.
- Tokens de recuperacion de un solo uso con vigencia de **30 minutos`.

---

## 9. Manejo de errores

Todas las respuestas de error conservan el formato original:

```json
{
  "timestamp": "2026-07-29T14:00:00",
  "status": 400,
  "error": "Bad Request",
  "message": "Error de validacion.",
  "errors": {
    "correo": "El correo es obligatorio"
  }
}
```

Se implementa con un middleware global `app.onError` que traduce las excepciones de dominio y los errores de validacion de Zod.

---

## 10. Reglas de negocio conservadas

- Eliminacion logica (`activo`) en usuarios, programas, modulos, sedes, bloques y recursos fisicos.
- Unicidad de correo/identificacion de usuario, numero de consulta y token de recuperacion.
- `numeroConsulta` con formato `SC-AAAA-NNNNNN`.
- El estudiante se obtiene del JWT; el docente debe tener rol `DOCENTE`.
- Transiciones de estado validas:
  - `PENDIENTE → EN_PROCESO | RECHAZADA | CANCELADA`
  - `EN_PROCESO → RESUELTA | CANCELADA`
- Motivo obligatorio al rechazar/cancelar y al reprogramar fecha/hora.
- Comentarios solo entre participantes y solo cuando la solicitud esta `EN_PROCESO`.
- Cada accion relevante registra un `EventoSolicitud` y genera notificaciones.
- Correos: el envio se registra en consola (igual que el `EmailServiceImpl` original).

---

## 11. Notas sobre PostgreSQL / Drizzle

- El driver `pg` permite transacciones con pool y funciona con cualquier proveedor PostgreSQL. Las operaciones secuenciales se mantienen igual que con el driver anterior.
- Los timestamps se almacenan como `timestamp` sin zona horaria y se serializan en formato ISO (`YYYY-MM-DDTHH:mm:ss`) para mantener el contrato original. Se usa la hora local del servidor (`America/Bogota`), igual que `LocalDateTime.now()` en el backend original.
- Las migraciones generadas se versionan en `drizzle/`.

---

## 12. Diferencias intencionales con el backend original

- **Autenticacion de solicitudes:** `POST /solicitudes-consultas` (y las subrutas `PUT`/`PATCH`) exigen JWT. En el original la coleccion estaba en `permitAll` y una llamada anonima terminaba en error interno; aqui responde `401` con el formato de error del proyecto.
- **Registro publico:** el `POST /auth/register` solo crea usuarios con rol `ESTUDIANTE`. El rol `DOCENTE` o `ADMINISTRADOR` se asigna unicamente via `POST /usuarios` (requiere rol `ADMINISTRADOR`).
- **RBAC:** los cambios sobre catalogos (`/programas`, `/modulos`, `/sedes`, `/bloques`, `/recursos-fisicos`), usuarios (`/usuarios`) y asignaciones de recursos (`PATCH /solicitudes-consultas/{id}/recurso-fisico`) y reasignacion de docente (`PATCH /solicitudes-consultas/{id}/docente`) estan restringidos a `ADMINISTRADOR`.
- **Listados y detalle de solicitudes:** `GET /solicitudes-consultas` exige autenticacion y solo devuelve solicitudes del usuario (o todas, para administrador/docente); los demas usuarios reciben `403`. El detalle y los eventos de una solicitud solo se pueden consultar por el participante o un administrador.
- **Validacion uniforme:** se aplican los esquemas Zod a todos los endpoints, incluidos `forgot-password`, `reset-password` y las solicitudes, donde el original no tenia `@Valid`. Los mensajes se tomaron de las anotaciones originales; donde el original no validaba, se anadio una validacion coherente.
- **Respuestas 401:** token ausente o invalido responde `401` JSON uniforme en lugar del entry point por defecto de Spring Security.
- **Endpoints extra:** `GET /` (texto de salud), `GET /solicitudes-consultas/mis-solicitudes` y `GET /solicitudes-consultas/{id}/eventos`.
- **CORS:** se refleja el `Origin` y, en preflight, el metodo y las cabeceras solicitadas, manteniendo `allowCredentials`. No se envian `Access-Control-Max-Age` ni `Access-Control-Expose-Headers`, igual que la configuracion original.
- **Timestamps de error:** se emiten con precision de segundos (`YYYY-MM-DDTHH:mm:ss`).

---

## 13. Despliegue en Vercel (plan Hobby, gratuito)

El backend se puede desplegar en **Vercel** con el plan **Hobby** (gratuito) sin cambios en las rutas:

- La entrypoint `src/index.ts` exporta la app por defecto, que es lo que Vercel detecta automaticamente para proyectos Hono.
- Las variables de entorno se configuran en el dashboard de Vercel (o via `vercel.json`):

  - `DATABASE_URL`
  - `JWT_SECRET`
  - `JWT_EXPIRATION_MINUTES`
  - `CORS_ORIGIN`
  - `PG_POOL_MAX`

- Las migraciones y el seed se ejecutan desde la maquina local (`npm run db:migrate`, `npm run db:seed`), nunca dentro de la funcion.

Notas del plan Hobby: las funciones usan **Fluid compute** con hasta **300 s** de duracion y **1 vCPU**, por lo que el hashing con BCrypt (aprox. 90 ms) y las consultas a PostgreSQL son viables dentro de los limites. Las funciones duermen cuando no hay trafico y hay cold starts moderados.

---

## 14. Git

El repositorio se inicializo con rama `main` y remoto:

```bash
git remote add origin https://github.com/davicq17/SistemaConsultas-Backend.git
```

Para publicar:

```bash
git add .
git commit -m "feat: migrar backend a Hono + TypeScript + Drizzle"
git push -u origin main
```
