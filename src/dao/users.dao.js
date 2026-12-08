import User from '../models/User.js';

export const findByEmail = (email) => User.findOne({ email });

export const create = (userData) => User.create(userData);

export const findById = (id) => User.findById(id);

export const findAll = () => User.find().select('-password').sort({ createdAt: 1 });

export const updateRole = (id, role) =>
  User.findByIdAndUpdate(id, { role }, { returnDocument: 'after', runValidators: true });
