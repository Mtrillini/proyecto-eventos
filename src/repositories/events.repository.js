import * as eventsDao from '../dao/events.dao.js';

// Devuelve una página de eventos y el total que cumple el filtro (sin paginar).
export const getPage = async (filter, { sort, page, limit }) => {
  const [events, total] = await Promise.all([
    eventsDao.find(filter, { sort, skip: (page - 1) * limit, limit }),
    eventsDao.count(filter),
  ]);
  return { events, total };
};

export const getById = (id) => eventsDao.findById(id);

export const create = (eventData) => eventsDao.create(eventData);

export const update = (eventDoc, changes) => eventsDao.update(eventDoc, changes);
