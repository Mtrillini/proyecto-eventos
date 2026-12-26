# proyecto-eventos

API REST para una plataforma de **cursos y workshops**: los organizadores publican cursos y los usuarios se inscriben. Proyecto de Backend II (Coderhouse).

## Temática

Cursos y workshops. Los roles previstos son:

- **admin**: gestiona usuarios, eventos e inscripciones.
- **organizer**: instructor u organización que crea y administra cursos.
- **user**: estudiante que consulta cursos y se inscribe (la entidad de inscripción será `Enrollment`).

## Estado actual

- Pre-entrega 1: base arquitectónica por capas.
- Pre-entrega 2: registro seguro de usuarios (`POST /api/sessions/register`) con validación, email normalizado, contraseña hasheada con bcrypt y persistencia en MongoDB.
- Pre-entrega 3/4: login con JWT en cookie `currentUser` (HttpOnly), `current` y `logout`. Toda la autenticación pasa por estrategias de **Passport.js** centralizadas en `src/config/passport.config.js`.
- Pre-entrega 5: autorización por roles con middlewares reutilizables, CRUD de eventos protegido, validación de propiedad de eventos y rutas administrativas de usuarios.
- Pre-entrega 6: entidad `Event` completa (categoría, precio y cuatro estados), consulta por id, cambio de estado con reglas de negocio y listado con filtros, paginación y ordenamiento.

## Tecnologías

- Node.js (18 o superior)
- Express 5
- MongoDB Atlas y Mongoose
- bcrypt
- Passport.js (`passport-local`, `passport-jwt`)
- jsonwebtoken y cookie-parser
- dotenv
- Módulos ESM (`import` / `export`)

## Instalación

```bash
git clone https://github.com/Mtrillini/proyecto-eventos.git
cd proyecto-eventos
npm install
```

## Variables de entorno

Copiá el archivo de ejemplo y completalo con tus valores:

```bash
cp .env.example .env
```

En PowerShell: `Copy-Item .env.example .env`

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `NODE_ENV` | Entorno de ejecución | `development` |
| `MONGO_URL` | URL de conexión a MongoDB Atlas (**obligatoria**: el servidor no arranca sin ella) | sin valor |
| `JWT_SECRET` | Secreto para firmar y verificar los JWT (**obligatoria**: el servidor no arranca sin ella). Usá un valor largo y aleatorio | sin valor |
| `JWT_EXPIRES_IN` | Duración del token (formato de `jsonwebtoken`, ej. `1h`) | `1h` |
| `BCRYPT_SALT_ROUNDS` | Costo del hash de bcrypt | `10` |

El archivo `.env` no se versiona.

## Cómo ejecutar

```bash
npm run dev
```

Reinicia el servidor al guardar cambios. Para ejecución normal: `npm start`. Al arrancar tiene que mostrar `Conectado a MongoDB` y `Servidor activo en el puerto 3000`.

## Arquitectura por capas

```
Request → Router → Controller → Service → Repository → DAO → Model → MongoDB
```

| Capa | Responsabilidad |
|---|---|
| Router | Asocia la URL con un controlador |
| Controller | Maneja HTTP: lee `req`, devuelve el status y el JSON |
| Service | Reglas de negocio: validaciones, normalización, duplicados, hash |
| Repository | Punto de acceso a los datos para el service |
| DAO | Consultas directas a Mongoose |
| Model | Esquema de los datos |

## Estructura de carpetas

