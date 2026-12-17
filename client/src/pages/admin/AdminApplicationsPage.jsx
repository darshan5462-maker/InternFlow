import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ExternalLink, Eye, FileText, Search } from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import {
  APPLICATION_STATUSES,
  VALID_APPLICATION_TRANSITIONS
} from '../../utils/constants';
import { formatDate, formatDateTime, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', status: '', page: 1 });

  const [reviewDetail, setReviewDetail] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadApplications = async (curr = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: curr.page, limit: 15 });
      if (curr.q) params.set('q', curr.q);
      if (curr.status) params.set('status', curr.status);
      const { data } = await api.get(`/applications?${params.toString()}`);
      setApps(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, [filters.page, filters.status]);

  const openReview = async (appId) => {
    try {
      const { data } = await api.get(`/applications/${appId}`);
      const detail = data.data;
      setReviewDetail(detail);
      const allowed = VALID_APPLICATION_TRANSITIONS[detail.application.status] || [];
      setNextStatus(allowed[0] || detail.application.status);
      setStatusNote('');
      setAdminNotes(detail.application.adminNotes || '');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!reviewDetail) return;
    setUpdating(true);
    try {
      await api.patch(`/applications/${reviewDetail.application._id}/status`, {
        status: nextStatus,
        note: statusNote,
        adminNotes
      });
      toast.success(`Application updated to "${nextStatus}"`);
      setReviewDetail(null);
      loadApplications();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const allowedTransitions = reviewDetail
    ? VALID_APPLICATION_TRANSITIONS[reviewDetail.application.status] || []
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Application Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review student applications, inspect resumes, and transition candidates through valid workflow stages.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const next = { ...filters, page: 1 };
          setFilters(next);
          loadApplications(next);
        }}
        className="card p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by student, role, or company..."
            className="input-field pl-10"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="input-field sm:w-52"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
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
        <SkeletonTable rows={6} />
      ) : apps.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications found"
          description="No applications matched your filters."
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Internship</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {apps.map((app) => {
                    const resumeUrl = getFileUrl(app.resumeSnapshot);
                    return (
                      <tr key={app._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {app.student?.name}
                          </p>
                          <p className="text-xs text-slate-500">{app.student?.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {app.internship?.title}
                          </p>
                          <p className="text-xs text-slate-500">{app.internship?.companyName}</p>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500">
                          {formatDate(app.submittedAt)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                          {resumeUrl && (
                            <a
                              href={resumeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary px-2.5 py-1.5 text-xs"
                            >
                              Resume
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openReview(app._id)}
                            className="btn-primary px-3 py-1.5 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            meta={meta}
            onPageChange={(p) => setFilters({ ...filters, page: p })}
          />
        </>
      )}

      <Modal
        isOpen={Boolean(reviewDetail)}
        onClose={() => setReviewDetail(null)}
        title="Review Application"
        subtitle={
          reviewDetail
            ? `${reviewDetail.application.student?.name} • ${reviewDetail.application.internship?.title}`
            : ''
        }
        size="lg"
      >
        {reviewDetail && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl text-xs">
              <div>
                <p className="text-slate-400">Current Status</p>
                <div className="mt-1">
                  <StatusBadge status={reviewDetail.application.status} />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Department</p>
                <p className="font-semibold mt-1">
                  {reviewDetail.studentProfile?.department || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">CGPA</p>
                <p className="font-semibold mt-1">
                  {reviewDetail.studentProfile?.cgpa || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Resume</p>
                {reviewDetail.application.resumeSnapshot?.url ? (
                  <a
                    href={getFileUrl(reviewDetail.application.resumeSnapshot)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1 mt-1"
                  >
                    Open PDF <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <p className="mt-1">—</p>
                )}
              </div>
            </div>

            {reviewDetail.application.coverLetter && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                  Cover Letter
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg whitespace-pre-line">
                  {reviewDetail.application.coverLetter}
                </p>
              </div>
            )}

            <form onSubmit={handleUpdateStatus} className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Transition Status To</label>
                  <select
                    className="input-field"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    disabled={allowedTransitions.length === 0}
                  >
                    <option value={reviewDetail.application.status}>
                      Keep: {reviewDetail.application.status}
                    </option>
                    {allowedTransitions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {allowedTransitions.length === 0 && (
                    <p className="text-xs text-slate-400 mt-1">
                      Terminal status reached — no further transitions available.
                    </p>
                  )}
                </div>
                <div>
                  <label className="label-text">Student-Facing Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="Reason or instructions..."
                    className="input-field"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Internal Admin Notes</label>
                <textarea
                  rows={2}
                  className="input-field"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewDetail(null)}
                  className="btn-secondary"
                >
                  Close
                </button>
                <button type="submit" disabled={updating} className="btn-primary">
                  {updating ? 'Saving...' : 'Save Application Update'}
                </button>
              </div>
            </form>

            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                Status History
              </p>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {(reviewDetail.application.statusHistory || []).map((h, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={h.status} />
                      <span className="text-slate-600 dark:text-slate-400">{h.note}</span>
                    </div>
                    <span className="text-slate-400">{formatDateTime(h.changedAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
