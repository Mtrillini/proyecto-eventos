import * as eventsService from '../services/events.service.js';

// Express 5 manda solo al error handler las promesas rechazadas: no hace falta try/catch.

export const getEvents = async (req, res) => {
  const events = await eventsService.listPublished();
  res.status(200).json({ status: 'success', payload: events });
};

export const createEvent = async (req, res) => {
  const event = await eventsService.create(req.body, req.user);
  res.status(201).json({ status: 'success', payload: event });
};

export const updateEvent = async (req, res) => {
  const event = await eventsService.update(req.params.id, req.body, req.user);
  res.status(200).json({ status: 'success', payload: event });
};

export const cancelEvent = async (req, res) => {
  const event = await eventsService.cancel(req.params.id, req.user);
  res.status(200).json({ status: 'success', payload: event });
};
