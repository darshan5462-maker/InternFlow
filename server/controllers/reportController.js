import Application from '../models/Application.js';
import Internship from '../models/Internship.js';
import StudentProfile from '../models/StudentProfile.js';
import Offer from '../models/Offer.js';
import CompletionRecord from '../models/CompletionRecord.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { generateCsv } from '../services/csvService.js';
import { logActivity } from '../services/activityLogService.js';

export const getReportsOverview = asyncHandler(async (_req, res) => {
  const [applications, internships, profiles, offers, completions] = await Promise.all([
    Application.find()
      .populate('internship', 'category workMode isPaid stipend companyName')
      .populate('student', 'name email'),
    Internship.find({ status: { $ne: 'Archived' } }),
    StudentProfile.find(),
    Offer.find(),
    CompletionRecord.find()
  ]);

  const categoryMap = new Map();
  const workModeMap = new Map();
  for (const app of applications) {
    const cat = app.internship?.category || 'Other';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    const mode = app.internship?.workMode || 'Unknown';
    workModeMap.set(mode, (workModeMap.get(mode) || 0) + 1);
  }

  const deptMap = new Map();
  for (const p of profiles) {
    const dept = p.department || 'Unspecified';
    deptMap.set(dept, (deptMap.get(dept) || 0) + 1);
  }

  const paidInternships = internships.filter((i) => i.isPaid);
  const avgStipend =
    paidInternships.length > 0
      ? Math.round(
          paidInternships.reduce((sum, i) => sum + (i.stipend?.amount || 0), 0) /
            paidInternships.length
        )
      : 0;

  return sendSuccess(res, 200, 'Reports overview generated', {
    summary: {
      totalApplications: applications.length,
      totalOffers: offers.length,
      acceptedOffers: offers.filter((o) => o.status === 'Accepted').length,
      verifiedCompletions: completions.filter((c) => c.verificationStatus === 'Approved').length,
      averagePaidStipend: avgStipend
    },
    applicationsByCategory: Array.from(categoryMap.entries()).map(([name, value]) => ({
      name,
      value
    })),
    applicationsByWorkMode: Array.from(workModeMap.entries()).map(([name, value]) => ({
      name,
      value
    })),
    studentsByDepartment: Array.from(deptMap.entries()).map(([name, value]) => ({
      name,
      value
    }))
  });
});

export const exportApplicationsCsv = asyncHandler(async (req, res) => {
  const { status, internshipId, from, to } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (internshipId) filter.internship = internshipId;
  if (from || to) {
    filter.submittedAt = {};
    if (from) filter.submittedAt.$gte = new Date(from);
    if (to) filter.submittedAt.$lte = new Date(to);
  }

  const applications = await Application.find(filter)
    .populate('student', 'name email')
    .populate('internship', 'title companyName category location workMode stipend')
    .sort({ submittedAt: -1 });

  const profiles = await StudentProfile.find({
    user: { $in: applications.map((a) => a.student?._id).filter(Boolean) }
  });
  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

  const headers = [
    { key: 'applicationId', label: 'Application ID' },
    { key: 'studentName', label: 'Student Name' },
    { key: 'studentEmail', label: 'Student Email' },
    { key: 'department', label: 'Department' },
    { key: 'cgpa', label: 'CGPA' },
    { key: 'graduationYear', label: 'Graduation Year' },
    { key: 'internshipTitle', label: 'Internship Role' },
    { key: 'companyName', label: 'Company' },
    { key: 'category', label: 'Category' },
    { key: 'workMode', label: 'Work Mode' },
    { key: 'location', label: 'Location' },
    { key: 'status', label: 'Application Status' },
    { key: 'submittedAt', label: 'Submitted Date' }
  ];

  const rows = applications.map((app) => {
    const profile = profileMap.get(String(app.student?._id));
    return {
      applicationId: String(app._id),
      studentName: app.student?.name || '',
      studentEmail: app.student?.email || '',
      department: profile?.department || '',
      cgpa: profile?.cgpa ?? '',
      graduationYear: profile?.graduationYear ?? '',
      internshipTitle: app.internship?.title || '',
      companyName: app.internship?.companyName || '',
      category: app.internship?.category || '',
      workMode: app.internship?.workMode || '',
      location: app.internship?.location || '',
      status: app.status,
      submittedAt: app.submittedAt ? new Date(app.submittedAt).toISOString().slice(0, 10) : ''
    };
  });

  const csv = generateCsv(headers, rows);

  await logActivity({
    actor: req.user._id,
    action: 'REPORT_EXPORTED_CSV',
    entityType: 'Application',
    summary: `Exported ${rows.length} application records to CSV`,
    ipAddress: req.ip
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="internship-applications-${new Date().toISOString().slice(0, 10)}.csv"`
  );
  return res.status(200).send(csv);
});
