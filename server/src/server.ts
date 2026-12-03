import 'dotenv/config';
import app from './app';
import { prisma } from './config/prisma';

const PORT = Number(process.env.PORT) || 4000;

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL successfully');

    app.listen(PORT, () => {
      console.log(`ChronoFlow API server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();