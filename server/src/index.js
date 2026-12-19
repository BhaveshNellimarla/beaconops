import 'dotenv/config';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import Incident from './models/Incident.js';
import { demoIncidents } from './demoData.js';

const demoMode = process.argv.includes('--demo');
let memoryServer;

async function start() {
  let mongoUri = process.env.MONGO_URI;
  if (demoMode) {
    memoryServer = await MongoMemoryServer.create();
    mongoUri = memoryServer.getUri('beaconops');
  }
  if (!mongoUri) throw new Error('MONGO_URI is required. Copy .env.example to .env, or run `npm run dev:demo`.');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  if (demoMode && await Incident.countDocuments() === 0) await Incident.insertMany(demoIncidents);

  const app = createApp({ clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' });
  const server = app.listen(Number(process.env.PORT) || 4000, () => {
    console.log(`BeaconOps API listening on http://localhost:${Number(process.env.PORT) || 4000}${demoMode ? ' (ephemeral demo database)' : ''}`);
  });
  const shutdown = async () => {
    server.close();
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(async (error) => {
  console.error(`Could not start BeaconOps: ${error.message}`);
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
  process.exitCode = 1;
});
