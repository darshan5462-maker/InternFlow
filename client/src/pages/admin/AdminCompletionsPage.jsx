import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, ExternalLink, ShieldCheck, XCircle } from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { LIFECYCLE_STATUSES } from '../../utils/constants';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminCompletionsPage() {
  const [tab, setTab] = useState('completions'); // 'completions' | 'ongoing'
  const [completions, setCompletions] = useState([]);
  const [progressList, setProgressList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const [verifyModal, setVerifyModal] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState('Approved');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const compParams = new URLSearchParams({ limit: 50 });
      if (statusFilter) compParams.set('verificationStatus', statusFilter);

      const [compRes, progRes] = await Promise.all([
        api.get(`/completions?${compParams.toString()}`),
        api.get('/progress?limit=50')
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
  }, [statusFilter]);

  const openVerify = (rec, decision) => {
    setVerifyModal(rec);
    setVerificationStatus(decision);
    setAdminRemarks(rec.adminRemarks || '');
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!verifyModal) return;
    setSubmitting(true);
    try {
      await api.patch(`/completions/${verifyModal._id}/verify`, {
        verificationStatus,
        adminRemarks
      });
      toast.success(`Completion record ${verificationStatus.toLowerCase()}`);
      setVerifyModal(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const updateLifecycle = async (progressId, body) => {
    try {
      await api.patch(`/progress/${progressId}`, body);
      toast.success('Internship progress updated');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Internship Progress &amp; Completion Verification
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Verify student completion certificates and oversee ongoing internship lifecycles.
          </p>
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('completions')}
            className={`px-3.5 py-2 rounded-lg transition ${
              tab === 'completions'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Completion Certificates ({completions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ongoing')}
            className={`px-3.5 py-2 rounded-lg transition ${
              tab === 'ongoing'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Ongoing Internships ({progressList.length})
          </button>
        </div>
      </div>

      {tab === 'completions' ? (
        <>
          <div className="flex justify-end">
            <select
              className="input-field w-48"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Verification Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {loading ? (
            <SkeletonTable rows={4} />
          ) : completions.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No completion records found"
              description="Submitted completion certificates from students will appear here."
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
                          {rec.student?.name} ({rec.student?.email})
                        </p>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                          {rec.internship?.title} — {rec.internship?.companyName}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Period: {formatDate(rec.startDate)} – {formatDate(rec.endDate)} •
                          Supervisor: {rec.companySupervisor}
                        </p>
                      </div>
                      <StatusBadge status={rec.verificationStatus} />
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {rec.completionDescription}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {(rec.skillsLearned || []).map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>

                    {rec.adminRemarks && (
                      <p className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg">
                        <strong>Remarks:</strong> {rec.adminRemarks}
                      </p>
                    )}

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      {certUrl ? (
                        <a
                          href={certUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary text-xs"
                        >
                          Inspect Certificate
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">No file</span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openVerify(rec, 'Rejected')}
                          className="btn-secondary text-xs text-red-600"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => openVerify(rec, 'Approved')}
                          className="btn-primary text-xs bg-emerald-600 hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Internship</th>
                  <th className="px-5 py-3.5">Dates</th>
                  <th className="px-5 py-3.5">Lifecycle Status</th>
                  <th className="px-5 py-3.5 text-right">Admin Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {progressList.map((p) => (
                  <tr key={p._id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold">{p.student?.name}</p>
                      <p className="text-xs text-slate-500">{p.student?.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium">{p.internship?.title}</p>
                      <p className="text-xs text-slate-500">{p.internship?.companyName}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">
                      <p>Join: {formatDate(p.joiningDate)}</p>
                      <p>End: {formatDate(p.expectedEndDate)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={p.lifecycleStatus} />
                    </td>
                    <td className="px-5 py-4 text-right space-x-2">
                      <select
                        className="input-field inline-block w-44 text-xs py-1.5"
                        value={p.lifecycleStatus}
                        onChange={(e) =>
                          updateLifecycle(p._id, { lifecycleStatus: e.target.value })
                        }
                      >
                        {LIFECYCLE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateLifecycle(p._id, {
                            earlyCompletionApproved: !p.earlyCompletionApproved
                          })
                        }
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        {p.earlyCompletionApproved ? 'Early: Approved' : 'Allow Early'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(verifyModal)}
        onClose={() => setVerifyModal(null)}
        title={`${verificationStatus} Completion Record`}
        subtitle={
          verifyModal
            ? `${verifyModal.student?.name} • ${verifyModal.internship?.title}`
            : ''
        }
      >
        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="label-text">Verification Decision</label>
            <select
              className="input-field"
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
            >
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected (Return for Revision)</option>
            </select>
          </div>
          <div>
            <label className="label-text">Admin Verification Remarks</label>
            <textarea
              rows={3}
              placeholder="Enter confirmation notes or reason for rejection..."
              className="input-field"
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setVerifyModal(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={
                verificationStatus === 'Approved'
                  ? 'btn-primary bg-emerald-600 hover:bg-emerald-700'
                  : 'btn-danger'
              }
            >
              {submitting ? 'Saving...' : `Confirm ${verificationStatus}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
