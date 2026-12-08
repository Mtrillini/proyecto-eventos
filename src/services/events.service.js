import mongoose from 'mongoose';
import * as eventsRepository from '../repositories/events.repository.js';
import { EVENT_STATUS } from '../models/Event.js';
import { ROLES } from '../config/roles.js';
import { httpError } from '../utils/httpError.js';

const toEventDTO = (event) => ({
  id: String(event._id),
  title: event.title,
  description: event.description,
  date: event.date,
  location: event.location,
  capacity: event.capacity,
  status: event.status,
  organizer: String(event.organizer),
});

const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * Valida y limpia los campos editables del body.
 * Con partial: true (update) solo valida los que vinieron; con partial: false (create)
 * exige title, date y capacity. Campos como organizer o status se ignoran siempre.
 */
const parseEventFields = (body, { partial }) => {
  const data = {};

  if (body.title !== undefined || !partial) {
    if (!isFilledString(body.title)) throw httpError(400, 'El título es obligatorio');
    data.title = body.title.trim();
  }

  if (body.date !== undefined || !partial) {
    const date = new Date(body.date);
    if (body.date === undefined || body.date === null || Number.isNaN(date.getTime())) {
      throw httpError(400, 'La fecha es obligatoria y debe ser válida');
    }
    data.date = date;
  }

  if (body.capacity !== undefined || !partial) {
    if (!Number.isInteger(body.capacity) || body.capacity < 1) {
      throw httpError(400, 'El cupo debe ser un número entero mayor a 0');
    }
    data.capacity = body.capacity;
  }

  for (const field of ['description', 'location']) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== 'string') throw httpError(400, `${field} debe ser texto`);
      data[field] = body[field].trim();
    }
  }

  return data;
};

/**
 * Propiedad del recurso: el middleware authorize ya dejó pasar solo a organizer y admin.
 * Lo que el middleware no puede saber es de quién es ESTE evento (hay que buscarlo en la base),
 * por eso este chequeo vive acá: admin modifica cualquiera, organizer solo los suyos.
 */
const getEventForModification = async (id, user) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Evento no encontrado');

  const event = await eventsRepository.getById(id);
  if (!event) throw httpError(404, 'Evento no encontrado');

  const isOwner = String(event.organizer) === user.id;
  if (user.role !== ROLES.ADMIN && !isOwner) {
    throw httpError(403, 'Solo podés modificar tus propios eventos');
  }

  return event;
};

export const listPublished = async () => {
  const events = await eventsRepository.getAll({ status: EVENT_STATUS.PUBLISHED });
  return events.map(toEventDTO);
};

export const create = async (body = {}, user) => {
  const data = parseEventFields(body, { partial: false });
  const event = await eventsRepository.create({ ...data, organizer: user.id });
  return toEventDTO(event);
};

export const update = async (id, body = {}, user) => {
  const changes = parseEventFields(body, { partial: true });
  if (Object.keys(changes).length === 0) {
    throw httpError(400, 'No se enviaron campos para actualizar');
  }

  const event = await getEventForModification(id, user);
  const updated = await eventsRepository.update(event, changes);
  return toEventDTO(updated);
};

export const cancel = async (id, user) => {
  const event = await getEventForModification(id, user);
  if (event.status === EVENT_STATUS.CANCELLED) {
    throw httpError(400, 'El evento ya está cancelado');
  }

  const updated = await eventsRepository.update(event, { status: EVENT_STATUS.CANCELLED });
  return toEventDTO(updated);
};
