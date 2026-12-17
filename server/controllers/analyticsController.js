import User from '../models/User.js';
import Internship from '../models/Internship.js';
import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import Offer from '../models/Offer.js';
import InternshipProgress from '../models/InternshipProgress.js';
import CompletionRecord from '../models/CompletionRecord.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import StudentProfile from '../models/StudentProfile.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  closeExpiredInternships,
  syncExpiredOffers
} from '../services/internshipLifecycleService.js';
import { checkStudentEligibility } from './internshipController.js';

const getLast6MonthsLabels = () => {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    months.push({ key, label, count: 0 });
  }
  return months;
};

export const getStudentDashboard = asyncHandler(async (req, res) => {
  await Promise.all([closeExpiredInternships(), syncExpiredOffers()]);

  const studentId = req.user._id;
  const now = new Date();

  const [
    applications,
    upcomingInterviews,
    offers,
    progressRecords,
    notifications,
    unreadCount,
    profile,
    openInternships
  ] = await Promise.all([
    Application.find({ student: studentId })
      .populate('internship', 'title companyName location workMode stipend deadline status')
      .sort({ submittedAt: -1 }),
    Interview.find({
      student: studentId,
      status: { $in: ['Scheduled', 'Rescheduled'] },
      startDateTime: { $gte: now }
    })
      .populate('internship', 'title companyName')
      .sort({ startDateTime: 1 })
      .limit(5),
    Offer.find({ student: studentId }),
    InternshipProgress.find({ student: studentId }),
    Notification.find({ recipient: studentId }).sort({ createdAt: -1 }).limit(6),
    Notification.countDocuments({ recipient: studentId, isRead: false }),
    StudentProfile.findOne({ user: studentId }),
    Internship.find({ status: 'Open', deadline: { $gte: now } }).limit(30)
  ]);

  const statusCounts = {};
  const months = getLast6MonthsLabels();
  const monthMap = new Map(months.map((m) => [m.key, m]));

  for (const app of applications) {
    statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
    const d = new Date(app.submittedAt || app.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthMap.has(key)) {
      monthMap.get(key).count += 1;
    }
  }

  const appliedSet = new Set(applications.map((a) => String(a.internship?._id)));
  const studentSkills = new Set(
    (profile?.skills || []).map((s) => s.name.toLowerCase().trim())
  );

  const recommended = openInternships
    .filter((i) => !appliedSet.has(String(i._id)))
    .map((internship) => {
      const matchedSkills = (internship.requiredSkills || []).filter((sk) =>
        studentSkills.has(sk.toLowerCase().trim())
      );
      const eligibility = checkStudentEligibility(internship, profile);
      return {
        ...internship.toObject(),
        matchedSkills,
        matchScore: matchedSkills.length * 10 + (eligibility.eligible ? 5 : 0),
        eligibilityCheck: eligibility
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);

  const stats = {
    totalApplications: applications.length,
    underReview: statusCounts['Under Review'] || 0,
    shortlisted: statusCounts.Shortlisted || 0,
    upcomingInterviews: upcomingInterviews.length,
    offersReceived: offers.length,
    acceptedOffers: offers.filter((o) => o.status === 'Accepted').length,
    completedInternships: progressRecords.filter((p) =>
      ['Completed', 'Completion Pending Verification', 'Verified'].includes(
        p.lifecycleStatus
      )
    ).length
  };

  const statusChart = Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value
  }));

  return sendSuccess(res, 200, 'Student dashboard analytics fetched', {
    stats,
    profileCompletion: profile?.profileCompletion || 0,
    statusChart,
    monthlyActivity: months,
    recentApplications: applications.slice(0, 5),
    upcomingInterviews,
    latestNotifications: notifications,
    unreadNotifications: unreadCount,
    recommendedInternships: recommended
  });
});

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  await Promise.all([closeExpiredInternships(), syncExpiredOffers()]);

  const [
    totalStudents,
    totalInternships,
    openInternships,
    applications,
    scheduledInterviews,
    offersReleased,
    completedInternships,
    pendingCompletions,
    pendingInterviewResults,
    recentActivities
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Internship.countDocuments({ status: { $ne: 'Archived' } }),
    Internship.countDocuments({ status: 'Open' }),
    Application.find().populate('internship', 'companyName category title'),
    Interview.countDocuments({
      status: { $in: ['Scheduled', 'Rescheduled'] },
      startDateTime: { $gte: new Date() }
    }),
    Offer.countDocuments({ status: { $in: ['Released', 'Accepted'] } }),
    InternshipProgress.countDocuments({
      lifecycleStatus: { $in: ['Completed', 'Completion Pending Verification', 'Verified'] }
    }),
    CompletionRecord.countDocuments({ verificationStatus: 'Pending' }),
    Interview.countDocuments({ status: 'Scheduled', startDateTime: { $lt: new Date() } }),
    ActivityLog.find().populate('actor', 'name role').sort({ createdAt: -1 }).limit(10)
  ]);

  const statusCounts = {};
  const companyMap = new Map();
  const months = getLast6MonthsLabels();
  const monthMap = new Map(months.map((m) => [m.key, m]));

  for (const app of applications) {
    statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;

    const company = app.internship?.companyName || 'Unknown';
    companyMap.set(company, (companyMap.get(company) || 0) + 1);

    const d = new Date(app.submittedAt || app.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthMap.has(key)) {
      monthMap.get(key).count += 1;
    }
  }

  const topCompanies = Array.from(companyMap.entries())
    .map(([company, applicationsCount]) => ({ company, applications: applicationsCount }))
    .sort((a, b) => b.applications - a.applications)
    .slice(0, 6);

  const statusDistribution = Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value
  }));

  const pendingApplications =
    (statusCounts.Applied || 0) + (statusCounts['Under Review'] || 0);

  return sendSuccess(res, 200, 'Admin dashboard analytics fetched', {
    stats: {
      totalStudents,
      totalInternships,
      openInternships,
      totalApplications: applications.length,
      pendingApplications,
      shortlistedStudents: statusCounts.Shortlisted || 0,
      scheduledInterviews,
      offersReleased,
      completedInternships
    },
    applicationTrends: months,
    statusDistribution,
    topCompanies,
    recentActivities,
    pendingTasks: {
      applicationsToReview: pendingApplications,
      completionsToVerify: pendingCompletions,
      interviewsToFinalize: pendingInterviewResults
    }
  });
});
