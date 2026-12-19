import 'dotenv/config';
import mongoose from 'mongoose';
import Incident from './models/Incident.js';
import { demoIncidents } from './demoData.js';

if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in .env before seeding.');
await mongoose.connect(process.env.MONGO_URI);
const count = await Incident.countDocuments();
if (count) {
  console.log(`Seed skipped: database already contains ${count} incident(s).`);
} else {
  await Incident.insertMany(demoIncidents);
  console.log(`Inserted ${demoIncidents.length} sample incidents.`);
}
await mongoose.disconnect();
