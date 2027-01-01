import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/opstrack';

const sampleServices = [
  {
    name: 'Auth Gateway',
    slug: 'auth-gateway',
    environment: 'production',
    owner: 'Platform Security',
    health: 'operational',
    endpoint: 'https://auth.internal.opstrack.dev/health',
    description: 'OAuth2 token issuer, API key verification, and session refresh layer.',
  },
  {
    name: 'Container Build Pipeline',
    slug: 'build-pipeline',
    environment: 'production',
    owner: 'DevOps Core',
    health: 'degraded',
    endpoint: 'https://ci.internal.opstrack.dev/health',
    description: 'Automated Docker build workers and image registry push service.',
  },
  {
    name: 'Billing Ledger API',
    slug: 'billing-ledger',
    environment: 'production',
    owner: 'Revenue Systems',
    health: 'operational',
    endpoint: 'https://billing.internal.opstrack.dev/health',
    description: 'Usage metering, invoice generation, and payment webhook consumer.',
  },
  {
    name: 'Metrics Ingestion',
    slug: 'metrics-ingestion',
    environment: 'production',
    owner: 'Observability',
    health: 'outage',
    endpoint: 'https://metrics.internal.opstrack.dev/health',
    description: 'Time-series collector ingesting Prometheus and OpenTelemetry streams.',
  },
  {
    name: 'Staging Preview Cluster',
    slug: 'staging-preview',
    environment: 'staging',
    owner: 'Release Engineering',
    health: 'maintenance',
    endpoint: 'https://preview.internal.opstrack.dev/health',
    description: 'Ephemeral Kubernetes namespaces spun up for pull request reviews.',
  },
];

async function seed() {
  await connectDatabase(MONGODB_URI);

  const serviceBySlug = new Map();
  for (const svc of sampleServices) {
    const doc = await Service.findOneAndUpdate(
      { slug: svc.slug },
      { $setOnInsert: svc },
      { upsert: true, new: true }
    );
    serviceBySlug.set(doc.slug, doc);
  }

  const now = Date.now();
  const min = 60 * 1000;

  const sampleIncidents = [
    {
      code: 'INC-1001',
      title: 'Telemetry ingestion queue backlog in ap-south-1',
      description:
        'OpenTelemetry collector pods are queuing batches above 85% memory threshold after enabling high-cardinality route labels in the latest config push.',
      service: serviceBySlug.get('metrics-ingestion')._id,
      severity: 'critical',
      status: 'investigating',
      assignee: 'LohithaSree M',
      deploymentRef: 'deploy/otel-v2.8.4',
      rootCause: '',
      createdAt: new Date(now - 38 * min),
      timeline: [
        {
          author: 'Alertmanager',
          message: 'Alert fired: OTelQueueDepthHigh (> 50k pending spans for 5 minutes).',
          statusSnapshot: 'investigating',
          createdAt: new Date(now - 38 * min),
        },
        {
          author: 'LohithaSree M',
          message: 'Scaled ingestion deployment from 4 to 8 replicas and inspecting metric label cardinality.',
          statusSnapshot: 'investigating',
          createdAt: new Date(now - 22 * min),
        },
      ],
    },
    {
      code: 'INC-1002',
      title: 'Elevated Docker layer pull timeouts during CI builds',
      description:
        'Build workers experience intermittent 30s timeouts pulling base Node alpine images from the internal registry mirror.',
      service: serviceBySlug.get('build-pipeline')._id,
      severity: 'high',
      status: 'identified',
      assignee: 'Rohan Kulkarni',
      deploymentRef: 'sha-9f41c2a',
      rootCause: 'Registry mirror cache eviction policy dropped frequently used base layers after disk threshold adjustment.',
      createdAt: new Date(now - 115 * min),
      timeline: [
        {
          author: 'Rohan Kulkarni',
          message: 'Confirmed 41% of failed CI jobs timed out during image pull stage.',
          statusSnapshot: 'investigating',
          createdAt: new Date(now - 105 * min),
        },
        {
          author: 'Rohan Kulkarni',
          message: 'Identified aggressive LRU eviction in registry mirror config. Preparing rollback PR.',
          statusSnapshot: 'identified',
          createdAt: new Date(now - 64 * min),
        },
      ],
    },
    {
      code: 'INC-1003',
      title: 'Scheduled node pool upgrade on staging preview cluster',
      description:
        'Rolling Kubernetes minor version upgrade causing brief pod rescheduling on PR preview environments.',
      service: serviceBySlug.get('staging-preview')._id,
      severity: 'low',
      status: 'monitoring',
      assignee: 'Priya Nair',
      deploymentRef: 'infra/k8s-1.30',
      rootCause: 'Planned maintenance window for control plane and worker node security patches.',
      createdAt: new Date(now - 190 * min),
      timeline: [
        {
          author: 'Priya Nair',
          message: 'Control plane upgraded. Worker nodes 3/4 healthy and passing readiness probes.',
          statusSnapshot: 'monitoring',
          createdAt: new Date(now - 85 * min),
        },
      ],
    },
    {
      code: 'INC-1004',
      title: 'Duplicate webhook retries delaying invoice settlement',
      description:
        'Payment provider retries triggered idempotency lock contention during peak renewal window, pushing p95 processing latency to 11 seconds.',
      service: serviceBySlug.get('billing-ledger')._id,
      severity: 'medium',
      status: 'resolved',
      assignee: 'LohithaSree M',
      deploymentRef: 'release/billing-4.12.1',
      rootCause: 'Missing compound index on (providerEventId, status) caused collection scans on lock check.',
      createdAt: new Date(now - 420 * min),
      resolvedAt: new Date(now - 365 * min),
      timeline: [
        {
          author: 'LohithaSree M',
          message: 'Added unique compound index and deployed hotfix release/billing-4.12.1.',
          statusSnapshot: 'monitoring',
          createdAt: new Date(now - 385 * min),
        },
        {
          author: 'LohithaSree M',
          message: 'Queue drained and p95 latency stabilized at 180ms for 20 minutes. Marking resolved.',
          statusSnapshot: 'resolved',
          createdAt: new Date(now - 365 * min),
        },
      ],
    },
    {
      code: 'INC-1005',
      title: 'JWT clock skew rejected refresh tokens on EU edge',
      description:
        'A subset of newly rotated edge nodes reported 4-second NTP drift, triggering intermittent 401 errors on token refresh.',
      service: serviceBySlug.get('auth-gateway')._id,
      severity: 'high',
      status: 'resolved',
      assignee: 'Ananya Verma',
      deploymentRef: 'edge-eu-west-1',
      rootCause: 'Chrony daemon failed to restart after base AMI update on two edge instances.',
      createdAt: new Date(now - 680 * min),
      resolvedAt: new Date(now - 638 * min),
      timeline: [
        {
          author: 'Ananya Verma',
          message: 'Restarted chronyd on affected hosts and added 10s clock-skew tolerance alert.',
          statusSnapshot: 'resolved',
          createdAt: new Date(now - 638 * min),
        },
      ],
    },
  ];

  for (const inc of sampleIncidents) {
    await Incident.findOneAndUpdate(
      { code: inc.code },
      { $setOnInsert: { ...inc, updatedAt: inc.resolvedAt || inc.createdAt } },
      { upsert: true, new: true, timestamps: false }
    );
  }

  console.log(`[Seed] Ready: ${await Service.countDocuments()} services, ${await Incident.countDocuments()} incidents`);
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
