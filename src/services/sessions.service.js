import * as usersRepository from '../repositories/users.repository.js';
import { hashPassword } from '../utils/hash.js';
import { httpError } from '../utils/httpError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

export const register = async ({ first_name, last_name, email, password } = {}) => {
  if (![first_name, last_name, email, password].every(isFilledString)) {
    throw httpError(400, 'Faltan campos obligatorios');
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw httpError(400, 'El formato del email no es válido');
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`);
  }

  if (await usersRepository.getByEmail(normalizedEmail)) {
    throw httpError(409, 'El email ya está registrado');
  }

  const hashedPassword = await hashPassword(password);

  let user;
  try {
    user = await usersRepository.create({
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw httpError(409, 'El email ya está registrado');
    }
    throw error;
  }

  return {
    id: String(user._id),
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: user.role,
  };
};
