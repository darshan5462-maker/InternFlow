import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileBadge2,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import {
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
import StatusBadge from '../../components/ui/StatusBadge';
import { SkeletonCard, SkeletonTable } from '../../components/ui/Skeleton';
import { CHART_COLORS } from '../../utils/constants';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function StudentDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get('/analytics/student');
        if (active) setData(res.data.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load dashboard'));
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
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <SkeletonTable rows={5} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const statusChart = data?.statusChart || [];
  const monthlyActivity = data?.monthlyActivity || [];
  const recentApplications = data?.recentApplications || [];
  const upcomingInterviews = data?.upcomingInterviews || [];
  const latestNotifications = data?.latestNotifications || [];
  const recommended = data?.recommendedInternships || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Student Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track your internship pipeline, interviews, offers, and skill matches.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/student/profile" className="btn-secondary">
            Profile: {data?.profileCompletion || 0}% Complete
          </Link>
          <Link to="/student/internships" className="btn-primary">
            Browse Internships
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Applications"
          value={stats.totalApplications ?? 0}
          icon={ClipboardList}
          accent="indigo"
        />
        <StatCard
          title="Under Review"
          value={stats.underReview ?? 0}
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title="Shortlisted"
          value={stats.shortlisted ?? 0}
          icon={CheckCircle2}
          accent="violet"
        />
        <StatCard
          title="Upcoming Interviews"
          value={stats.upcomingInterviews ?? 0}
          icon={CalendarClock}
          accent="amber"
        />
        <StatCard
          title="Offers Received"
          value={stats.offersReceived ?? 0}
          icon={FileBadge2}
          accent="indigo"
        />
        <StatCard
          title="Accepted Offers"
          value={stats.acceptedOffers ?? 0}
          icon={Briefcase}
          accent="emerald"
        />
        <StatCard
          title="Completed Internships"
          value={stats.completedInternships ?? 0}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          title="Unread Alerts"
          value={data?.unreadNotifications ?? 0}
          icon={Bell}
          accent="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Application Status Breakdown
          </h2>
          {statusChart.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Apply to internships to visualize your status distribution.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {statusChart.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {statusChart.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {statusChart.map((item, idx) => (
                <span
                  key={item.name}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full"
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

        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Monthly Application Activity
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Applications" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Applications & Upcoming Interviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Applications
            </h2>
            <Link
              to="/student/applications"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </Link>
          </div>
          {recentApplications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No applications submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recentApplications.map((app) => (
                <Link
                  key={app._id}
                  to={`/student/applications/${app._id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {app.internship?.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {app.internship?.companyName} • Applied {formatDate(app.submittedAt)}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Upcoming Interviews
            </h2>
            <Link
              to="/student/interviews"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage schedule
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No upcoming interviews scheduled right now.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingInterviews.map((iv) => (
                <div
                  key={iv._id}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {iv.round}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {iv.internship?.title} • {iv.internship?.companyName}
                    </p>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-1">
                      {formatDate(iv.scheduledDate)} at {iv.scheduledTime} ({iv.mode})
                    </p>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Internships & Latest Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recommended Opportunities
              </h2>
            </div>
            <Link
              to="/student/internships"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              Explore all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recommended.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              You&apos;ve applied to all matching open roles or no open internships matched yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recommended.map((item) => (
                <Link
                  key={item._id}
                  to={`/student/internships/${item._id}`}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {item.companyName}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {item.workMode} • {formatStipend(item.isPaid, item.stipend)}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {item.matchedSkills?.length || 0} skill match
                    </span>
                    <span className="text-slate-400">Due {formatDate(item.deadline)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Latest Notifications
            </h2>
            <Link
              to="/student/notifications"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </Link>
          </div>
          {latestNotifications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">All caught up!</p>
          ) : (
            <div className="space-y-2.5">
              {latestNotifications.map((n) => (
                <div
                  key={n._id}
                  className={`p-3 rounded-xl border text-xs ${
                    n.isRead
                      ? 'border-slate-100 dark:border-slate-800 bg-transparent'
                      : 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/30'
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {n.message}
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
