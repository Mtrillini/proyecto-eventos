import express from 'express'
import cookieParser from 'cookie-parser'
import passport from 'passport'
import { initializePassport } from './config/passport.config.js'
import apiRouter from './routes/index.js'

const app = express()

app.use( express.json() )
app.use( cookieParser() )

initializePassport()
app.use( passport.initialize() )

app.use('/api', apiRouter)

// Manejo centralizado de errores.
// - JSON mal formado en el body → 400.
// - Errores con status 4xx (httpError de los services) → se responde ese status y mensaje.
// - Cualquier otra cosa → 500 genérico, sin filtrar detalles internos.
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', message: 'El body no es un JSON válido' });
  }

  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ status: 'error', message: error.message });
  }

  console.error(error);
  res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
});

export default app;
