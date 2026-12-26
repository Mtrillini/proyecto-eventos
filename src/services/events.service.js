import mongoose from 'mongoose';
import * as eventsRepository from '../repositories/events.repository.js';
import { EVENT_STATUS } from '../models/Event.js';
import { ROLES } from '../config/roles.js';
import { httpError } from '../utils/httpError.js';

const STATUS_VALUES = Object.values(EVENT_STATUS);

// A qué estados se puede pasar desde cada uno.
// cancelled y finished son finales: no se sale de ellos ni se edita el evento.
const STATUS_TRANSITIONS = {
  [EVENT_STATUS.DRAFT]: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.CANCELLED],
  [EVENT_STATUS.PUBLISHED]: [EVENT_STATUS.CANCELLED, EVENT_STATUS.FINISHED],
  [EVENT_STATUS.CANCELLED]: [],
  [EVENT_STATUS.FINISHED]: [],
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const SORTABLE_FIELDS = ['date', 'price', 'title', 'capacity', 'createdAt'];
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const toEventDTO = (event) => ({
  id: String(event._id),
  title: event.title,
  description: event.description,
  category: event.category,
  date: event.date,
  location: event.location,
  capacity: event.capacity,
  price: event.price,
  status: event.status,
  organizer: String(event.organizer),
});

const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

// ---------- Validaciones del body ----------

/**
 * Valida y limpia los campos editables del body.
 * Con partial: true (update) solo valida los que vinieron; con partial: false (create)
 * exige todos menos price, que por defecto es 0 (gratuito).
 * organizer nunca se lee del body.
 */
const parseEventFields = (body, { partial }) => {
  const data = {};
  const mustCheck = (field) => body[field] !== undefined || !partial;

  for (const field of ['title', 'description', 'category', 'location']) {
    if (mustCheck(field)) {
      if (!isFilledString(body[field])) {
        throw httpError(400, `El campo ${field} es obligatorio y debe ser texto`);
      }
      data[field] = body[field].trim();
    }
  }

  if (mustCheck('date')) {
    const date = new Date(body.date);
    if (!isFilledString(body.date) || Number.isNaN(date.getTime())) {
      throw httpError(400, 'La fecha es obligatoria y debe ser válida');
    }
    if (date <= new Date()) throw httpError(400, 'La fecha del evento no puede ser pasada');
    data.date = date;
  }

  if (mustCheck('capacity')) {
    if (!Number.isInteger(body.capacity) || body.capacity < 1) {
      throw httpError(400, 'El cupo debe ser un número entero mayor a 0');
    }
    data.capacity = body.capacity;
  }

  if (body.price !== undefined) {
    if (!Number.isFinite(body.price) || body.price < 0) {
      throw httpError(400, 'El precio debe ser un número mayor o igual a 0');
    }
    data.price = body.price;
  }

  return data;
};

// ---------- Filtros, orden y paginación del listado ----------

const parsePositiveInt = (value, name, defaultValue) => {
  if (value === undefined) return defaultValue;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    throw httpError(400, `${name} debe ser un número entero mayor a 0`);
  }
  return number;
};

const parseQueryDate = (value, name) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw httpError(400, `${name} no es una fecha válida`);
  return date;
};

// Sin esto, caracteres como "(" o "." se interpretarían como parte de la expresión regular.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFilter = ({ status, category, location, dateFrom, dateTo }) => {
  if (status && !STATUS_VALUES.includes(status)) {
    throw httpError(400, `Estado inválido. Valores permitidos: ${STATUS_VALUES.join(', ')}`);
  }

  // Sin filtro de estado se muestran solo los publicados.
  const filter = { status: status || EVENT_STATUS.PUBLISHED };

  if (category) filter.category = category.trim().toLowerCase();
  if (location) filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };

  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) filter.date.$gte = parseQueryDate(dateFrom, 'dateFrom');
    if (dateTo) {
      const end = parseQueryDate(dateTo, 'dateTo');
      // "2027-03-31" sin hora incluye todo ese día (en UTC).
      if (DATE_ONLY_REGEX.test(dateTo)) end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
    if (filter.date.$gte > filter.date.$lte) {
      throw httpError(400, 'dateFrom no puede ser posterior a dateTo');
    }
  }

  return filter;
};

