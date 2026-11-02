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

Login, JWT, `current`, roles y autorización llegan en las próximas entregas.

## Tecnologías

- Node.js (18 o superior)
- Express 5
- MongoDB Atlas y Mongoose
- bcrypt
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
| `JWT_SECRET` | Secreto para firmar tokens (se usa en la próxima entrega) | sin valor |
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
│   │   └── db.js                   # conexión a MongoDB
│   ├── routes/
│   │   ├── index.js                # router principal montado en /api
│   │   ├── health.router.js
│   │   ├── events.router.js
│   │   └── sessions.router.js
│   ├── controllers/
│   │   ├── health.controller.js
│   │   ├── events.controller.js
│   │   └── sessions.controller.js
│   ├── services/
│   │   └── sessions.service.js
│   ├── repositories/
│   │   └── users.repository.js
│   ├── dao/
│   │   └── users.dao.js
│   ├── models/
│   │   ├── User.js
│   │   └── Event.js
│   ├── middlewares/
│   └── utils/
│       ├── hash.js                 # helper reutilizable de bcrypt
│       └── httpError.js            # error con status HTTP
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Rutas disponibles

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| GET | `/api/health` | Estado del servidor | `200` |
| GET | `/api/events` | Lista de eventos (vacía por ahora) | `200` |
| POST | `/api/sessions/register` | Registro de usuario | `201`, `400`, `409` |
| POST | `/api/sessions/login` | Inicio de sesión | `501` no implementado |
| GET | `/api/sessions/current` | Usuario actual | `501` no implementado |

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
