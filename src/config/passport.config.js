import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy } from 'passport-jwt';
import { env } from './config.js';
import * as sessionsService from '../services/sessions.service.js';
import * as usersRepository from '../repositories/users.repository.js';
import { comparePassword } from '../utils/hash.js';

export const COOKIE_NAME = 'currentUser';
const INVALID_CREDENTIALS = 'Credenciales inválidas';

// Extrae el JWT desde la cookie HttpOnly (requiere cookie-parser).
const cookieExtractor = (req) => req?.cookies?.[COOKIE_NAME] ?? null;

// Estrategia 'register': validación, normalización, unicidad, bcrypt y rol por defecto
// viven en sessionsService.register; la estrategia solo adapta el resultado a Passport.
const registerStrategy = () =>
  new LocalStrategy(
    { usernameField: 'email', passwordField: 'password', passReqToCallback: true, session: false },
    async (req, _email, _password, done) => {
      try {
        const user = await sessionsService.register(req.body);
        return done(null, user);
      } catch (error) {
        if (error.status) {
          return done(null, false, { status: error.status, message: error.message });
        }
        return done(error);
      }
    }
  );

// Estrategia 'login': solo valida credenciales. No genera el JWT (eso es del controller).
const loginStrategy = () =>
  new LocalStrategy(
    { usernameField: 'email', passwordField: 'password', session: false },
    async (email, password, done) => {
      try {
        if (typeof email !== 'string' || typeof password !== 'string') {
          return done(null, false, { status: 401, message: INVALID_CREDENTIALS });
        }
        const user = await usersRepository.getByEmail(email.trim().toLowerCase());
        if (!user || !(await comparePassword(password, user.password))) {
          return done(null, false, { status: 401, message: INVALID_CREDENTIALS });
        }
        return done(null, { id: String(user._id), email: user.email, role: user.role });
      } catch (error) {
        return done(error);
      }
    }
  );

// Estrategia 'current': lee y valida el JWT de la cookie y deja el usuario en req.user.
const currentStrategy = () =>
  new JwtStrategy(
    { jwtFromRequest: cookieExtractor, secretOrKey: env.JWT_SECRET },
    async (payload, done) => {
      try {
        const user = await usersRepository.getById(payload.id);
        if (!user) return done(null, false);
        return done(null, { id: String(user._id), email: user.email, role: user.role });
      } catch {
        return done(null, false);
      }
    }
  );

// Para sumar providers externos (Google, GitHub...), agregar su entrada acá.
// app.js no necesita cambios.
const strategies = {
  register: registerStrategy,
  login: loginStrategy,
  current: currentStrategy,
};

export const initializePassport = () => {
  for (const [name, build] of Object.entries(strategies)) {
    passport.use(name, build());
  }
};
