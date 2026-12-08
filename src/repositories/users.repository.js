import * as usersDao from '../dao/users.dao.js';

export const getByEmail = (email) => usersDao.findByEmail(email);

export const create = (userData) => usersDao.create(userData);

export const getById = (id) => usersDao.findById(id);

export const getAll = () => usersDao.findAll();

export const updateRole = (id, role) => usersDao.updateRole(id, role);
