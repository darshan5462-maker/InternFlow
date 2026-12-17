import mongoose from 'mongoose';
import {
  INTERVIEW_MODES,
  INTERVIEW_RESULTS,
  INTERVIEW_STATUSES
} from '../utils/constants.js';

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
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
    round: {
      type: String,
      required: [true, 'Interview round is required'],
      trim: true
    },
    scheduledDate: {
      type: Date,
      required: true
    },
    scheduledTime: {
      type: String,
      required: true,
      trim: true
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 15,
      max: 240
    },
    startDateTime: {
      type: Date,
      required: true,
      index: true
    },
    endDateTime: {
      type: Date,
      required: true,
      index: true
    },
    mode: {
      type: String,
      enum: INTERVIEW_MODES,
      required: true
    },
    meetingLinkOrLocation: {
      type: String,
      required: [true, 'Meeting link or location is required'],
      trim: true
    },
    interviewerName: {
      type: String,
      required: [true, 'Interviewer name is required'],
      trim: true,
      index: true
    },
    interviewerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: 'Scheduled',
      index: true
    },
    studentNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ''
    },
    adminFeedback: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ''
    },
    result: {
      type: String,
      enum: INTERVIEW_RESULTS,
      default: 'Pending',
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

interviewSchema.index({ student: 1, startDateTime: 1, endDateTime: 1 });
interviewSchema.index({ interviewerName: 1, startDateTime: 1, endDateTime: 1 });

export default mongoose.model('Interview', interviewSchema);
