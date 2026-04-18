import app from './app';
import { connectRedis } from './cache/redis';
import prisma from './prisma';

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    // Connect external dependencies
    await prisma.$connect();
    console.log('Database connected via Prisma.');

    app.listen(PORT, () => {
      console.log(`ChronoVault server is running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
