import passport from 'passport';

/**
 * Envuelve passport.authenticate para responder siempre con el contrato JSON de la API.
 * `onMissing` define la respuesta cuando passport-local corta por falta de email/password
 * antes de ejecutar la estrategia.
 */
export const authenticate = (strategy, { onMissing } = {}) => (req, res, next) => {
  passport.authenticate(strategy, { session: false }, (error, user, info, status) => {
    if (error) return next(error);
    if (!user) {
      let failStatus = info?.status || 401;
      let message = info?.status ? info.message : 'No autenticado';

      if (!info?.status && status === 400 && onMissing) {
        failStatus = onMissing.status;
        message = onMissing.message;
      }
      return res.status(failStatus).json({ status: 'error', message });
    }
    req.user = user;
    next();
  })(req, res, next);
};