```
proyecto-eventos/
├── src/
│   ├── app.js                      # configura Express (no levanta el servidor)
│   ├── server.js                   # conecta a MongoDB y levanta el servidor
│   ├── config/
│   │   ├── config.js               # carga dotenv y expone las variables
│   │   ├── db.js                   # conexión a MongoDB
│   │   ├── passport.config.js      # estrategias 'register', 'login' y 'current'
│   │   └── roles.js                # constantes de roles (user, organizer, admin)
│   ├── routes/
│   │   ├── index.js                # router principal montado en /api
│   │   ├── health.router.js
│   │   ├── events.router.js
│   │   ├── sessions.router.js
│   │   └── users.router.js         # rutas administrativas (solo admin)
│   ├── controllers/
│   │   ├── health.controller.js
│   │   ├── events.controller.js
│   │   ├── sessions.controller.js
│   │   └── users.controller.js
│   ├── services/
│   │   ├── events.service.js       # reglas de negocio de eventos, filtros y propiedad
│   │   ├── sessions.service.js
│   │   └── users.service.js
│   ├── repositories/
│   │   ├── events.repository.js
│   │   └── users.repository.js
│   ├── dao/
│   │   ├── events.dao.js
│   │   └── users.dao.js
│   ├── models/
│   │   ├── User.js
│   │   └── Event.js
│   ├── middlewares/
│   │   ├── authenticate.js         # envuelve passport.authenticate con respuestas JSON
│   │   ├── auth.middleware.js      # requireAuth: valida el JWT de la cookie → 401
│   │   └── authorize.middleware.js # authorize(...roles): compara el rol → 403
│   └── utils/
│       ├── hash.js                 # helper reutilizable de bcrypt
│       └── httpError.js            # error con status HTTP
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Rutas disponibles

| Método | Ruta | Acceso | Descripción | Respuestas |
|---|---|---|---|---|
| GET | `/api/health` | Público | Estado del servidor | `200` |
| POST | `/api/sessions/register` | Público | Registro de usuario (siempre con rol `user`) | `201`, `400`, `409` |
| POST | `/api/sessions/login` | Público | Inicio de sesión, setea cookie `currentUser` | `200`, `401` |
| POST | `/api/sessions/logout` | Público | Elimina la cookie `currentUser` | `200` |
| GET | `/api/sessions/current` | Autenticado | Usuario actual | `200`, `401` |
| GET | `/api/events` | Público | Listado con filtros, paginación y orden (por defecto, solo publicados) | `200`, `400` |
| GET | `/api/events/:id` | Público | Detalle de un evento | `200`, `404` |
| POST | `/api/events` | organizer, admin | Crea un evento; el organizador es el usuario logueado | `201`, `400`, `401`, `403` |
| PUT | `/api/events/:id` | organizer (propios), admin (todos) | Modifica los datos de un evento | `200`, `400`, `401`, `403`, `404`, `409` |
| PATCH | `/api/events/:id/status` | organizer (propios), admin (todos) | Cambia el estado (publicar, cancelar, finalizar) | `200`, `400`, `401`, `403`, `404`, `409` |
| GET | `/api/users` | admin | Lista todos los usuarios (sin password) | `200`, `401`, `403` |
| PATCH | `/api/users/:id/role` | admin | Cambia el rol de un usuario | `200`, `400`, `401`, `403`, `404` |

## Autenticación con Passport.js

Toda la lógica de autenticación vive en estrategias de Passport definidas en `src/config/passport.config.js`. `app.js` solo ejecuta `initializePassport()` y `passport.initialize()`, y las rutas delegan con `passport.authenticate(...)` (a través de `src/middlewares/authenticate.js`, con `session: false`).

| Estrategia | Tipo | Qué hace |
|---|---|---|
| `register` | `passport-local` | Valida campos, normaliza el email, controla unicidad, hashea con bcrypt y asigna rol `user` (reutiliza `sessions.service`) |
| `login` | `passport-local` | Valida email y contraseña contra la base. **No genera el JWT**: eso lo hace el controller |
| `current` | `passport-jwt` | Lee el JWT desde la cookie `currentUser`, lo verifica con `JWT_SECRET` y deja `{ id, email, role }` en `req.user` |

Tras un login exitoso, el **controller** firma el JWT (`{ id, email, role }`, sin password) y setea la cookie `currentUser` con `httpOnly: true`, `sameSite: 'strict'` y `secure` en producción.

### Preparado para providers externos

`passport.config.js` registra las estrategias desde un objeto `strategies`. Para sumar Google, GitHub u otro provider alcanza con instalar su estrategia (por ejemplo `passport-google-oauth20` o `passport-github2`), agregar una entrada en ese objeto y una ruta que use `authenticate('<nombre>')`. **No hace falta tocar `app.js`.**

### Contrato de login, current y logout

`POST /api/sessions/login` con `{ "email": "ana@mail.com", "password": "Secreta123" }`:

```json
{ "status": "success", "message": "Login correcto" }
```

Credenciales inválidas (email inexistente, contraseña incorrecta o faltante) → `401`:

```json
{ "status": "error", "message": "Credenciales inválidas" }
```

`GET /api/sessions/current` con la cookie → `200`:

```json
{ "status": "success", "payload": { "id": "665f2a...", "email": "ana@mail.com", "role": "user" } }
```

Sin cookie, con token vencido o manipulado → `401` `{ "status": "error", "message": "No autenticado" }`.

`POST /api/sessions/logout` → `200` `{ "status": "success", "message": "Logout correcto" }` y borra la cookie.

### Casos probados

1. Registro → login → `/current` (`200`) → logout → `/current` (`401`).
2. Registro con email duplicado (`409`).
3. Login con credenciales inválidas (`401`, mensaje genérico).
4. `/current` sin cookie o con token manipulado (`401`).

## Roles y autorización

### Roles

| Rol | Representa | Cómo se obtiene |
|---|---|---|
| `user` | Estudiante que consulta cursos (y en próximas entregas se inscribe) | Por defecto al registrarse |
| `organizer` | Instructor u organización que publica cursos | Lo asigna un admin con `PATCH /api/users/:id/role` |
| `admin` | Gestión general del sistema | Ver *Crear el primer admin* |

El registro público **no permite** elegir rol: `role` se ignora en el body y todos los usuarios nuevos quedan como `user`. Los roles están definidos una sola vez en `src/config/roles.js` y se usan tanto en el modelo como en las rutas.

### Matriz de permisos

| Acción | user | organizer | admin |
|---|:---:|:---:|:---:|
| Consultar eventos (también sin login) | ✅ | ✅ | ✅ |
| Crear eventos | ❌ | ✅ | ✅ |
| Modificar/cancelar eventos propios | ❌ | ✅ | ✅ |
| Modificar/cancelar cualquier evento | ❌ | ❌ | ✅ |
| Ver todos los usuarios | ❌ | ❌ | ✅ |
| Cambiar el rol de un usuario | ❌ | ❌ | ✅ |

### Middlewares

Cada ruta privada encadena dos middlewares, en este orden:

```js
router.post('/', requireAuth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), createEvent);
```

| Middleware | Archivo | Pregunta que responde | Si falla |
|---|---|---|---|
| `requireAuth` | `src/middlewares/auth.middleware.js` | ¿Quién sos? Lee el JWT de la cookie `currentUser` (estrategia `current` de Passport), lo valida y llena `req.user` | `401` |
| `authorize(...roles)` | `src/middlewares/authorize.middleware.js` | ¿Tu rol puede hacer esto? Compara `req.user.role` con los roles recibidos | `403` |

`requireAuth` busca al usuario en la base en cada request, así que si un admin le cambia el rol a alguien, el cambio aplica en la siguiente request sin volver a loguearse.

### Propiedad de los eventos

`authorize` deja pasar a `organizer` y `admin` para modificar eventos, pero el middleware no sabe de quién es cada evento: para eso hay que buscarlo en la base. Ese chequeo está en `events.service.js`:

- `admin` puede modificar o cancelar cualquier evento.
- `organizer` solo puede modificar o cancelar eventos donde `organizer` es su propio id; si no, responde `403` con `Solo podés modificar tus propios eventos`.
- El campo `organizer` se toma siempre del usuario logueado, nunca del body.

### 401 vs 403

| Status | Significa | Cuándo | Respuesta |
|---|---|---|---|
| `401 Unauthorized` | **No autenticado**: el servidor no sabe quién sos | Sin cookie, token vencido o manipulado | `{ "status": "error", "message": "No autenticado" }` |
| `403 Forbidden` | **Sin permiso**: sabe quién sos, pero tu rol (o no ser dueño) no te habilita | `user` creando un evento, `organizer` en una ruta de admin o editando un evento ajeno | `{ "status": "error", "message": "No tenés permisos para realizar esta acción" }` |

Con un 401 tiene sentido volver a loguearse; con un 403 no, porque el problema son los permisos. Los errores esperados (400, 401, 403, 404, 409) nunca se devuelven como `500`: el manejador de errores de `app.js` respeta el status de los errores que lanzan los services y solo responde `500` ante errores inesperados.

### Crear el primer admin

Como el registro no permite elegir rol, el primer admin se crea a mano:

1. Registrá un usuario con `POST /api/sessions/register`.
2. En MongoDB Atlas (*Browse Collections* → `users`), editá ese documento y cambiá `role` a `admin`.
3. Logueate con ese usuario. Desde ahí, el admin puede asignar otros roles con la API:

```
PATCH /api/users/<id>/role
{ "role": "organizer" }
```

### Casos de prueba de roles

| # | Caso | Esperado |
|---|---|---|
| 1 | `POST /api/events` con rol `user` | `403` |
| 2 | `POST /api/events` con rol `organizer` | `201` |
| 3 | `GET /api/users` con rol `organizer` | `403` |
| 4 | `GET /api/users` con rol `admin` | `200` |
| 5 | Cualquier ruta privada sin cookie (`/api/sessions/current`, `POST /api/events`, `GET /api/users`) | `401` |
| 6 | `organizer` haciendo `PUT /api/events/:id` sobre un evento de otro organizer | `403` |
| 7 | `admin` haciendo `PUT /api/events/:id` sobre el evento de cualquier organizer | `200` |

## Eventos

### Modelo `Event`

| Campo | Tipo | Reglas |
|---|---|---|
| `title`, `description`, `location` | string | Obligatorios |
| `category` | string | Obligatorio. Se guarda en minúsculas |
| `date` | fecha ISO | Obligatoria y futura |
| `capacity` | número entero | Obligatorio, mayor a 0 |
| `price` | número | Mayor o igual a 0. Si no se envía, `0` (gratuito) |
| `status` | string | `draft` (por defecto), `published`, `cancelled` o `finished` |
| `organizer` | ObjectId → `User` | Referencia al usuario logueado que lo creó. Si viene en el body, se ignora |

### Crear: `POST /api/events`

```json
{
  "title": "Workshop de Node.js",
  "description": "Intro a Express",
  "category": "workshop",
  "date": "2027-03-15T18:00:00.000Z",
  "location": "Online",
  "capacity": 30,
  "price": 15000,
  "status": "published"
}
```

Response `201`:

```json
{
  "status": "success",
  "payload": {
    "id": "6690...",
    "title": "Workshop de Node.js",
    "description": "Intro a Express",
    "category": "workshop",
    "date": "2027-03-15T18:00:00.000Z",
    "location": "Online",
    "capacity": 30,
    "price": 15000,
    "status": "published",
    "organizer": "665f2a..."
  }
}
```

En `PUT /api/events/:id` se pueden enviar solo los campos a cambiar.

### Listar: `GET /api/events`

Todos los parámetros son opcionales y se pueden combinar.

| Parámetro | Qué hace | Ejemplo |
|---|---|---|
| `status` | Filtra por estado. Sin este parámetro devuelve solo `published` | `status=cancelled` |
| `category` | Categoría exacta, sin distinguir mayúsculas | `category=workshop` |
| `location` | Ubicación que contenga el texto, sin distinguir mayúsculas | `location=buenos` |
| `dateFrom` | Eventos desde esa fecha | `dateFrom=2027-03-01` |
| `dateTo` | Eventos hasta esa fecha, con el día incluido (UTC) | `dateTo=2027-03-31` |
| `page` | Página, desde 1. Por defecto `1` | `page=2` |
| `limit` | Eventos por página. Por defecto `10`, máximo `100` | `limit=5` |
| `sort` | `date` (por defecto), `price`, `title`, `capacity` o `createdAt`. Con `-` adelante, descendente | `sort=-price` |

`GET /api/events?status=published&category=workshop&page=2&limit=5`:

```json
{ "status": "success", "data": [], "page": 2, "limit": 5, "total": 3, "totalPages": 1 }
```

`total` cuenta todos los eventos que cumplen el filtro, no solo los de la página. Un parámetro inválido responde `400`.

### Estados: `PATCH /api/events/:id/status`

Body: `{ "status": "cancelled" }`

| Desde | Puede pasar a |
|---|---|
| `draft` | `published`, `cancelled` |
| `published` | `cancelled`, `finished` |
| `cancelled` | Ninguno (estado final) |
| `finished` | Ninguno (estado final) |

### Reglas de negocio

Se validan en `src/services/events.service.js`:

- La fecha no puede ser pasada, ni al crear ni al modificar (`400`).
- `capacity` debe ser mayor a 0 y `price` no puede ser negativo (`400`).
- Un evento nuevo solo puede crearse como `draft` o `published` (`400`).
- El estado no se cambia con `PUT`, solo con `PATCH /:id/status` (`400`).
- Un evento cancelado o finalizado no se puede modificar ni volver a publicar, tampoco siendo admin (`409`).
- No se puede publicar un borrador cuya fecha ya pasó (`409`).
- Los eventos nunca se eliminan de la base: cancelar es pasar el estado a `cancelled`.

### Casos de prueba de eventos

| # | Caso | Esperado |
|---|---|---|
| 1 | Crear evento con rol `user` | `403` |
| 2 | Crear evento con fecha pasada | `400` |
| 3 | Crear evento con `capacity: 0` | `400` |
| 4 | `organizer` modifica un evento propio | `200` |
| 5 | `organizer` modifica un evento ajeno | `403` |
| 6 | `admin` modifica un evento de otro organizador | `200` |
| 7 | Cambiar el estado de un evento cancelado | `409` |
| 8 | `GET /api/events?status=published&category=workshop&page=2&limit=5` | `200` con `data`, `page`, `limit`, `total` y `totalPages` |
| 9 | Consultar un evento inexistente | `404` |

## Registro de usuarios: `POST /api/sessions/register`

### Campos que espera

| Campo | Tipo | Reglas |
|---|---|---|
| `first_name` | string | Obligatorio |
| `last_name` | string | Obligatorio |
| `email` | string | Obligatorio, formato válido. Se normaliza (`trim` + minúsculas) y es único |
| `password` | string | Obligatorio, mínimo 8 caracteres. Se guarda hasheada con bcrypt |

El campo `role` **no se acepta** desde el body: todo usuario registrado queda con rol `user`. Si se envía, se ignora.

### Ejemplo

Request:

```json
{ "first_name": "Ana", "last_name": "Pérez", "email": "Ana@Mail.com ", "password": "Secreta123" }
```

Response `201`:

```json
{
  "status": "success",
  "payload": { "id": "665f2a...", "first_name": "Ana", "last_name": "Pérez", "email": "ana@mail.com", "role": "user" }
}
```

La respuesta nunca incluye la contraseña, ni en texto plano ni hasheada.

### Errores

| Status | Cuándo | Ejemplo de `message` |
|---|---|---|
| `400` | Faltan campos | `Faltan campos obligatorios` |
| `400` | Email con formato inválido | `El formato del email no es válido` |
| `400` | Contraseña de menos de 8 caracteres | `La contraseña debe tener al menos 8 caracteres` |
| `409` | El email ya está registrado | `El email ya está registrado` |
| `500` | Error inesperado | `Error interno del servidor` |

### Cómo probarlo

Con el servidor corriendo (`npm run dev`), en Postman o Insomnia:

1. Método `POST`, URL `http://localhost:3000/api/sessions/register`.
2. En *Body* elegí `raw` y `JSON`, y pegá el request de ejemplo.
3. Enviá y verificá el `201` sin el campo `password`.

Casos para probar:

1. Registro exitoso (`201`).
2. Campos faltantes (`400`).
3. Email con formato inválido, por ejemplo `sin-arroba` (`400`).
4. Mismo email otra vez, incluso con otras mayúsculas (`409`).
5. En MongoDB Atlas (*Browse Collections*), el campo `password` del usuario guardado empieza con `$2b$` y no es la contraseña original.
6. Enviar `"role": "admin"` en el body: el usuario se guarda igual con rol `user`.
