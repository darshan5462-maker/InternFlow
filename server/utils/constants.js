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
  Applied: ['Under Review', 'Shortlisted', 'Rejected', 'Withdrawn'],
  'Under Review': ['Shortlisted', 'Interview Scheduled', 'Rejected', 'Withdrawn'],
  Shortlisted: ['Interview Scheduled', 'Selected', 'Rejected', 'Withdrawn'],
  'Interview Scheduled': ['Interview Completed', 'Shortlisted', 'Rejected', 'Withdrawn'],
  'Interview Completed': ['Interview Scheduled', 'Selected', 'Rejected', 'Withdrawn'],
  Selected: ['Offer Released', 'Rejected', 'Withdrawn'],
  'Offer Released': ['Offer Accepted', 'Offer Rejected', 'Rejected'],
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

export const INTERNSHIP_LIFECYCLE_STATUSES = [
  'Not Started',
  'Ongoing',
  'Completed',
  'Completion Pending Verification',
  'Verified',
  'Cancelled'
];

export const VALID_LIFECYCLE_TRANSITIONS = {
  'Not Started': ['Ongoing', 'Cancelled'],
  Ongoing: ['Completed', 'Completion Pending Verification', 'Cancelled'],
  Completed: ['Completion Pending Verification', 'Verified', 'Cancelled'],
  'Completion Pending Verification': ['Verified', 'Completed', 'Cancelled'],
  Verified: [],
  Cancelled: []
};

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
export const OFFER_STATUSES = ['Released', 'Accepted', 'Rejected', 'Expired', 'Withdrawn'];
export const COMPLETION_VERIFICATION_STATUSES = ['Pending', 'Approved', 'Rejected'];
