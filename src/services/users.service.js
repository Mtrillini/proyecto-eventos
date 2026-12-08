import mongoose from 'mongoose';
import * as usersRepository from '../repositories/users.repository.js';
import { ROLE_VALUES } from '../config/roles.js';
import { httpError } from '../utils/httpError.js';

const toUserDTO = (user) => ({
  id: String(user._id),
  first_name: user.first_name,
  last_name: user.last_name,
  email: user.email,
  role: user.role,
});

export const listUsers = async () => {
  const users = await usersRepository.getAll();
  return users.map(toUserDTO);
};

export const changeRole = async (id, { role } = {}) => {
  if (!ROLE_VALUES.includes(role)) {
    throw httpError(400, `Rol inválido. Valores permitidos: ${ROLE_VALUES.join(', ')}`);
  }
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Usuario no encontrado');

  const user = await usersRepository.updateRole(id, role);
  if (!user) throw httpError(404, 'Usuario no encontrado');

  return toUserDTO(user);
};
