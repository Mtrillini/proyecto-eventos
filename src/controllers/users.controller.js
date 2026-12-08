import * as usersService from '../services/users.service.js';

export const getUsers = async (req, res) => {
  const users = await usersService.listUsers();
  res.status(200).json({ status: 'success', payload: users });
};

export const updateUserRole = async (req, res) => {
  const user = await usersService.changeRole(req.params.id, req.body);
  res.status(200).json({ status: 'success', payload: user });
};
