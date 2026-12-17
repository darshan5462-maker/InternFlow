import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckSquare, Clock, Plus, Square, TrendingUp } from 'lucide-react';
import api from '../../services/api';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function StudentProgressPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logForms, setLogForms] = useState({});

  const loadProgress = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/progress');
      setRecords(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const toggleMilestone = async (progressId, milestoneId) => {
    try {
      await api.patch(`/progress/${progressId}/milestones/${milestoneId}`);
      toast.success('Milestone updated');
      loadProgress();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addLog = async (e, progressId) => {
    e.preventDefault();
    const form = logForms[progressId] || {};
    if (!form.summary?.trim()) return;
    try {
      await api.patch(`/progress/${progressId}`, {
        progressLog: {
          summary: form.summary.trim(),
          hoursLogged: Number(form.hoursLogged) || 0
        }
      });
      toast.success('Progress log added');
      setLogForms((prev) => ({ ...prev, [progressId]: { summary: '', hoursLogged: '' } }));
      loadProgress();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Internship Progress
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track joining and completion dates, milestones, and weekly logs for accepted offers.
          </p>
        </div>
        <Link to="/student/completions" className="btn-primary">
          Submit Completion Certificate
        </Link>
      </div>

      {loading ? (
        <SkeletonTable rows={4} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No active internships yet"
          description="Accept an internship offer to start tracking joining dates, milestones, and logs."
        />
      ) : (
        <div className="space-y-6">
          {records.map((rec) => (
            <div key={rec._id} className="card p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {rec.internship?.companyName}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {rec.internship?.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Joining: {formatDate(rec.joiningDate)} • Expected End:{' '}
                    {formatDate(rec.expectedEndDate)}
                    {rec.supervisorName ? ` • Supervisor: ${rec.supervisorName}` : ''}
                  </p>
                </div>
                <StatusBadge status={rec.lifecycleStatus} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Milestones */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Milestones
                  </h3>
                  {(rec.milestones || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No milestones configured.</p>
                  ) : (
                    rec.milestones.map((m) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => toggleMilestone(rec._id, m._id)}
                        className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-start gap-3 transition"
                      >
                        {m.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="text-xs">
                          <p
                            className={`font-semibold ${
                              m.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {m.title}
                          </p>
                          {m.description && (
                            <p className="text-slate-500 mt-0.5">{m.description}</p>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>

                {/* Weekly Logs */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Work Logs
                  </h3>
                  <form onSubmit={(e) => addLog(e, rec._id)} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Log weekly progress..."
                      className="input-field text-xs flex-1"
                      value={logForms[rec._id]?.summary || ''}
                      onChange={(e) =>
                        setLogForms((prev) => ({
                          ...prev,
                          [rec._id]: { ...prev[rec._id], summary: e.target.value }
                        }))
                      }
                    />
                    <input
                      type="number"
                      min="0"
                      max="168"
                      placeholder="Hrs"
                      className="input-field text-xs w-20"
                      value={logForms[rec._id]?.hoursLogged || ''}
                      onChange={(e) =>
                        setLogForms((prev) => ({
                          ...prev,
                          [rec._id]: { ...prev[rec._id], hoursLogged: e.target.value }
                        }))
                      }
                    />
                    <button type="submit" className="btn-secondary px-3 text-xs shrink-0">
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {(rec.progressLogs || [])
                      .slice()
                      .reverse()
                      .map((log) => (
                        <div
                          key={log._id}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs flex items-start justify-between gap-2"
                        >
                          <div>
                            <p className="text-slate-800 dark:text-slate-200">{log.summary}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {formatDate(log.date)}
                            </p>
                          </div>
                          {log.hoursLogged > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 shrink-0">
                              <Clock className="w-3 h-3" />
                              {log.hoursLogged}h
                            </span>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
