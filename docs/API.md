# REST API Documentation — Internship Application Manager

Base URL: `http://localhost:5000/api`

All authenticated routes require `Authorization: Bearer <JWT>`.
Responses follow a uniform envelope:
```json
{
  "success": true,
  "message": "Descriptive status message",
  "data": {},
  "meta": { "total": 20, "page": 1, "limit": 12, "totalPages": 2 }
}
```

## 1. Authentication (`/api/auth`)
- `POST /auth/register` — Register a student account (`name`, `email`, `password`, optional academic fields).
- `POST /auth/login` — Authenticate student or admin and return `{ token, user, profile }`.
- `GET /auth/me` — Get current authenticated user & student profile.
- `POST /auth/forgot-password` — Generate a 30-minute password reset token.
- `POST /auth/reset-password` — Reset password using `token` and `password`.
- `PUT /auth/change-password` — Change current user password (`currentPassword`, `newPassword`).

## 2. Users (`/api/users`)
- `PATCH /users/me` — Update display name and notification preferences.
- `POST /users/me/avatar` — Upload profile picture (`multipart/form-data`, `avatar`, JPG/PNG/WEBP <= 2MB).
- `GET /users` *(Admin)* — Paginated list of users.
- `PATCH /users/:id/toggle-status` *(Admin)* — Activate or deactivate a user account.

## 3. Students (`/api/students`)
- `GET /students/me/profile` *(Student)* — Fetch own profile and verified completion certificates.
- `PUT /students/me/profile` *(Student)* — Update personal, academic, education, skills, and social links.
- `POST /students/me/resume` *(Student)* — Upload PDF resume (`resume`, PDF <= 5MB).
- `GET /students` *(Admin)* — Search/filter registered students (`q`, `department`, `graduationYear`, `minCgpa`, `skill`).
- `GET /students/:id` *(Admin)* — View full student profile, applications, and completions.

## 4. Internships (`/api/internships`)
- `GET /internships` — List internships with search/filter (`q`, `category`, `workMode`, `isPaid`, `deadlineBefore`, `status`, `sortBy`, `page`, `limit`). Auto-closes expired postings.
- `GET /internships/recommended` *(Student)* — Skill-matched open internships.
- `GET /internships/:id` — Internship details + student eligibility check + applicant count.
- `POST /internships` *(Admin)* — Create internship posting (supports `companyLogo` upload).
- `PUT /internships/:id` *(Admin)* — Edit internship details.
- `DELETE /internships/:id` *(Admin)* — Archive (`?mode=archive`) or delete (`?mode=delete` if 0 applications).

## 5. Applications (`/api/applications`)
- `POST /applications` *(Student)* — Submit application (`internshipId`, `coverLetter`). Validates deadline, open status, resume presence, eligibility criteria, and compound uniqueness.
- `GET /applications` — List own applications (Student) or all applications (Admin).
- `GET /applications/:id` — Full application details with status history, interviews, offer, progress, and completion.
- `PATCH /applications/:id/status` *(Admin)* — Transition status using the enforced state machine.
- `PATCH /applications/:id/withdraw` *(Student)* — Withdraw application from permitted statuses; cancels active interviews.

## 6. Interviews (`/api/interviews`)
- `POST /interviews` *(Admin)* — Schedule interview. Prevents past slots and time overlaps for both student and interviewer (`409 Conflict`).
- `GET /interviews` — List own interviews (Student) or all interviews (Admin).
- `GET /interviews/:id` — View interview details.
- `PATCH /interviews/:id` *(Admin)* — Reschedule, cancel, or record feedback & result.
- `PATCH /interviews/:id/notes` *(Student)* — Save personal preparation/reflection notes.

## 7. Offers (`/api/offers`)
- `POST /offers` *(Admin)* — Release offer for a `Selected` application (supports PDF `offerLetter` upload).
- `GET /offers` — List own offers (Student) or all offers (Admin). Syncs expired offers automatically.
- `GET /offers/:id` — Offer details.
- `PATCH /offers/:id/respond` *(Student)* — Accept or reject offer before expiration; accepting initializes `InternshipProgress`.
- `PATCH /offers/:id/withdraw` *(Admin)* — Withdraw an unaccepted offer.
- `POST /offers/:id/offer-letter` *(Admin)* — Upload/replace offer letter PDF.

## 8. Internship Progress (`/api/progress`)
- `GET /progress` — List own internship progress (Student) or all (Admin).
- `GET /progress/:id` — Progress details.
- `PATCH /progress/:id` — Update lifecycle status / early completion approval (Admin) or add progress log (Student/Admin).
- `PATCH /progress/:id/milestones/:milestoneId` — Toggle milestone completion.

## 9. Completions (`/api/completions`)
- `POST /completions` *(Student)* — Submit completion summary + certificate file (`certificate`). Enforces end date unless early completion is admin-approved.
- `GET /completions` — List own completions (Student) or all completions (Admin).
- `GET /completions/:id` — View completion record.
- `PATCH /completions/:id/verify` *(Admin)* — Approve or reject completion record (`verificationStatus`, `adminRemarks`).

## 10. Notifications (`/api/notifications`)
- `GET /notifications` — List user notifications & `unreadCount`.
- `PATCH /notifications/:id/read` — Mark single notification read.
- `PATCH /notifications/read-all` — Mark all read.
- `DELETE /notifications/:id` — Delete notification.
- `POST /notifications/send` *(Admin)* — Broadcast to all students or targeted recipients.
- `GET /notifications/sent` *(Admin)* — List sent notifications.

## 11. Analytics & Reports (`/api/analytics`, `/api/reports`)
- `GET /analytics/student` *(Student)* — Student dashboard KPIs, charts, interviews, recommendations.
- `GET /analytics/admin` *(Admin)* — Admin dashboard KPIs, trends, top companies, pending tasks, activity logs.
- `GET /reports/overview` *(Admin)* — Category, work mode, department, and stipend analytics.
- `GET /reports/applications/csv` *(Admin)* — Download sanitized CSV export of filtered applications.

## 12. Protected Files (`/api/files`)
- `GET /files/public/:folder/:filename` — Serve public avatars & company logos.
- `GET /files/private/:folder/:filename` — Serve resumes, offer letters, and certificates with strict JWT + ownership/admin verification.
