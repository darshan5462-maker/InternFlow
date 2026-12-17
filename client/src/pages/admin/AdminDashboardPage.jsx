import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Activity,
  AlertCircle,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileBadge2,
  FileText,
  Users
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/ui/StatCard';
import { SkeletonCard, SkeletonTable } from '../../components/ui/Skeleton';
import { CHART_COLORS } from '../../utils/constants';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get('/analytics/admin');
        if (active) setData(res.data.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load admin analytics'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <SkeletonTable rows={5} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const trends = data?.applicationTrends || [];
  const statusDist = data?.statusDistribution || [];
  const topCompanies = data?.topCompanies || [];
  const recentActivities = data?.recentActivities || [];
  const pendingTasks = data?.pendingTasks || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time overview of students, opportunities, applications, and placement outcomes.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/admin/reports" className="btn-secondary">
            Export CSV Reports
          </Link>
          <Link to="/admin/internships" className="btn-primary">
            Manage Internships
          </Link>
        </div>
      </div>

      {/* 8 KPI StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Students" value={stats.totalStudents ?? 0} icon={Users} accent="indigo" />
        <StatCard
          title="Internship Opportunities"
          value={stats.totalInternships ?? 0}
          subtitle={`${stats.openInternships ?? 0} currently open`}
          icon={Briefcase}
          accent="blue"
        />
        <StatCard
          title="Total Applications"
          value={stats.totalApplications ?? 0}
          icon={FileText}
          accent="violet"
        />
        <StatCard
          title="Pending Review"
          value={stats.pendingApplications ?? 0}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Shortlisted Students"
          value={stats.shortlistedStudents ?? 0}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Scheduled Interviews"
          value={stats.scheduledInterviews ?? 0}
          icon={CalendarClock}
          accent="blue"
        />
        <StatCard
          title="Offers Released"
          value={stats.offersReleased ?? 0}
          icon={FileBadge2}
          accent="indigo"
        />
        <StatCard
          title="Completed Internships"
          value={stats.completedInternships ?? 0}
          icon={Award}
          accent="emerald"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Application Submission Trends
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Applications"
                  stroke="#4f46e5"
                  fill="#6366f1"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Application Status Distribution
          </h2>
          {statusDist.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No application data yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {statusDist.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {statusDist.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {statusDist.map((item, idx) => (
                <span
                  key={item.name}
                  className="inline-flex items-center gap-1.5 text-xs bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {item.name}: <strong>{item.value}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Companies + Pending Tasks + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Top Companies by Applications
          </h2>
          {topCompanies.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No company data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCompanies} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="company" type="category" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="applications" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Pending Administrative Tasks
            </h2>
          </div>
          <div className="space-y-3">
            <Link
              to="/admin/applications"
              className="block p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Applications to Review</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 text-xs font-bold">
                  {pendingTasks.applicationsToReview ?? 0}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Review resumes &amp; shortlist candidates
              </p>
            </Link>

            <Link
              to="/admin/completions"
              className="block p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Certificates Pending Verification</span>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-bold">
                  {pendingTasks.completionsToVerify ?? 0}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Approve or return completion records
              </p>
            </Link>

            <Link
              to="/admin/interviews"
              className="block p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Past Interviews to Finalize</span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-xs font-bold">
                  {pendingTasks.interviewsToFinalize ?? 0}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Record interview outcomes &amp; feedback
              </p>
            </Link>
          </div>
        </div>

        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Activity Log
            </h2>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No recent activity.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {recentActivities.map((act) => (
                <div
                  key={act._id}
                  className="text-xs pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                >
                  <p className="font-medium text-slate-800 dark:text-slate-200">{act.summary}</p>
                  <p className="text-slate-400 mt-0.5">
                    {act.actor?.name || 'System'} • {formatDateTime(act.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
