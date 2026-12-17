import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const fileAssetSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    localPath: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
      index: true
    },
    avatar: {
      type: fileAssetSchema,
      default: () => ({})
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    passwordResetToken: {
      type: String,
      select: false
    },
    passwordResetExpires: {
      type: Date,
      select: false
    },
    notificationPreferences: {
      applicationAlerts: { type: Boolean, default: true },
      interviewReminders: { type: Boolean, default: true },
      offerAlerts: { type: Boolean, default: true },
      completionUpdates: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true }
    },
    lastLoginAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    return ret;
  }
});

export const FileAssetSchema = fileAssetSchema;
export default mongoose.model('User', userSchema);
