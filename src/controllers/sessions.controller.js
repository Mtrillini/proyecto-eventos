import jwt from 'jsonwebtoken';
import { env } from '../config/config.js';
import { COOKIE_NAME } from '../config/passport.config.js';

const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.NODE_ENV === 'production',
};

export const register = (req, res) => {
  res.status(201).json({ status: 'success', payload: req.user });
};

// Passport ya validó las credenciales; el controller genera el JWT y setea la cookie.
export const login = (req, res) => {
  const { id, email, role } = req.user;
  const token = jwt.sign({ id, email, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

  res
    .cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 60 * 60 * 1000 })
    .status(200)
    .json({ status: 'success', message: 'Login correcto' });
};

export const current = (req, res) => {
  const { id, email, role } = req.user;
  res.status(200).json({ status: 'success', payload: { id, email, role } });
};

export const logout = (req, res) => {
  res
    .clearCookie(COOKIE_NAME, cookieOptions)
    .status(200)
    .json({ status: 'success', message: 'Logout correcto' });
};
