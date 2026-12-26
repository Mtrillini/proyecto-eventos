import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';
import {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  updateEventStatus,
} from '../controllers/events.controller.js';

const router = Router();

const canManageEvents = authorize(ROLES.ORGANIZER, ROLES.ADMIN);

// Públicas
router.get('/', getEvents);
router.get('/:id', getEventById);

// Privadas: primero requireAuth (401), después authorize (403).
// La propiedad del evento (organizer solo los suyos) se valida en events.service.
router.post('/', requireAuth, canManageEvents, createEvent);
router.put('/:id', requireAuth, canManageEvents, updateEvent);
router.patch('/:id/status', requireAuth, canManageEvents, updateEventStatus);

export default router;
