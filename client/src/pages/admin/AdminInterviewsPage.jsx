import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, Edit3, Plus, Search } from 'lucide-react';
import api from '../../services/api';
import {
  INTERVIEW_MODES,
  INTERVIEW_RESULTS,
  INTERVIEW_STATUSES
} from '../../utils/constants';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [eligibleApps, setEligibleApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    applicationId: '',
    round: 'Technical Round 1',
    scheduledDate: '',
    scheduledTime: '11:00',
    durationMinutes: 45,
    mode: 'Online',
    meetingLinkOrLocation: '',
    interviewerName: '',
    interviewerEmail: ''
  });

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      if (statusFilter) params.set('status', statusFilter);
      if (q) params.set('q', q);

      const [ivRes, appRes] = await Promise.all([
        api.get(`/interviews?${params.toString()}`),
        api.get('/applications?limit=100')
      ]);
      setInterviews(ivRes.data.data || []);
      const activeApps = (appRes.data.data || []).filter(
        (a) =>
          !['Rejected', 'Withdrawn', 'Offer Accepted', 'Offer Rejected'].includes(a.status)
      );
      setEligibleApps(activeApps);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const openSchedule = () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setScheduleForm({
      applicationId: eligibleApps[0]?._id || '',
      round: 'Technical Round 1',
      scheduledDate: tomorrow,
      scheduledTime: '11:00',
      durationMinutes: 45,
      mode: 'Online',
      meetingLinkOrLocation: 'https://meet.google.com/',
      interviewerName: '',
      interviewerEmail: ''
    });
    setScheduleOpen(true);
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/interviews', scheduleForm);
      toast.success('Interview scheduled successfully');
      setScheduleOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (iv) => {
    setEditTarget(iv);
    setEditForm({
      round: iv.round,
      scheduledDate: iv.scheduledDate ? iv.scheduledDate.slice(0, 10) : '',
      scheduledTime: iv.scheduledTime || '11:00',
      durationMinutes: iv.durationMinutes || 45,
      mode: iv.mode,
      meetingLinkOrLocation: iv.meetingLinkOrLocation,
      interviewerName: iv.interviewerName,
      status: iv.status,
      result: iv.result,
      adminFeedback: iv.adminFeedback || ''
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    try {
      await api.patch(`/interviews/${editTarget._id}`, editForm);
      toast.success('Interview updated');
      setEditTarget(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Interview Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Schedule, reschedule, cancel, and record results with automatic conflict detection.
          </p>
        </div>
        <button
          type="button"
          onClick={openSchedule}
          disabled={eligibleApps.length === 0}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Schedule Interview
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadData();
        }}
        className="card p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student, company, round, or interviewer..."
            className="input-field pl-10"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className="input-field sm:w-44"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          {INTERVIEW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-secondary">
          Search
        </button>
      </form>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews found"
          description="Schedule an interview for a shortlisted candidate."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Candidate &amp; Role</th>
                  <th className="px-5 py-3.5">Round &amp; Schedule</th>
                  <th className="px-5 py-3.5">Interviewer &amp; Mode</th>
                  <th className="px-5 py-3.5">Status / Result</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {interviews.map((iv) => (
                  <tr key={iv._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {iv.student?.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {iv.internship?.title} • {iv.internship?.companyName}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{iv.round}</p>
                      <p className="text-slate-500">
                        {formatDate(iv.scheduledDate)} at {iv.scheduledTime} ({iv.durationMinutes}m)
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-medium">{iv.interviewerName}</p>
                      <p className="text-slate-500">{iv.mode}</p>
                    </td>
                    <td className="px-5 py-4 space-x-1.5 whitespace-nowrap">
                      <StatusBadge status={iv.status} />
                      <StatusBadge status={iv.result} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(iv)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      <Modal
        isOpen={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule New Interview"
        subtitle="Conflicts for the same student or interviewer are automatically prevented."
        size="lg"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <div>
            <label className="label-text">Candidate Application</label>
            <select
              required
              className="input-field"
              value={scheduleForm.applicationId}
              onChange={(e) =>
                setScheduleForm({ ...scheduleForm, applicationId: e.target.value })
              }
            >
              {eligibleApps.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.student?.name} — {a.internship?.title} ({a.internship?.companyName}) [{a.status}]
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Interview Round</label>
              <input
                type="text"
                required
                className="input-field"
                value={scheduleForm.round}
                onChange={(e) => setScheduleForm({ ...scheduleForm, round: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Mode</label>
              <select
                className="input-field"
                value={scheduleForm.mode}
                onChange={(e) => setScheduleForm({ ...scheduleForm, mode: e.target.value })}
              >
                {INTERVIEW_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={scheduleForm.scheduledDate}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, scheduledDate: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label-text">Time (24h)</label>
                <input
                  type="time"
                  required
                  className="input-field"
                  value={scheduleForm.scheduledTime}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, scheduledTime: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label-text">Mins</label>
                <input
                  type="number"
                  min="15"
                  max="240"
                  required
                  className="input-field"
                  value={scheduleForm.durationMinutes}
                  onChange={(e) =>
                    setScheduleForm({
                      ...scheduleForm,
                      durationMinutes: Number(e.target.value)
                    })
                  }
                />
              </div>
            </div>
            <div>
              <label className="label-text">Interviewer Name</label>
              <input
                type="text"
                required
                className="input-field"
                value={scheduleForm.interviewerName}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, interviewerName: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label-text">Interviewer Email (Optional)</label>
              <input
                type="email"
                className="input-field"
                value={scheduleForm.interviewerEmail}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, interviewerEmail: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="label-text">Meeting Link or Physical Location</label>
            <input
              type="text"
              required
              className="input-field"
              value={scheduleForm.meetingLinkOrLocation}
              onChange={(e) =>
                setScheduleForm({ ...scheduleForm, meetingLinkOrLocation: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Scheduling...' : 'Schedule Interview'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit / Reschedule / Result Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Manage Interview"
        subtitle={editTarget ? `${editTarget.student?.name} • ${editTarget.round}` : ''}
        size="lg"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Status</label>
              <select
                className="input-field"
                value={editForm.status || 'Scheduled'}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              >
                {INTERVIEW_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Result</label>
              <select
                className="input-field"
                value={editForm.result || 'Pending'}
                onChange={(e) => setEditForm({ ...editForm, result: e.target.value })}
              >
                {INTERVIEW_RESULTS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Date</label>
              <input
                type="date"
                className="input-field"
                value={editForm.scheduledDate || ''}
                onChange={(e) => setEditForm({ ...editForm, scheduledDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Time</label>
              <input
                type="time"
                className="input-field"
                value={editForm.scheduledTime || ''}
                onChange={(e) => setEditForm({ ...editForm, scheduledTime: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Interviewer Name</label>
              <input
                type="text"
                className="input-field"
                value={editForm.interviewerName || ''}
                onChange={(e) => setEditForm({ ...editForm, interviewerName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Meeting Link / Location</label>
              <input
                type="text"
                className="input-field"
                value={editForm.meetingLinkOrLocation || ''}
                onChange={(e) =>
                  setEditForm({ ...editForm, meetingLinkOrLocation: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="label-text">Interviewer Feedback</label>
            <textarea
              rows={3}
              className="input-field"
              value={editForm.adminFeedback || ''}
              onChange={(e) => setEditForm({ ...editForm, adminFeedback: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
