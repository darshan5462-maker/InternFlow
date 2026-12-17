import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Calendar, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import api from '../../services/api';
import { INTERNSHIP_CATEGORIES, WORK_MODES } from '../../utils/constants';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Pagination from '../../components/ui/Pagination';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonCard } from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';

export default function StudentInternshipsPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    workMode: '',
    isPaid: '',
    deadlineBefore: '',
    sortBy: 'newest',
    page: 1
  });

  const loadInternships = async (currentFilters = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(currentFilters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) params.set(k, v);
      });
      const { data } = await api.get(`/internships?${params.toString()}`);
      setItems(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInternships();
  }, [filters.page, filters.category, filters.workMode, filters.isPaid, filters.sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = { ...filters, page: 1 };
    setFilters(next);
    loadInternships(next);
  };

  const resetFilters = () => {
    const clean = {
      q: '',
      category: '',
      workMode: '',
      isPaid: '',
      deadlineBefore: '',
      sortBy: 'newest',
      page: 1
    };
    setFilters(clean);
    loadInternships(clean);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Internship Opportunities
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Search by company, location, category, or technical skills.
        </p>
      </div>

      {/* Search & Filters */}
      <form onSubmit={handleSearchSubmit} className="card p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search title, company, location, or skill (e.g., React, Python)..."
              className="input-field pl-10"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-primary shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
            Search
          </button>
          <button type="button" onClick={resetFilters} className="btn-secondary shrink-0">
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            className="input-field"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
          >
            <option value="">All Categories</option>
            {INTERNSHIP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={filters.workMode}
            onChange={(e) => setFilters({ ...filters, workMode: e.target.value, page: 1 })}
          >
            <option value="">All Work Modes</option>
            {WORK_MODES.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={filters.isPaid}
            onChange={(e) => setFilters({ ...filters, isPaid: e.target.value, page: 1 })}
          >
            <option value="">Paid &amp; Unpaid</option>
            <option value="true">Paid Only</option>
            <option value="false">Unpaid Only</option>
          </select>

          <input
            type="date"
            title="Deadline before"
            className="input-field"
            value={filters.deadlineBefore}
            onChange={(e) => {
              const next = { ...filters, deadlineBefore: e.target.value, page: 1 };
              setFilters(next);
              loadInternships(next);
            }}
          />

          <select
            className="input-field"
            value={filters.sortBy}
            onChange={(e) => setFilters({ ...filters, sortBy: e.target.value, page: 1 })}
          >
            <option value="newest">Newest First</option>
            <option value="deadline">Earliest Deadline</option>
            <option value="stipend">Highest Stipend</option>
          </select>
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching internships found"
          description="Try clearing your search filters or check back later for new postings."
          action={
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <div key={item._id} className="card p-5 flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {item.companyName}
                      </p>
                      <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h2>
                    </div>
                    {item.myApplicationStatus ? (
                      <StatusBadge status={item.myApplicationStatus} />
                    ) : (
                      <StatusBadge status={item.status} />
                    )}
                  </div>

                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.description}
                  </p>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {item.location} • {item.workMode}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {item.duration} • {formatStipend(item.isPaid, item.stipend)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(item.requiredSkills || []).slice(0, 4).map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Deadline: <strong className="text-slate-700 dark:text-slate-200">{formatDate(item.deadline)}</strong>
                  </span>
                  <Link
                    to={`/student/internships/${item._id}`}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    {item.myApplicationStatus ? 'View Applied' : 'View & Apply'}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            meta={meta}
            onPageChange={(nextPage) => setFilters({ ...filters, page: nextPage })}
          />
        </>
      )}
    </div>
  );
}