// sort=date → ascendente; sort=-date → descendente.
const buildSort = (sort = 'date') => {
  const descending = sort.startsWith('-');
  const field = descending ? sort.slice(1) : sort;
  if (!SORTABLE_FIELDS.includes(field)) {
    throw httpError(400, `No se puede ordenar por ese campo. Permitidos: ${SORTABLE_FIELDS.join(', ')}`);
  }
  // _id desempata: sin él, dos eventos con la misma fecha podrían repetirse entre páginas.
  return { [field]: descending ? -1 : 1, _id: 1 };
};

// ---------- Acceso al evento ----------

const findEventOrFail = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Evento no encontrado');

  const event = await eventsRepository.getById(id);
  if (!event) throw httpError(404, 'Evento no encontrado');

  return event;
};

/**
 * Propiedad del recurso: el middleware authorize ya dejó pasar solo a organizer y admin.
 * Lo que el middleware no puede saber es de quién es ESTE evento (hay que buscarlo en la base),
 * por eso este chequeo vive acá: admin modifica cualquiera, organizer solo los suyos.
 */
const getEventForModification = async (id, user) => {
  const event = await findEventOrFail(id);

  const isOwner = String(event.organizer) === user.id;
  if (user.role !== ROLES.ADMIN && !isOwner) {
    throw httpError(403, 'Solo podés modificar tus propios eventos');
  }

  // Estado final (cancelled o finished): vale para todos, también para admin.
  if (STATUS_TRANSITIONS[event.status].length === 0) {
    throw httpError(409, `El evento está en estado ${event.status} y no se puede modificar`);
  }

  return event;
};

// ---------- Casos de uso ----------

export const list = async (query = {}) => {
  // Un parámetro repetido (?page=1&page=2) llega como array; uno vacío (?status=) se ignora.
  const params = {};
  for (const [name, value] of Object.entries(query)) {
    if (typeof value !== 'string') throw httpError(400, `El parámetro ${name} está repetido`);
    if (value.trim() !== '') params[name] = value;
  }

  const filter = buildFilter(params);
  const sort = buildSort(params.sort);
  const page = parsePositiveInt(params.page, 'page', 1);
  const limit = Math.min(parsePositiveInt(params.limit, 'limit', DEFAULT_LIMIT), MAX_LIMIT);

  const { events, total } = await eventsRepository.getPage(filter, { sort, page, limit });

  return {
    data: events.map(toEventDTO),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
};

export const getById = async (id) => toEventDTO(await findEventOrFail(id));

export const create = async (body, user) => {
  const input = body ?? {};
  const data = parseEventFields(input, { partial: false });

  const status = input.status ?? EVENT_STATUS.DRAFT;
  if (![EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED].includes(status)) {
    throw httpError(400, 'Un evento nuevo solo puede crearse como draft o published');
  }

  const event = await eventsRepository.create({ ...data, status, organizer: user.id });
  return toEventDTO(event);
};

export const update = async (id, body, user) => {
  const input = body ?? {};
  const event = await getEventForModification(id, user);

  if (input.status !== undefined) {
    throw httpError(400, 'El estado se cambia con PATCH /api/events/:id/status');
  }

  const changes = parseEventFields(input, { partial: true });
  if (Object.keys(changes).length === 0) {
    throw httpError(400, 'No se enviaron campos para actualizar');
  }

  const updated = await eventsRepository.update(event, changes);
  return toEventDTO(updated);
};

export const changeStatus = async (id, body, user) => {
  const status = body?.status;
  if (!STATUS_VALUES.includes(status)) {
    throw httpError(400, `Estado inválido. Valores permitidos: ${STATUS_VALUES.join(', ')}`);
  }

  const event = await getEventForModification(id, user);

  if (!STATUS_TRANSITIONS[event.status].includes(status)) {
    throw httpError(409, `No se puede pasar de ${event.status} a ${status}`);
  }
  // Un borrador cuya fecha ya pasó es, en los hechos, un evento finalizado.
  if (status === EVENT_STATUS.PUBLISHED && event.date <= new Date()) {
    throw httpError(409, 'No se puede publicar un evento cuya fecha ya pasó');
  }

  const updated = await eventsRepository.update(event, { status });
  return toEventDTO(updated);
};
