import * as eventsDao from '../dao/events.dao.js';

export const getAll = (filter) => eventsDao.find(filter);

export const getById = (id) => eventsDao.findById(id);

export const create = (eventData) => eventsDao.create(eventData);

export const update = (eventDoc, changes) => eventsDao.update(eventDoc, changes);
