import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ClipboardList, Eye, Search, Undo2 } from 'lucide-react';
import api from '../../services/api';
import { APPLICATION_STATUSES, WITHDRAWABLE_STATUSES } from '../../utils/constants';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import EmptyState from '../../components/ui/EmptyState';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function StudentApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadApplications = async (nextPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: nextPage, limit: 12 });
      if (status) params.set('status', status);
      if (q) params.set('q', q);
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
  }, [page, status]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadApplications(1);
  };

  const confirmWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.patch(`/applications/${withdrawTarget._id}/withdraw`, {
        note: 'Withdrawn by student from My Applications'
      });
      toast.success('Application withdrawn');
      setWithdrawTarget(null);
      loadApplications();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Applications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track status progression, interview updates, and withdraw active applications.
          </p>
        </div>
        <Link to="/student/internships" className="btn-primary">
          Browse More Internships
        </Link>
      </div>

      <form onSubmit={handleSearch} className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by role or company..."
            className="input-field pl-10"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className="input-field sm:w-52"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-secondary">
          Filter
        </button>
      </form>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : apps.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No applications found"
          description="Start applying to internships to track your progress here."
          action={
            <Link to="/student/internships" className="btn-primary">
              Explore Internships
            </Link>
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Role &amp; Company</th>
                    <th className="px-5 py-3.5">Work Mode &amp; Stipend</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {apps.map((app) => (
                    <tr key={app._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {app.internship?.title}
                        </p>
                        <p className="text-xs text-slate-500">{app.internship?.companyName}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                        <p>{app.internship?.workMode}</p>
                        <p className="text-slate-400">
                          {formatStipend(true, app.internship?.stipend)}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {formatDate(app.submittedAt)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                        <Link
                          to={`/student/applications/${app._id}`}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </Link>
                        {WITHDRAWABLE_STATUSES.includes(app.status) && (
                          <button
                            type="button"
                            onClick={() => setWithdrawTarget(app)}
                            className="btn-secondary px-3 py-1.5 text-xs text-red-600 dark:text-red-400"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Withdraw
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={confirmWithdraw}
        loading={withdrawing}
        title="Withdraw Application"
        message={`Are you sure you want to withdraw your application for "${withdrawTarget?.internship?.title}" at ${withdrawTarget?.internship?.companyName}? Any scheduled interviews will be cancelled.`}
        confirmText="Withdraw Application"
      />
    </div>
  );
}
