import mongoose from 'mongoose';
import { env } from './config.js';

export const connectDB = async () => {
  if (!env.MONGO_URL) {
    throw new Error('Falta MONGO_URL en el archivo .env');
  }

  await mongoose.connect(env.MONGO_URL);
  console.log('Conectado a MongoDB');
};
