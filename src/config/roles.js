// Única fuente de verdad de los roles del sistema.
// Se usa en el modelo User (enum) y en las rutas al llamar a authorize(...),
// así un typo como 'organiser' falla al importar en vez de dejar una ruta mal protegida.
export const ROLES = Object.freeze({
  USER: 'user',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
});

export const ROLE_VALUES = Object.values(ROLES);
