import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Service } from '../src/models/Service.js';
import { Incident } from '../src/models/Incident.js';

const TEST_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/opstrack_test';

let server;
let baseUrl;
let createdServiceId;
let createdIncidentId;

describe('OpsTrack REST API + MongoDB integration', () => {
  before(async () => {
    await connectDatabase(TEST_URI);
    await Promise.all([Service.deleteMany({}), Incident.deleteMany({})]);
    await Promise.all([Service.syncIndexes(), Incident.syncIndexes()]);

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDatabase();
  });

  it('GET /api/health reports connected MongoDB', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('POST /api/services validates invalid payload with 400', async () => {
    const res = await fetch(`${baseUrl}/api/services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', owner: '', endpoint: 'not-a-url' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, 'Service validation failed');
    assert.ok(Array.isArray(body.details) && body.details.length >= 2);
  });

  it('POST /api/services creates a service and rejects duplicate slug with 409', async () => {
    const res = await fetch(`${baseUrl}/api/services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'API Edge Router',
        environment: 'production',
        owner: 'Platform SRE',
        health: 'operational',
        endpoint: 'https://edge.example.com/health',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.data.slug, 'api-edge-router');
    createdServiceId = body.data._id;

    const dup = await fetch(`${baseUrl}/api/services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'API Edge Router',
        owner: 'Platform SRE',
      }),
    });
    assert.equal(dup.status, 409);
  });

  it('POST /api/incidents creates an incident and degrades operational service when critical', async () => {
    const res = await fetch(`${baseUrl}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Edge router 502 spike after TLS rotation',
        description: 'Customers in ap-south-1 see intermittent 502 responses after cert reload.',
        service: createdServiceId,
        severity: 'critical',
        assignee: 'LohithaSree M',
        deploymentRef: 'deploy/edge-3.4.0',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.match(body.data.code, /^INC-\d+$/);
    assert.equal(body.data.status, 'investigating');
    assert.equal(body.data.timeline.length, 1);
    createdIncidentId = body.data._id;

    const svcRes = await fetch(`${baseUrl}/api/services/${createdServiceId}`);
    const svcBody = await svcRes.json();
    assert.equal(svcBody.data.health, 'degraded');
    assert.equal(svcBody.data.openIncidents, 1);
  });

  it('DELETE /api/services blocks deletion when incidents are linked', async () => {
    const res = await fetch(`${baseUrl}/api/services/${createdServiceId}`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 409);
  });

  it('PATCH /api/incidents/:id rejects an invalid status without changing the incident', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${createdIncidentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'closed' }),
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, 'Incident validation failed');
    assert.ok(body.details.some((detail) => detail.field === 'status'));

    const current = await fetch(`${baseUrl}/api/incidents/${createdIncidentId}`);
    const currentBody = await current.json();
    assert.equal(currentBody.data.status, 'investigating');
  });

  it('POST /api/incidents returns 400 on malformed JSON body', async () => {
    const res = await fetch(`${baseUrl}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title": broken',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, 'Invalid JSON payload');
  });

  it('POST /api/incidents/:id/notes adds update and transitions status to resolved', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${createdIncidentId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: 'LohithaSree M',
        message: 'Rolled back TLS bundle and verified 0% 502 error rate.',
        statusSnapshot: 'resolved',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.data.status, 'resolved');
    assert.ok(body.data.resolvedAt);
    assert.equal(body.data.timeline.length, 2);
  });

  it('GET /api/incidents/stats/summary returns accurate aggregates', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/stats/summary`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.total, 1);
    assert.equal(body.data.open, 0);
    assert.equal(body.data.resolved, 1);
    assert.equal(body.data.totalServices, 1);
  });

  it('GET /api/incidents/:id returns 400 on malformed ObjectId and 404 on unknown route', async () => {
    const badId = await fetch(`${baseUrl}/api/incidents/not-an-object-id`);
    assert.equal(badId.status, 400);

    const unknown = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(unknown.status, 404);
  });

  it('DELETE /api/incidents/:id removes incident and allows service cleanup', async () => {
    const delInc = await fetch(`${baseUrl}/api/incidents/${createdIncidentId}`, { method: 'DELETE' });
    assert.equal(delInc.status, 200);

    const delSvc = await fetch(`${baseUrl}/api/services/${createdServiceId}`, { method: 'DELETE' });
    assert.equal(delSvc.status, 200);
  });
});
