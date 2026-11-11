import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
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
router.get('/current', authenticate('current'), current);
router.post('/logout', logout);

export default router;
