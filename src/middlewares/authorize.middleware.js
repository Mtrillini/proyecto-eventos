/**
 * Autorización: ¿podés hacer esto?
 * Recibe los roles permitidos y los compara contra req.user.role.
 * Va siempre DESPUÉS de requireAuth, que es quien puebla req.user.
 *
 * Uso: router.post('/', requireAuth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), handler)
 */
export const authorize = (...allowedRoles) => (req, res, next) => {
  // Red de seguridad por si alguien monta authorize sin requireAuth antes.
  if (!req.user) {
    return res.status(401).json({ status: 'error', message: 'No autenticado' });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ status: 'error', message: 'No tenés permisos para realizar esta acción' });
  }

  next();
};
