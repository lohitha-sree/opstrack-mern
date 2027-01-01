import mongoose from 'mongoose';

export const SERVICE_ENVIRONMENTS = ['production', 'staging', 'development'];
export const SERVICE_HEALTH_STATES = ['operational', 'degraded', 'outage', 'maintenance'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Service slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'],
    },
    environment: {
      type: String,
      enum: {
        values: SERVICE_ENVIRONMENTS,
        message: 'Environment must be production, staging, or development',
      },
      default: 'production',
    },
    owner: {
      type: String,
      required: [true, 'Service owner or team is required'],
      trim: true,
      maxlength: [80, 'Owner name cannot exceed 80 characters'],
    },
    health: {
      type: String,
      enum: {
        values: SERVICE_HEALTH_STATES,
        message: 'Health state must be operational, degraded, outage, or maintenance',
      },
      default: 'operational',
    },
    endpoint: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Endpoint URL cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

serviceSchema.index({ environment: 1, health: 1 });

export const Service = mongoose.model('Service', serviceSchema);
