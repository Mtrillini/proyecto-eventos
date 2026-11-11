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

// Errores inesperados: respuesta JSON genérica, sin filtrar detalles internos.
app.use((error, req, res, next) => {
  console.error(error)
  res.status(500).json({ status: 'error', message: 'Error interno del servidor' })
})

export default app;
