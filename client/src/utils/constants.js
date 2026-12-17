export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Offer Released',
  'Offer Accepted',
  'Offer Rejected',
  'Rejected',
  'Withdrawn'
];

export const VALID_APPLICATION_TRANSITIONS = {
  Applied: ['Under Review', 'Shortlisted', 'Rejected'],
  'Under Review': ['Shortlisted', 'Interview Scheduled', 'Rejected'],
  Shortlisted: ['Interview Scheduled', 'Selected', 'Rejected'],
  'Interview Scheduled': ['Interview Completed', 'Shortlisted', 'Rejected'],
  'Interview Completed': ['Interview Scheduled', 'Selected', 'Rejected'],
  Selected: ['Offer Released', 'Rejected'],
  'Offer Released': ['Rejected'],
  'Offer Accepted': [],
  'Offer Rejected': [],
  Rejected: [],
  Withdrawn: []
};

export const WITHDRAWABLE_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected'
];

export const INTERNSHIP_CATEGORIES = [
  'Software Engineering',
  'Data Science & AI',
  'Web & Mobile Development',
  'Cloud & DevOps',
  'Cybersecurity',
  'UI/UX Design',
  'Product Management',
  'Embedded & IoT',
  'Business & Analytics',
  'Other'
];

export const WORK_MODES = ['Remote', 'On-site', 'Hybrid'];
export const OPPORTUNITY_STATUSES = ['Open', 'Closed', 'Archived', 'Draft'];
export const INTERVIEW_MODES = ['Online', 'In-Person', 'Phone'];
export const INTERVIEW_STATUSES = ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'];
export const INTERVIEW_RESULTS = ['Pending', 'Passed', 'Failed', 'On Hold'];
export const LIFECYCLE_STATUSES = [
  'Not Started',
  'Ongoing',
  'Completed',
  'Completion Pending Verification',
  'Verified',
  'Cancelled'
];

export const CHART_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#ef4444',
  '#64748b'
];
