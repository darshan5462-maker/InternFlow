import mongoose from 'mongoose';
import { FileAssetSchema } from './User.js';

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    fieldOfStudy: { type: String, required: true, trim: true },
    startYear: { type: Number, required: true, min: 1990, max: 2040 },
    endYear: { type: Number, min: 1990, max: 2045 },
    grade: { type: String, trim: true, default: '' },
    isCurrent: { type: Boolean, default: false }
  },
  { _id: true }
);

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate'
    }
  },
  { _id: true }
);

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    university: { type: String, trim: true, default: '' },
    degree: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '', index: true },
    enrollmentNumber: { type: String, trim: true, default: '' },
    graduationYear: { type: Number, min: 2020, max: 2035, index: true },
    cgpa: { type: Number, min: 0, max: 10, default: 0 },
    education: { type: [educationSchema], default: [] },
    skills: { type: [skillSchema], default: [] },
    resume: {
      type: new mongoose.Schema(
        {
          ...FileAssetSchema.obj,
          uploadedAt: { type: Date }
        },
        { _id: false }
      ),
      default: () => ({})
    },
    links: {
      github: { type: String, trim: true, default: '' },
      linkedin: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' }
    },
    profileCompletion: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  {
    timestamps: true
  }
);

studentProfileSchema.pre('save', function computeCompletion(next) {
  let score = 0;
  if (this.phone) score += 10;
  if (this.location) score += 10;
  if (this.bio) score += 10;
  if (this.university && this.degree && this.department) score += 20;
  if (this.graduationYear && this.cgpa > 0) score += 15;
  if (this.education && this.education.length > 0) score += 10;
  if (this.skills && this.skills.length > 0) score += 10;
  if (this.resume && (this.resume.url || this.resume.localPath)) score += 15;
  this.profileCompletion = Math.min(100, score);
  next();
});

export default mongoose.model('StudentProfile', studentProfileSchema);
