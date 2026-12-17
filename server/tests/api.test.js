import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_integration_suite_2026';
process.env.CLIENT_URL = 'http://localhost:5173';

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');
const { default: Internship } = await import('../models/Internship.js');

const TEST_DB_DIR = path.resolve(process.cwd(), 'tmp_test_mongo');
const TEST_PORT = 27019;
let mongodProc = null;

const startTempMongod = async () => {
  await fs.rm(TEST_DB_DIR, { recursive: true, force: true });
  await fs.mkdir(TEST_DB_DIR, { recursive: true });

  mongodProc = spawn(
    'mongod',
    ['--dbpath', TEST_DB_DIR, '--port', String(TEST_PORT), '--bind_ip', '127.0.0.1'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('mongod start timeout')), 15000);
    mongodProc.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Waiting for connections')) {
        clearTimeout(timeout);
        resolve();
      }
    });
    mongodProc.on('error', (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });
};

const minimalPdfBuffer = Buffer.from(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

let adminToken;
let student1Token;
let student2Token;
let student1Id;
let openInternshipId;
let expiredInternshipId;
let applicationId;
let interviewId;
let offerId;
let progressId;
let completionId;

before(async () => {
  await startTempMongod();
  await mongoose.connect(`mongodb://127.0.0.1:${TEST_PORT}/internship_manager_test`);

  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('AdminPass123!', salt);
  await User.create({
    name: 'Test Admin',
    email: 'admin@test.edu',
    passwordHash: adminHash,
    role: 'admin'
  });
});

after(async () => {
  await mongoose.disconnect();
  if (mongodProc) {
    mongodProc.kill();
    await new Promise((r) => setTimeout(r, 800));
  }
  await fs.rm(TEST_DB_DIR, { recursive: true, force: true });
});

test('1. Auth: Student registration, duplicate prevention, and login (student & admin)', async () => {
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Student One',
    email: 'student1@test.edu',
    password: 'Password123',
    university: 'NIT',
    degree: 'B.Tech',
    department: 'Computer Science',
    graduationYear: 2026
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.body.data.user.role, 'student');
  student1Token = regRes.body.data.token;
  student1Id = regRes.body.data.user._id;

  const reg2Res = await request(app).post('/api/auth/register').send({
    name: 'Student Two',
    email: 'student2@test.edu',
    password: 'Password123',
    university: 'NIT',
    degree: 'B.Tech',
    department: 'Mechanical',
    graduationYear: 2026
  });
  assert.equal(reg2Res.status, 201);
  student2Token = reg2Res.body.data.token;

  const dupReg = await request(app).post('/api/auth/register').send({
    name: 'Dup',
    email: 'student1@test.edu',
    password: 'Password123'
  });
  assert.equal(dupReg.status, 409);

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.edu',
    password: 'AdminPass123!'
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.body.data.token;

  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.edu',
    password: 'WrongPassword'
  });
  assert.equal(badLogin.status, 401);
});

test('2. RBAC & Profile: Student cannot access admin routes; student updates profile & uploads PDF resume', async () => {
  const forbidden = await request(app)
    .get('/api/analytics/admin')
    .set('Authorization', `Bearer ${student1Token}`);
  assert.equal(forbidden.status, 403);

  const profileUpdate = await request(app)
    .put('/api/students/me/profile')
    .set('Authorization', `Bearer ${student1Token}`)
    .send({
      cgpa: 8.8,
      department: 'Computer Science',
      graduationYear: 2026,
      skills: [{ name: 'React', level: 'Advanced' }, { name: 'Node.js', level: 'Advanced' }]
    });
  assert.equal(profileUpdate.status, 200);
  assert.equal(profileUpdate.body.data.profile.cgpa, 8.8);

  const invalidFile = await request(app)
    .post('/api/students/me/resume')
    .set('Authorization', `Bearer ${student1Token}`)
    .attach('resume', Buffer.from('not a pdf'), {
      filename: 'bad.txt',
      contentType: 'text/plain'
    });
  assert.equal(invalidFile.status, 400);

  const resumeUpload = await request(app)
    .post('/api/students/me/resume')
    .set('Authorization', `Bearer ${student1Token}`)
    .attach('resume', minimalPdfBuffer, {
      filename: 'student1-resume.pdf',
      contentType: 'application/pdf'
    });
  assert.equal(resumeUpload.status, 200);
  assert.ok(resumeUpload.body.data.resume.url.includes('/api/files/private/resumes/'));

  // Student 2 must NOT be able to download Student 1's private resume
  const crossStudentFile = await request(app)
    .get(resumeUpload.body.data.resume.url)
    .set('Authorization', `Bearer ${student2Token}`);
  assert.equal(crossStudentFile.status, 403);

  // Admin CAN view Student 1's resume
  const adminFile = await request(app)
    .get(resumeUpload.body.data.resume.url)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminFile.status, 200);
});

