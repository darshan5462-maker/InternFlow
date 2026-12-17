import mongoose from 'mongoose';
import { INTERNSHIP_LIFECYCLE_STATUSES } from '../utils/constants.js';

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    targetDate: { type: Date },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date },
    studentUpdate: { type: String, trim: true, default: '' }
  },
  { _id: true }
);

const progressLogSchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    summary: { type: String, required: true, trim: true },
    hoursLogged: { type: Number, min: 0, max: 168, default: 0 }
  },
  { _id: true }
);

const internshipProgressSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      unique: true,
      index: true
    },
    offer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      required: true,
      unique: true
    },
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
    lifecycleStatus: {
      type: String,
      enum: INTERNSHIP_LIFECYCLE_STATUSES,
      default: 'Not Started',
      index: true
    },
    joiningDate: { type: Date, required: true },
    expectedEndDate: { type: Date, required: true },
    actualEndDate: { type: Date },
    earlyCompletionApproved: { type: Boolean, default: false },
    supervisorName: { type: String, trim: true, default: '' },
    supervisorEmail: { type: String, trim: true, lowercase: true, default: '' },
    milestones: { type: [milestoneSchema], default: [] },
    progressLogs: { type: [progressLogSchema], default: [] }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('InternshipProgress', internshipProgressSchema);
