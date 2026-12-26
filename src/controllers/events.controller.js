import * as eventsService from '../services/events.service.js';

// Express 5 manda solo al error handler las promesas rechazadas: no hace falta try/catch.

export const getEvents = async (req, res) => {
  const result = await eventsService.list(req.query);
  res.status(200).json({ status: 'success', ...result });
};

export const getEventById = async (req, res) => {
  const event = await eventsService.getById(req.params.id);
  res.status(200).json({ status: 'success', payload: event });
};

export const createEvent = async (req, res) => {
  const event = await eventsService.create(req.body, req.user);
  res.status(201).json({ status: 'success', payload: event });
};

export const updateEvent = async (req, res) => {
  const event = await eventsService.update(req.params.id, req.body, req.user);
  res.status(200).json({ status: 'success', payload: event });
};

export const updateEventStatus = async (req, res) => {
  const event = await eventsService.changeStatus(req.params.id, req.body, req.user);
  res.status(200).json({ status: 'success', payload: event });
};
