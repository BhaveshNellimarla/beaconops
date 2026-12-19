import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import Incident from '../src/models/Incident.js';

let mongo;
const app = createApp();
const validIncident = {
  title: 'Elevated API latency', service: 'Customer API', severity: 'High',
  owner: 'Maya Rao', description: 'P95 latency is above the agreed threshold.',
};

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('beaconops-test'));
});

beforeEach(async () => { await Incident.deleteMany({}); });

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('incident API', () => {
  it('reports the connected database in its health check', async () => {
    await request(app).get('/api/health').expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ status: 'ok', database: 'connected' });
    });
  });

  it('creates an incident and returns its persisted record', async () => {
    const response = await request(app).post('/api/incidents').send(validIncident).expect(201);
    expect(response.body.data.title).toBe(validIncident.title);
    expect(response.body.data.status).toBe('Investigating');
    expect(await Incident.countDocuments()).toBe(1);
  });

  it('rejects invalid fields and unknown fields', async () => {
    await request(app).post('/api/incidents').send({ ...validIncident, title: 'bad' }).expect(400);
    await request(app).post('/api/incidents').send({ ...validIncident, extra: true }).expect(400);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('filters by search, status, and severity', async () => {
    await Incident.create(validIncident);
    await Incident.create({ ...validIncident, title: 'Worker queue delay', service: 'Job Runner', severity: 'Low', status: 'Monitoring' });
    const result = await request(app).get('/api/incidents?q=customer&status=Investigating&severity=High').expect(200);
    expect(result.body.count).toBe(1);
    expect(result.body.data[0].title).toBe(validIncident.title);
    await request(app).get('/api/incidents?status=Unknown').expect(400);
  });

  it('updates status, resolves the incident, and refreshes summary totals', async () => {
    const incident = await Incident.create(validIncident);
    await request(app).patch(`/api/incidents/${incident.id}`).send({ status: 'Resolved' }).expect(200);
    const summary = await request(app).get('/api/incidents/summary').expect(200);
    expect(summary.body).toMatchObject({ total: 1, active: 0, critical: 0, monitoring: 0, resolved: 1 });
    expect((await Incident.findById(incident.id)).resolvedAt).toBeTruthy();
  });

  it('handles malformed ids and deletes an existing incident', async () => {
    await request(app).patch('/api/incidents/not-an-id').send({ status: 'Resolved' }).expect(400);
    const incident = await Incident.create(validIncident);
    await request(app).delete(`/api/incidents/${incident.id}`).expect(204);
    await request(app).get('/api/incidents').expect(200).expect(({ body }) => expect(body.count).toBe(0));
  });
});
