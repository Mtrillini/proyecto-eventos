import { authenticate } from './authenticate.js';

/**
 * Autenticación: ¿quién sos?
 * Usa la estrategia 'current' de Passport, que lee el JWT de la cookie `currentUser`,
 * lo valida y deja { id, email, role } en req.user.
 * Sin cookie, token vencido o manipulado → 401.
 */
export const requireAuth = authenticate('current');
