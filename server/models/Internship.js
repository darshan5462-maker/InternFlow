import mongoose from 'mongoose';
import { FileAssetSchema } from './User.js';
import { INTERNSHIP_CATEGORIES, OPPORTUNITY_STATUSES, WORK_MODES } from '../utils/constants.js';

const internshipSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Internship title is required'],
      trim: true,
      maxlength: 160
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 140,
      index: true
    },
    companyLogo: {
      type: FileAssetSchema,
      default: () => ({})
    },
    companyLogoUrl: {
      type: String,
      trim: true,
      default: ''
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    requiredSkills: {
      type: [String],
      default: [],
      index: true
    },
    eligibility: {
      minCgpa: { type: Number, min: 0, max: 10, default: 0 },
      eligibleDepartments: { type: [String], default: [] },
      eligibleGraduationYears: { type: [Number], default: [] },
      notes: { type: String, trim: true, default: '' }
    },
    category: {
      type: String,
      enum: INTERNSHIP_CATEGORIES,
      required: true,
      index: true
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      index: true
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      required: true,
      index: true
    },
    isPaid: {
      type: Boolean,
      default: true,
      index: true
    },
    stipend: {
      amount: { type: Number, min: 0, default: 0 },
      currency: { type: String, default: 'INR' },
      period: {
        type: String,
        enum: ['Month', 'Week', 'Lump Sum', 'Unpaid'],
        default: 'Month'
      }
    },
    duration: {
      type: String,
      required: [true, 'Duration is required'],
      trim: true
    },
    durationMonths: {
      type: Number,
      min: 1,
      max: 24,
      default: 3
    },
    openings: {
      type: Number,
      required: true,
      min: 1,
      default: 1
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
      index: true
    },
    startDate: {
      type: Date,
      required: [true, 'Internship start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'Internship end date is required']
    },
    contactInfo: {
      name: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' }
    },
    postedDate: {
      type: Date,
      default: Date.now,
      index: true
    },
    status: {
      type: String,
      enum: OPPORTUNITY_STATUSES,
      default: 'Open',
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

internshipSchema.index({
  title: 'text',
  companyName: 'text',
  location: 'text',
  requiredSkills: 'text',
  description: 'text'
});

internshipSchema.pre('validate', function validateDates(next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate('endDate', 'Internship end date must be after start date');
  }
  if (!this.isPaid) {
    this.stipend = { amount: 0, currency: this.stipend?.currency || 'INR', period: 'Unpaid' };
  }
  next();
});

export default mongoose.model('Internship', internshipSchema);
