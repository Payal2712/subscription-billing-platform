const app = require('./app');
const logger = require('./utils/logger');
const prisma = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Verify DB connection
    await prisma.$connect();
    logger.info('Database connection established via Prisma.');

    const server = app.listen(PORT, () => {
      logger.info(`Subscription Billing Backend running on port ${PORT} [Mode: ${process.env.NODE_ENV || 'development'}]`);
    });

    // Graceful Shutdown
    const shutdown = async (signal) => {
      logger.info(`${signal} received. Closing HTTP server and DB connections...`);
      server.close(async () => {
        await prisma.$disconnect();
        logger.info('Process terminated safely.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start backend server:', { error: error.message });
    process.exit(1);
  }
}

startServer();
