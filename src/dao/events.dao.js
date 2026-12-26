import Event from '../models/Event.js';

export const find = (filter, { sort, skip, limit }) =>
  Event.find(filter).sort(sort).skip(skip).limit(limit);

export const count = (filter) => Event.countDocuments(filter);

export const findById = (id) => Event.findById(id);

export const create = (eventData) => Event.create(eventData);

// Recibe el documento ya cargado (el service lo necesita antes para chequear el dueño).
// save() corre las validaciones del schema.
export const update = (eventDoc, changes) => {
  eventDoc.set(changes);
  return eventDoc.save();
};
