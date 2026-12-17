import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileBadge2,
  FileText,
  Undo2
} from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { WITHDRAWABLE_STATUSES } from '../../utils/constants';
import { formatDate, formatDateTime, formatStipend, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';

export default function StudentApplicationDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadDetail = async () => {
    try {
      const res = await api.get(`/applications/${id}`);
      setData(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      await api.patch(`/applications/${id}/withdraw`, {
        note: 'Withdrawn from Application Details page'
      });
      toast.success('Application withdrawn');
      setWithdrawOpen(false);
      loadDetail();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return <div className="card p-10 text-center text-slate-500">Loading application details...</div>;
  }

  if (!data?.application) {
    return (
      <div className="card p-10 text-center">
        <p className="text-slate-500">Application not found.</p>
        <Link to="/student/applications" className="btn-secondary mt-4">
          Back to Applications
        </Link>
      </div>
    );
  }

  const { application, interviews = [], offer, progress, completion } = data;
  const resumeUrl = getFileUrl(application.resumeSnapshot);

  return (
    <div className="space-y-6">
      <Link
        to="/student/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Applications
      </Link>

      <div className="card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              {application.internship?.companyName}
            </span>
            <StatusBadge status={application.status} />
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {application.internship?.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Submitted on {formatDateTime(application.submittedAt)} • {application.internship?.workMode} •{' '}
            {formatStipend(application.internship?.isPaid, application.internship?.stipend)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {resumeUrl && (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs"
            >
              <FileText className="w-4 h-4" />
              Submitted Resume
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {WITHDRAWABLE_STATUSES.includes(application.status) && (
            <button
              type="button"
              onClick={() => setWithdrawOpen(true)}
              className="btn-danger text-xs"
            >
              <Undo2 className="w-4 h-4" />
              Withdraw Application
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Timeline */}
        <div className="lg:col-span-2 card p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Application Lifecycle History
          </h2>
          <ol className="relative border-l border-slate-200 dark:border-slate-700 ml-3 space-y-5">
            {(application.statusHistory || []).map((entry, idx) => (
              <li key={entry._id || idx} className="pl-6 relative">
                <span className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 border-2 border-indigo-600 flex items-center justify-center">
                  <CheckCircle2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.status} />
                  <span className="text-xs text-slate-400">
                    {formatDateTime(entry.changedAt)}
                  </span>
                </div>
                {entry.note && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{entry.note}</p>
                )}
              </li>
            ))}
          </ol>

          {application.coverLetter && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1.5">
                Your Cover Letter
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
                {application.coverLetter}
              </p>
            </div>
          )}
        </div>

        {/* Linked Interviews, Offer & Progress */}
        <div className="space-y-5">
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-indigo-600" />
                Interviews ({interviews.length})
              </h3>
              <Link to="/student/interviews" className="text-xs text-indigo-600 hover:underline">
                View all
              </Link>
            </div>
            {interviews.length === 0 ? (
              <p className="text-xs text-slate-500">No interviews scheduled for this application.</p>
            ) : (
              interviews.map((iv) => (
                <div
                  key={iv._id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">{iv.round}</span>
                    <StatusBadge status={iv.status} />
                  </div>
                  <p className="text-slate-500">
                    {formatDate(iv.scheduledDate)} • {iv.scheduledTime} ({iv.mode})
                  </p>
                  <p className="text-slate-500">Result: {iv.result}</p>
                </div>
              ))
            )}
          </div>

          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <FileBadge2 className="w-4 h-4 text-emerald-600" />
                Offer &amp; Completion
              </h3>
              {offer && (
                <Link to="/student/offers" className="text-xs text-indigo-600 hover:underline">
                  Manage offer
                </Link>
              )}
            </div>
            {offer ? (
              <div className="text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span>Offer Status:</span>
                  <StatusBadge status={offer.status} />
                </div>
                <p className="text-slate-500">Joining: {formatDate(offer.joiningDate)}</p>
                <p className="text-slate-500">Expires: {formatDate(offer.expirationDate)}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No offer released yet.</p>
            )}

            {progress && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span>Internship Lifecycle:</span>
                  <StatusBadge status={progress.lifecycleStatus} />
                </div>
                <Link
                  to="/student/progress"
                  className="inline-block text-indigo-600 hover:underline font-medium mt-1"
                >
                  Open Internship Progress →
                </Link>
              </div>
            )}

            {completion && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span>Completion Verification:</span>
                  <StatusBadge status={completion.verificationStatus} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onConfirm={handleWithdraw}
        loading={withdrawing}
        title="Withdraw Application"
        message="Are you sure you want to withdraw this application? This action cannot be undone."
        confirmText="Yes, Withdraw"
      />
    </div>
  );
}
