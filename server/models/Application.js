import mongoose from 'mongoose';
import { FileAssetSchema } from './User.js';
import { APPLICATION_STATUSES } from '../utils/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    note: {
      type: String,
      trim: true,
      default: ''
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Internship',
      required: true,
      index: true
    },
    resumeSnapshot: {
      type: FileAssetSchema,
      default: () => ({})
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: ''
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Applied',
      index: true
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },
    adminNotes: {
      type: String,
      trim: true,
      default: ''
    },
    submittedAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

applicationSchema.index({ student: 1, internship: 1 }, { unique: true });

export default mongoose.model('Application', applicationSchema);
