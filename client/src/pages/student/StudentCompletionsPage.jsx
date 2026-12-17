import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Award, ExternalLink, Plus, Upload } from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function StudentCompletionsPage() {
  const [completions, setCompletions] = useState([]);
  const [progressList, setProgressList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [certificateFile, setCertificateFile] = useState(null);
  const [form, setForm] = useState({
    progressId: '',
    startDate: '',
    endDate: '',
    companySupervisor: '',
    supervisorEmail: '',
    completionDescription: '',
    skillsLearned: '',
    studentFeedback: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [compRes, progRes] = await Promise.all([
        api.get('/completions'),
        api.get('/progress')
      ]);
      setCompletions(compRes.data.data || []);
      setProgressList(progRes.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const eligibleProgress = progressList.filter(
    (p) =>
      !['Cancelled', 'Verified'].includes(p.lifecycleStatus) &&
      !completions.some(
        (c) =>
          String(c.progress) === String(p._id) && c.verificationStatus !== 'Rejected'
      )
  );

  const openSubmitModal = (preselect = null) => {
    const target = preselect || eligibleProgress[0];
    setForm({
      progressId: target?._id || '',
      startDate: target?.joiningDate ? target.joiningDate.slice(0, 10) : '',
      endDate: target?.expectedEndDate ? target.expectedEndDate.slice(0, 10) : '',
      companySupervisor: target?.supervisorName || '',
      supervisorEmail: target?.supervisorEmail || '',
      completionDescription: '',
      skillsLearned: '',
      studentFeedback: ''
    });
    setCertificateFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!certificateFile) {
      toast.error('Please upload your completion certificate (PDF or Image)');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append('certificate', certificateFile);

    setSubmitting(true);
    try {
      await api.post('/completions', fd);
      toast.success('Completion record submitted for admin verification!');
      setModalOpen(false);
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
            Completion Records
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Submit internship completion details and certificates for placement cell verification.
          </p>
        </div>
        <button
          type="button"
          disabled={eligibleProgress.length === 0}
          onClick={() => openSubmitModal()}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Submit Completion Record
        </button>
      </div>

      {loading ? (
        <SkeletonTable rows={3} />
      ) : completions.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No completion records submitted"
          description={
            eligibleProgress.length > 0
              ? 'You have an internship eligible for completion submission.'
              : 'Once an accepted internship reaches its completion date (or receives early-completion approval), you can submit your certificate here.'
          }
          action={
            eligibleProgress.length > 0 && (
              <button type="button" onClick={() => openSubmitModal()} className="btn-primary">
                Submit Completion Record
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {completions.map((rec) => {
            const certUrl = getFileUrl(rec.certificate);
            return (
              <div key={rec._id} className="card p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {rec.internship?.companyName}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {rec.internship?.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(rec.startDate)} – {formatDate(rec.endDate)} • Supervisor:{' '}
                      {rec.companySupervisor}
                    </p>
                  </div>
                  <StatusBadge status={rec.verificationStatus} />
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {rec.completionDescription}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(rec.skillsLearned || []).map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                {rec.adminRemarks && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                    <span className="font-semibold">Admin Remarks: </span>
                    {rec.adminRemarks}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {certUrl && (
                    <a
                      href={certUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary text-xs"
                    >
                      View Certificate
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {rec.verificationStatus === 'Rejected' && (
                    <button
                      type="button"
                      onClick={() =>
                        openSubmitModal(
                          progressList.find((p) => String(p._id) === String(rec.progress))
                        )
                      }
                      className="btn-primary text-xs"
                    >
                      Resubmit Record
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit Internship Completion Record"
        subtitle="Upload your completion certificate and summarize the skills you gained."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Select Internship</label>
            <select
              required
              className="input-field"
              value={form.progressId}
              onChange={(e) => setForm({ ...form, progressId: e.target.value })}
            >
              {eligibleProgress.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.internship?.title} — {p.internship?.companyName} (End:{' '}
                  {formatDate(p.expectedEndDate)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Actual Start Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Actual End Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Company Supervisor Name</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.companySupervisor}
                onChange={(e) => setForm({ ...form, companySupervisor: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Supervisor Email</label>
              <input
                type="email"
                className="input-field"
                value={form.supervisorEmail}
                onChange={(e) => setForm({ ...form, supervisorEmail: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Completion Summary &amp; Deliverables</label>
            <textarea
              rows={3}
              required
              minLength={20}
              placeholder="Describe the projects, deliverables, and impact of your internship (min 20 characters)..."
              className="input-field"
              value={form.completionDescription}
              onChange={(e) => setForm({ ...form, completionDescription: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Skills Learned (comma-separated)</label>
            <input
              type="text"
              placeholder="React, Node.js, Docker, Agile"
              className="input-field"
              value={form.skillsLearned}
              onChange={(e) => setForm({ ...form, skillsLearned: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Completion Certificate (PDF or Image, max 5MB)</label>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <Upload className="w-5 h-5 text-indigo-600" />
              <span className="text-sm text-slate-600 dark:text-slate-300">
                {certificateFile ? certificateFile.name : 'Click to choose PDF / PNG / JPG file'}
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <label className="label-text">Experience Feedback (Optional)</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.studentFeedback}
              onChange={(e) => setForm({ ...form, studentFeedback: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit for Verification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
