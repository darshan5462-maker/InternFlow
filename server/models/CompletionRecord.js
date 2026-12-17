import mongoose from 'mongoose';
import { FileAssetSchema } from './User.js';
import { COMPLETION_VERIFICATION_STATUSES } from '../utils/constants.js';

const completionRecordSchema = new mongoose.Schema(
  {
    progress: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InternshipProgress',
      required: true,
      unique: true
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      unique: true,
      index: true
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
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    companySupervisor: { type: String, required: true, trim: true },
    supervisorEmail: { type: String, trim: true, lowercase: true, default: '' },
    completionDescription: { type: String, required: true, trim: true, maxlength: 3000 },
    skillsLearned: { type: [String], default: [] },
    certificate: {
      type: FileAssetSchema,
      default: () => ({})
    },
    studentFeedback: { type: String, trim: true, maxlength: 2000, default: '' },
    verificationStatus: {
      type: String,
      enum: COMPLETION_VERIFICATION_STATUSES,
      default: 'Pending',
      index: true
    },
    adminRemarks: { type: String, trim: true, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('CompletionRecord', completionRecordSchema);
