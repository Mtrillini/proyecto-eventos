import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { register, login, current, logout } from '../controllers/sessions.controller.js';

const router = Router();

router.post(
  '/register',
  authenticate('register', { onMissing: { status: 400, message: 'Faltan campos obligatorios' } }),
  register
);
router.post(
  '/login',
  authenticate('login', { onMissing: { status: 401, message: 'Credenciales inválidas' } }),
  login
);
router.get('/current', requireAuth, current);
router.post('/logout', logout);

export default router;
