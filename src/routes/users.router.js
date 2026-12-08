import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';
import { getUsers, updateUserRole } from '../controllers/users.controller.js';

const router = Router();

// Rutas administrativas: todo este router es solo para admin.
router.use(requireAuth, authorize(ROLES.ADMIN));

router.get('/', getUsers);
router.patch('/:id/role', updateUserRole);

export default router;
