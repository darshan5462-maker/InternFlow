import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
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
import { APPLICATION_STATUSES, CHART_COLORS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';
import StatCard from '../../components/ui/StatCard';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const [exportFilters, setExportFilters] = useState({
    status: '',
    from: '',
    to: ''
  });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await api.get('/reports/overview');
        if (active) setReport(data.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (exportFilters.status) params.set('status', exportFilters.status);
      if (exportFilters.from) params.set('from', exportFilters.from);
      if (exportFilters.to) params.set('to', exportFilters.to);

      const res = await api.get(`/reports/applications/csv?${params.toString()}`, {
        responseType: 'blob'
      });

      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `internship-applications-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report exported successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <SkeletonTable rows={6} />;
  }

  const summary = report?.summary || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Reports &amp; Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Analyze placement metrics across departments and export application records to CSV.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Applications"
          value={summary.totalApplications ?? 0}
          icon={BarChart3}
          accent="indigo"
        />
        <StatCard
          title="Offers Accepted"
          value={`${summary.acceptedOffers ?? 0} / ${summary.totalOffers ?? 0}`}
          icon={FileSpreadsheet}
          accent="emerald"
        />
        <StatCard
          title="Verified Completions"
          value={summary.verifiedCompletions ?? 0}
          icon={BarChart3}
          accent="blue"
        />
        <StatCard
          title="Avg. Paid Stipend"
          value={`₹${Number(summary.averagePaidStipend || 0).toLocaleString('en-IN')}`}
          subtitle="per month"
          icon={BarChart3}
          accent="violet"
        />
      </div>

      {/* CSV Export Panel */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Export Application Records (CSV)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="label-text">Filter by Status</label>
            <select
              className="input-field"
              value={exportFilters.status}
              onChange={(e) =>
                setExportFilters({ ...exportFilters, status: e.target.value })
              }
            >
              <option value="">All Statuses</option>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">From Date</label>
            <input
              type="date"
              className="input-field"
              value={exportFilters.from}
              onChange={(e) => setExportFilters({ ...exportFilters, from: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">To Date</label>
            <input
              type="date"
              className="input-field"
              value={exportFilters.to}
              onChange={(e) => setExportFilters({ ...exportFilters, to: e.target.value })}
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="btn-primary w-full"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Applications by Category
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report?.applicationsByCategory || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name="Applications" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Students by Department
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={report?.studentsByDepartment || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label
                >
                  {(report?.studentsByDepartment || []).map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
