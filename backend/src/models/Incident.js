import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved'];

const timelineNoteSchema = new mongoose.Schema(
  {
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [80, 'Author name cannot exceed 80 characters'],
    },
    message: {
      type: String,
      required: [true, 'Update message is required'],
      trim: true,
      minlength: [3, 'Update message must be at least 3 characters'],
      maxlength: [1000, 'Update message cannot exceed 1000 characters'],
    },
    statusSnapshot: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'investigating',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [8, 'Description must be at least 8 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Affected service is required'],
    },
    severity: {
      type: String,
      enum: {
        values: INCIDENT_SEVERITIES,
        message: 'Severity must be critical, high, medium, or low',
      },
      default: 'medium',
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be investigating, identified, monitoring, or resolved',
      },
      default: 'investigating',
    },
    assignee: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: [80, 'Assignee cannot exceed 80 characters'],
    },
    deploymentRef: {
      type: String,
      trim: true,
      default: '',
      maxlength: [64, 'Deployment reference cannot exceed 64 characters'],
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Root cause cannot exceed 1000 characters'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    timeline: {
      type: [timelineNoteSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ title: 'text', description: 'text', code: 'text', deploymentRef: 'text' });

export const Incident = mongoose.model('Incident', incidentSchema);
