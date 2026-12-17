import mongoose from 'mongoose';
import { FileAssetSchema } from './User.js';
import { OFFER_STATUSES } from '../utils/constants.js';

const offerSchema = new mongoose.Schema(
  {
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
    offeredStipend: {
      amount: { type: Number, min: 0, default: 0 },
      currency: { type: String, default: 'INR' },
      period: { type: String, default: 'Month' }
    },
    duration: {
      type: String,
      required: true,
      trim: true
    },
    joiningDate: {
      type: Date,
      required: true
    },
    expirationDate: {
      type: Date,
      required: true,
      index: true
    },
    offerLetter: {
      type: FileAssetSchema,
      default: () => ({})
    },
    terms: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: OFFER_STATUSES,
      default: 'Released',
      index: true
    },
    respondedAt: {
      type: Date
    },
    responseNote: {
      type: String,
      trim: true,
      default: ''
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

export default mongoose.model('Offer', offerSchema);