test('3. Internships: Admin creates & edits internships; expired internships auto-close', async () => {
  const futureDeadline = new Date(Date.now() + 15 * 86400000).toISOString();
  const startDate = new Date(Date.now() + 20 * 86400000).toISOString();
  const endDate = new Date(Date.now() + 110 * 86400000).toISOString();

  const createRes = await request(app)
    .post('/api/internships')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'MERN Engineering Intern',
      companyName: 'TestCorp',
      description: 'Build production MERN applications with automated tests and CI pipelines.',
      requiredSkills: ['React', 'Node.js'],
      category: 'Software Engineering',
      location: 'Bengaluru',
      workMode: 'Hybrid',
      isPaid: true,
      stipend: { amount: 25000, currency: 'INR', period: 'Month' },
      duration: '3 Months',
      openings: 3,
      deadline: futureDeadline,
      startDate,
      endDate,
      eligibility: { minCgpa: 8.0, eligibleDepartments: ['Computer Science'] }
    });
  assert.equal(createRes.status, 201);
  openInternshipId = createRes.body.data._id;

  const editRes = await request(app)
    .put(`/api/internships/${openInternshipId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ openings: 5 });
  assert.equal(editRes.status, 200);
  assert.equal(editRes.body.data.openings, 5);

  // Create an expired internship marked Open and verify auto-close
  const expired = await Internship.create({
    title: 'Expired Role',
    companyName: 'OldCorp',
    description: 'This opportunity has already passed its application deadline.',
    requiredSkills: ['Java'],
    category: 'Software Engineering',
    location: 'Remote',
    workMode: 'Remote',
    isPaid: false,
    duration: '2 Months',
    openings: 1,
    deadline: new Date(Date.now() - 2 * 86400000),
    startDate: new Date(Date.now() + 5 * 86400000),
    endDate: new Date(Date.now() + 65 * 86400000),
    status: 'Open',
    createdBy: (await User.findOne({ role: 'admin' }))._id
  });
  expiredInternshipId = String(expired._id);

  const listRes = await request(app).get('/api/internships?status=Closed');
  assert.equal(listRes.status, 200);
  assert.ok(listRes.body.data.some((i) => i._id === expiredInternshipId && i.status === 'Closed'));
});

test('4. Applications: Apply, prevent duplicate, enforce eligibility & deadline, status transitions', async () => {
  // Student 2 (Mechanical, no resume) cannot apply
  const missingResume = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${student2Token}`)
    .send({ internshipId: openInternshipId });
  assert.equal(missingResume.status, 400);

  // Student 1 cannot apply to expired internship
  const applyExpired = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${student1Token}`)
    .send({ internshipId: expiredInternshipId });
  assert.equal(applyExpired.status, 400);

  // Student 1 applies cleanly
  const applyRes = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${student1Token}`)
    .send({ internshipId: openInternshipId, coverLetter: 'Excited to contribute!' });
  assert.equal(applyRes.status, 201);
  applicationId = applyRes.body.data._id;

  // Duplicate application blocked
  const dupApply = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${student1Token}`)
    .send({ internshipId: openInternshipId });
  assert.equal(dupApply.status, 409);

  // Invalid transition: Applied -> Offer Accepted directly should fail
  const invalidTrans = await request(app)
    .patch(`/api/applications/${applicationId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Offer Accepted' });
  assert.equal(invalidTrans.status, 400);

  // Valid transition: Applied -> Shortlisted
  const validTrans = await request(app)
    .patch(`/api/applications/${applicationId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Shortlisted', note: 'Strong MERN resume' });
  assert.equal(validTrans.status, 200);
  assert.equal(validTrans.body.data.status, 'Shortlisted');
});

test('5. Interviews: Schedule, prevent past date, prevent conflict, student notes & admin result', async () => {
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const pastRes = await request(app)
    .post('/api/interviews')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      applicationId,
      round: 'Tech Round',
      scheduledDate: yesterday,
      scheduledTime: '11:00',
      durationMinutes: 45,
      mode: 'Online',
      meetingLinkOrLocation: 'https://meet.google.com/abc',
      interviewerName: 'Alice Lead'
    });
  assert.equal(pastRes.status, 400);

  const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const schedRes = await request(app)
    .post('/api/interviews')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      applicationId,
      round: 'Technical Round 1',
      scheduledDate: tomorrow,
      scheduledTime: '11:00',
      durationMinutes: 60,
      mode: 'Online',
      meetingLinkOrLocation: 'https://meet.google.com/tech1',
      interviewerName: 'Alice Lead'
    });
  assert.equal(schedRes.status, 201);
  interviewId = schedRes.body.data._id;

  // Overlapping slot for same student should return 409 Conflict
  const conflictRes = await request(app)
    .post('/api/interviews')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      applicationId,
      round: 'HR Round',
      scheduledDate: tomorrow,
      scheduledTime: '11:30',
      durationMinutes: 30,
      mode: 'Online',
      meetingLinkOrLocation: 'https://meet.google.com/hr',
      interviewerName: 'Bob HR'
    });
  assert.equal(conflictRes.status, 409);

  // Student saves notes
  const notesRes = await request(app)
    .patch(`/api/interviews/${interviewId}/notes`)
    .set('Authorization', `Bearer ${student1Token}`)
    .send({ studentNotes: 'Prepared system design diagrams.' });
  assert.equal(notesRes.status, 200);

  // Admin completes interview
  const completeIv = await request(app)
    .patch(`/api/interviews/${interviewId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Completed', result: 'Passed', adminFeedback: 'Great answers' });
  assert.equal(completeIv.status, 200);
});

test('6. Offers, Progress, Completion Submission, Admin Verification & CSV Export', async () => {
  // Move application to Selected
  const selRes = await request(app)
    .patch(`/api/applications/${applicationId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Selected', note: 'Cleared final round' });
  assert.equal(selRes.status, 200);

  // Admin releases offer with PDF letter
  const offerRes = await request(app)
    .post('/api/offers')
    .set('Authorization', `Bearer ${adminToken}`)
    .field('applicationId', applicationId)
    .field('stipendAmount', '25000')
    .field('stipendPeriod', 'Month')
    .field('duration', '3 Months')
    .field('joiningDate', new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10))
    .field('expirationDate', new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10))
    .attach('offerLetter', minimalPdfBuffer, {
      filename: 'offer.pdf',
      contentType: 'application/pdf'
    });
  assert.equal(offerRes.status, 201);
  offerId = offerRes.body.data._id;

  // Student accepts offer -> creates InternshipProgress
  const acceptRes = await request(app)
    .patch(`/api/offers/${offerId}/respond`)
    .set('Authorization', `Bearer ${student1Token}`)
    .send({ decision: 'Accepted', responseNote: 'Delighted to join!' });
  assert.equal(acceptRes.status, 200);
  progressId = acceptRes.body.data.progress._id;

  // Early completion blocked until admin approves
  const earlyBlocked = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${student1Token}`)
    .field('progressId', progressId)
    .field('startDate', new Date().toISOString().slice(0, 10))
    .field('endDate', new Date().toISOString().slice(0, 10))
    .field('companySupervisor', 'Lead Mentor')
    .field('completionDescription', 'Delivered the full MERN stack analytics dashboard.')
    .field('skillsLearned', 'React,Node.js')
    .attach('certificate', minimalPdfBuffer, {
      filename: 'cert.pdf',
      contentType: 'application/pdf'
    });
  assert.equal(earlyBlocked.status, 400);

  // Admin approves early completion & marks Ongoing
  const approveEarly = await request(app)
    .patch(`/api/progress/${progressId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ lifecycleStatus: 'Ongoing', earlyCompletionApproved: true });
  assert.equal(approveEarly.status, 200);

  // Now student submits completion
  const compRes = await request(app)
    .post('/api/completions')
    .set('Authorization', `Bearer ${student1Token}`)
    .field('progressId', progressId)
    .field('startDate', new Date().toISOString().slice(0, 10))
    .field('endDate', new Date().toISOString().slice(0, 10))
    .field('companySupervisor', 'Lead Mentor')
    .field('completionDescription', 'Delivered the full MERN stack analytics dashboard.')
    .field('skillsLearned', 'React,Node.js')
    .attach('certificate', minimalPdfBuffer, {
      filename: 'cert.pdf',
      contentType: 'application/pdf'
    });
  assert.equal(compRes.status, 201);
  completionId = compRes.body.data._id;

  // Admin verifies completion
  const verifyRes = await request(app)
    .patch(`/api/completions/${completionId}/verify`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ verificationStatus: 'Approved', adminRemarks: 'Verified!' });
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.body.data.verificationStatus, 'Approved');

  // Admin exports CSV
  const csvRes = await request(app)
    .get('/api/reports/applications/csv')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.text.includes('Student Name,Student Email'));
  assert.ok(csvRes.text.includes('student1@test.edu'));

  // Student notifications received
  const notifRes = await request(app)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${student1Token}`);
  assert.equal(notifRes.status, 200);
  assert.ok(notifRes.body.data.notifications.length >= 3);
  assert.ok(student1Id);
});
