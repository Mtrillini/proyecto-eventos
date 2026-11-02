import bcrypt from 'bcrypt';
import { env } from '../config/config.js';

export const hashPassword = (plainPassword) =>
  bcrypt.hash(plainPassword, env.BCRYPT_SALT_ROUNDS);

export const comparePassword = (plainPassword, hashedPassword) =>
  bcrypt.compare(plainPassword, hashedPassword);
