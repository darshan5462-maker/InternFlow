import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Award,
  Camera,
  ExternalLink,
  FileText,
  GraduationCap,
  Plus,
  Save,
  Trash2,
  Upload
} from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, getErrorMessage, getInitials } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';

export default function StudentProfilePage() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    location: '',
    bio: '',
    university: '',
    degree: '',
    department: '',
    enrollmentNumber: '',
    graduationYear: 2026,
    cgpa: 0,
    links: { github: '', linkedin: '', portfolio: '' },
    education: [],
    skills: []
  });

  const [resume, setResume] = useState(null);
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [verifiedCompletions, setVerifiedCompletions] = useState([]);
  const [newSkill, setNewSkill] = useState({ name: '', level: 'Intermediate' });

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/students/me/profile');
      const { user: u, profile: p, verifiedCompletions: vc } = data.data;
      setForm({
        name: u?.name || '',
        phone: p?.phone || '',
        location: p?.location || '',
        bio: p?.bio || '',
        university: p?.university || '',
        degree: p?.degree || '',
        department: p?.department || '',
        enrollmentNumber: p?.enrollmentNumber || '',
        graduationYear: p?.graduationYear || 2026,
        cgpa: p?.cgpa || 0,
        links: {
          github: p?.links?.github || '',
          linkedin: p?.links?.linkedin || '',
          portfolio: p?.links?.portfolio || ''
        },
        education: p?.education || [],
        skills: p?.skills || []
      });
      setResume(p?.resume || null);
      setProfileCompletion(p?.profileCompletion || 0);
      setVerifiedCompletions(vc || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    setUploadingAvatar(true);
    try {
      await api.post('/users/me/avatar', fd);
      await refreshUser();
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleResumeChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('resume', file);
    setUploadingResume(true);
    try {
      const { data } = await api.post('/students/me/resume', fd);
      setResume(data.data.resume);
      setProfileCompletion(data.data.profile.profileCompletion);
      await refreshUser();
      toast.success('Resume uploaded successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingResume(false);
    }
  };

  const addSkill = () => {
    if (!newSkill.name.trim()) return;
    if (form.skills.some((s) => s.name.toLowerCase() === newSkill.name.trim().toLowerCase())) {
      toast.error('Skill already added');
      return;
    }
    setForm((prev) => ({
      ...prev,
      skills: [...prev.skills, { name: newSkill.name.trim(), level: newSkill.level }]
    }));
    setNewSkill({ name: '', level: 'Intermediate' });
  };

  const removeSkill = (idx) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== idx)
    }));
  };

  const addEducation = () => {
    setForm((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          institution: '',
          degree: '',
          fieldOfStudy: '',
          startYear: 2022,
          endYear: 2026,
          grade: '',
          isCurrent: false
        }
      ]
    }));
  };

  const updateEducation = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeEducation = (idx) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== idx)
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        graduationYear: Number(form.graduationYear) || undefined,
        cgpa: Number(form.cgpa) || 0
      };
      const { data } = await api.put('/students/me/profile', payload);
      setProfileCompletion(data.data.profile.profileCompletion);
      await refreshUser();
      toast.success('Profile saved successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card p-10 text-center text-slate-500">Loading profile...</div>;
  }

  const avatarUrl = getFileUrl(user?.avatar);
  const resumeUrl = getFileUrl(resume);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Student Profile</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Keep your resume, qualifications, and skills up to date for internship eligibility.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Profile Completion</p>
            <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
              {profileCompletion}%
            </p>
          </div>
          <div className="w-28 h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
        </div>
      </div>

      {/* Avatar & Resume Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 flex items-center gap-5">
          <div className="relative">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.name}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-600 text-white text-xl font-bold flex items-center justify-center">
                {getInitials(user?.name)}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 p-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow cursor-pointer hover:bg-slate-50">
              <Camera className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
                disabled={uploadingAvatar}
              />
            </label>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
            <p className="text-xs text-slate-400 mt-1">
              {uploadingAvatar ? 'Uploading photo...' : 'Click the camera icon to update picture (Max 2MB)'}
            </p>
          </div>
        </div>

        <div className="card p-6 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Resume (PDF)</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {resume?.originalName
                    ? `${resume.originalName} • Uploaded ${formatDate(resume.uploadedAt)}`
                    : 'Required before applying to internships (Max 5MB PDF)'}
                </p>
              </div>
            </div>
            {resumeUrl && (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                View PDF
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <label className="btn-primary w-full sm:w-auto self-start cursor-pointer">
            <Upload className="w-4 h-4" />
            {uploadingResume
              ? 'Uploading Resume...'
              : resume?.originalName
              ? 'Replace PDF Resume'
              : 'Upload PDF Resume'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={handleResumeChange}
              disabled={uploadingResume}
            />
          </label>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="card p-6 space-y-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Personal &amp; Academic Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Phone</label>
              <input
                type="text"
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Location</label>
              <input
                type="text"
                className="input-field"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">University / Institute</label>
              <input
                type="text"
                className="input-field"
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Degree</label>
              <input
                type="text"
                className="input-field"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Department</label>
              <input
                type="text"
                className="input-field"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Enrollment Number</label>
              <input
                type="text"
                className="input-field"
                value={form.enrollmentNumber}
                onChange={(e) => setForm({ ...form, enrollmentNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Graduation Year</label>
              <input
                type="number"
                className="input-field"
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Current CGPA (0 - 10)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                className="input-field"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Bio / Career Summary</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">GitHub URL</label>
              <input
                type="url"
                placeholder="https://github.com/username"
                className="input-field"
                value={form.links.github}
                onChange={(e) =>
                  setForm({ ...form, links: { ...form.links, github: e.target.value } })
                }
              />
            </div>
            <div>
              <label className="label-text">LinkedIn URL</label>
              <input
                type="url"
                placeholder="https://linkedin.com/in/username"
                className="input-field"
                value={form.links.linkedin}
                onChange={(e) =>
                  setForm({ ...form, links: { ...form.links, linkedin: e.target.value } })
                }
              />
            </div>
            <div>
              <label className="label-text">Portfolio Website</label>
              <input
                type="url"
                placeholder="https://portfolio.dev"
                className="input-field"
                value={form.links.portfolio}
                onChange={(e) =>
                  setForm({ ...form, links: { ...form.links, portfolio: e.target.value } })
                }
              />
            </div>
          </div>
        </div>

        {/* Technical Skills */}
        <div className="card p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Technical Skills
          </h3>
          <div className="flex flex-wrap gap-2">
            {form.skills.map((skill, idx) => (
              <span
                key={`${skill.name}-${idx}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium border border-indigo-200 dark:border-indigo-800"
              >
                {skill.name}
                <span className="text-[10px] opacity-75">({skill.level})</span>
                <button
                  type="button"
                  onClick={() => removeSkill(idx)}
                  className="hover:text-red-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
            <input
              type="text"
              placeholder="Add skill (e.g., React, Python)"
              className="input-field"
              value={newSkill.name}
              onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
            />
            <select
              className="input-field sm:w-44"
              value={newSkill.level}
              onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value })}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button type="button" onClick={addSkill} className="btn-secondary shrink-0">
              <Plus className="w-4 h-4" />
              Add Skill
            </button>
          </div>
        </div>

        {/* Educational Qualifications */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Educational Qualifications
              </h3>
            </div>
            <button type="button" onClick={addEducation} className="btn-secondary text-xs">
              <Plus className="w-4 h-4" />
              Add Qualification
            </button>
          </div>

          {form.education.length === 0 ? (
            <p className="text-sm text-slate-500">No educational qualifications added yet.</p>
          ) : (
            <div className="space-y-4">
              {form.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 relative"
                >
                  <input
                    type="text"
                    placeholder="Institution"
                    required
                    className="input-field"
                    value={edu.institution}
                    onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Degree (e.g., B.Tech)"
                    required
                    className="input-field"
                    value={edu.degree}
                    onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Field of Study"
                    required
                    className="input-field"
                    value={edu.fieldOfStudy}
                    onChange={(e) => updateEducation(idx, 'fieldOfStudy', e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Start Year"
                    required
                    className="input-field"
                    value={edu.startYear}
                    onChange={(e) => updateEducation(idx, 'startYear', Number(e.target.value))}
                  />
                  <input
                    type="number"
                    placeholder="End Year"
                    className="input-field"
                    value={edu.endYear || ''}
                    onChange={(e) => updateEducation(idx, 'endYear', Number(e.target.value))}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Grade / CGPA"
                      className="input-field"
                      value={edu.grade || ''}
                      onChange={(e) => updateEducation(idx, 'grade', e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => removeEducation(idx)}
                      className="p-2.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6">
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save All Changes'}
          </button>
        </div>
      </form>

      {/* Verified Certificates */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Verified Completion Certificates
          </h3>
        </div>
        {verifiedCompletions.length === 0 ? (
          <p className="text-sm text-slate-500">
            Verified internship completion certificates will appear here once approved by an admin.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {verifiedCompletions.map((vc) => (
              <div
                key={vc._id}
                className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {vc.internship?.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {vc.internship?.companyName} • Verified {formatDate(vc.verifiedAt)}
                  </p>
                  <StatusBadge status="Verified" className="mt-2" />
                </div>
                {vc.certificate?.url && (
                  <a
                    href={getFileUrl(vc.certificate)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs shrink-0"
                  >
                    View Certificate
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
