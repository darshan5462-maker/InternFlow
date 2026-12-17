import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, MapPin, MessageSquarePlus, UserCheck, Video } from 'lucide-react';
import api from '../../services/api';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const [notesModal, setNotesModal] = useState(null);
  const [notesText, setNotesText] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const loadInterviews = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const { data } = await api.get(`/interviews?${params.toString()}`);
      setInterviews(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInterviews();
  }, [statusFilter]);

  const openNotes = (iv) => {
    setNotesModal(iv);
    setNotesText(iv.studentNotes || '');
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!notesModal) return;
    setSavingNotes(true);
    try {
      await api.patch(`/interviews/${notesModal._id}/notes`, { studentNotes: notesText });
      toast.success('Interview notes saved');
      setNotesModal(null);
      loadInterviews();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Interview Schedule</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            View scheduled rounds, meeting links, interviewer feedback, and record your prep notes.
          </p>
        </div>
        <select
          className="input-field sm:w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Interviews</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Rescheduled">Rescheduled</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={4} />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled yet"
          description="When an administrator schedules an interview for your shortlisted applications, it will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {interviews.map((iv) => (
            <div key={iv._id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {iv.internship?.companyName} • {iv.internship?.title}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {iv.round}
                  </h2>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={iv.status} />
                  <StatusBadge status={iv.result} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl">
                <div>
                  <p className="text-slate-400">Date &amp; Time</p>
                  <p className="font-semibold mt-0.5">
                    {formatDate(iv.scheduledDate)} at {iv.scheduledTime}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Duration &amp; Mode</p>
                  <p className="font-semibold mt-0.5">
                    {iv.durationMinutes} mins • {iv.mode}
                  </p>
                </div>
                <div className="col-span-2 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Interviewer: <strong>{iv.interviewerName}</strong>
                  </span>
                </div>
                <div className="col-span-2 flex items-start gap-1.5">
                  {iv.mode === 'Online' ? (
                    <Video className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  )}
                  {iv.meetingLinkOrLocation?.startsWith('http') ? (
                    <a
                      href={iv.meetingLinkOrLocation}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 dark:text-indigo-400 hover:underline break-all"
                    >
                      {iv.meetingLinkOrLocation}
                    </a>
                  ) : (
                    <span>{iv.meetingLinkOrLocation}</span>
                  )}
                </div>
              </div>

              {iv.adminFeedback && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Interviewer Feedback:
                  </p>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">{iv.adminFeedback}</p>
                </div>
              )}

              {iv.studentNotes && (
                <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 text-xs">
                  <p className="font-semibold text-indigo-700 dark:text-indigo-300">My Notes:</p>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5 whitespace-pre-line">
                    {iv.studentNotes}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => openNotes(iv)}
                  className="btn-secondary text-xs"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  {iv.studentNotes ? 'Edit Prep & Feedback Notes' : 'Add Interview Notes'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(notesModal)}
        onClose={() => setNotesModal(null)}
        title="Interview Preparation & Reflection Notes"
        subtitle={notesModal ? `${notesModal.round} • ${notesModal.internship?.companyName}` : ''}
      >
        <form onSubmit={handleSaveNotes} className="space-y-4">
          <textarea
            rows={5}
            placeholder="Record questions asked, preparation topics, or personal reflection..."
            className="input-field"
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setNotesModal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingNotes} className="btn-primary">
              {savingNotes ? 'Saving...' : 'Save Notes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
