import { env } from './config/config.js';
import { connectDB } from './config/db.js';
import app from './app.js';

const start = async () => {
  if (!env.JWT_SECRET) {
    console.error('Falta JWT_SECRET en el archivo .env');
    process.exit(1);
  }

  try {
    await connectDB();
  } catch (error) {
    console.error('No se pudo conectar a MongoDB:', error.message);
    process.exit(1);
  }

  app.listen(env.PORT, (error) => {
    if (error) {
      console.error('No se pudo abrir el puerto:', error.message);
      process.exit(1);
    }
    console.log(`Servidor activo en el puerto ${env.PORT}`);
  });
};

start();
