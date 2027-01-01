import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/opstrack';

async function start() {
  try {
    await connectDatabase(MONGODB_URI);
    console.log(`[OpsTrack] Connected to MongoDB`);

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[OpsTrack] API listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`[OpsTrack] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[OpsTrack] Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
