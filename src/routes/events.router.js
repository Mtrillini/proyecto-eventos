import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';
import {
  getEvents,
  createEvent,
  updateEvent,
  cancelEvent,
} from '../controllers/events.controller.js';

const router = Router();

const canManageEvents = authorize(ROLES.ORGANIZER, ROLES.ADMIN);

// Público: cualquiera puede consultar los eventos publicados.
router.get('/', getEvents);

// Privadas: primero requireAuth (401), después authorize (403).
// La propiedad del evento (organizer solo los suyos) se valida en events.service.
router.post('/', requireAuth, canManageEvents, createEvent);
router.put('/:id', requireAuth, canManageEvents, updateEvent);
router.patch('/:id/cancel', requireAuth, canManageEvents, cancelEvent);

export default router;
