import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ExternalLink, Eye, FileText, Search, ShieldOff, UserCheck, Users } from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { formatDate, getErrorMessage, getInitials } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({ q: '', department: '', minCgpa: '', page: 1 });
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadStudents = async (current = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: current.page, limit: 12 });
      if (current.q) params.set('q', current.q);
      if (current.department) params.set('department', current.department);
      if (current.minCgpa) params.set('minCgpa', current.minCgpa);
      const { data } = await api.get(`/students?${params.toString()}`);
      setStudents(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [filters.page]);

  const handleSearch = (e) => {
    e.preventDefault();
    const next = { ...filters, page: 1 };
    setFilters(next);
    loadStudents(next);
  };

  const viewStudent = async (userId) => {
    setLoadingDetail(true);
    try {
      const { data } = await api.get(`/students/${userId}`);
      setSelectedDetail(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  };

  const toggleStatus = async (userId) => {
    try {
      const { data } = await api.patch(`/users/${userId}/toggle-status`);
      toast.success(data.message);
      loadStudents();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Student Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Inspect registered student profiles, resumes, skills, and account access.
        </p>
      </div>

      <form onSubmit={handleSearch} className="card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by student name or email..."
            className="input-field pl-10"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <input
          type="text"
          placeholder="Department (e.g., Computer Science)"
          className="input-field"
          value={filters.department}
          onChange={(e) => setFilters({ ...filters, department: e.target.value })}
        />
        <div className="flex gap-2">
          <input
            type="number"
            step="0.1"
            min="0"
            max="10"
            placeholder="Min CGPA"
            className="input-field"
            value={filters.minCgpa}
            onChange={(e) => setFilters({ ...filters, minCgpa: e.target.value })}
          />
          <button type="submit" className="btn-primary shrink-0">
            Search
          </button>
        </div>
      </form>

      {loading ? (
        <SkeletonTable rows={6} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="No registered students match your search criteria."
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Academic Info</th>
                    <th className="px-5 py-3.5">Skills</th>
                    <th className="px-5 py-3.5">Apps</th>
                    <th className="px-5 py-3.5">Account</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {students.map((item) => {
                    const u = item.user;
                    const resumeUrl = getFileUrl(item.resume);
                    return (
                      <tr key={item._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {getInitials(u?.name)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {u?.name}
                              </p>
                              <p className="text-xs text-slate-500">{u?.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs">
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {item.department || '—'} ({item.graduationYear || '—'})
                          </p>
                          <p className="text-slate-500">CGPA: {item.cgpa || '—'}</p>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {(item.skills || []).slice(0, 3).map((sk) => (
                              <span
                                key={sk._id || sk.name}
                                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]"
                              >
                                {sk.name}
                              </span>
                            ))}
                            {(item.skills || []).length > 3 && (
                              <span className="text-[11px] text-slate-400">
                                +{item.skills.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs font-semibold">
                          {item.applicationCount || 0}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={u?.isActive ? 'Open' : 'Closed'} />
                        </td>
                        <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                          {resumeUrl && (
                            <a
                              href={resumeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary px-2.5 py-1.5 text-xs"
                              title="View Resume PDF"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => viewStudent(u._id)}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatus(u._id)}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                            title={u?.isActive ? 'Deactivate Student' : 'Activate Student'}
                          >
                            {u?.isActive ? (
                              <ShieldOff className="w-3.5 h-3.5 text-red-500" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                            )}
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
        isOpen={Boolean(selectedDetail) || loadingDetail}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail?.user?.name || 'Student Profile'}
        subtitle={selectedDetail?.user?.email}
        size="lg"
      >
        {loadingDetail ? (
          <p className="text-sm text-slate-500">Loading student record...</p>
        ) : (
          selectedDetail && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl text-xs">
                <div>
                  <p className="text-slate-400">University</p>
                  <p className="font-semibold mt-0.5">
                    {selectedDetail.profile?.university || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Department &amp; Degree</p>
                  <p className="font-semibold mt-0.5">
                    {selectedDetail.profile?.degree} • {selectedDetail.profile?.department}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">CGPA / Grad Year</p>
                  <p className="font-semibold mt-0.5">
                    {selectedDetail.profile?.cgpa || '—'} • Class of{' '}
                    {selectedDetail.profile?.graduationYear || '—'}
                  </p>
                </div>
              </div>

              {selectedDetail.profile?.resume?.url && (
                <a
                  href={getFileUrl(selectedDetail.profile.resume)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary text-xs"
                >
                  <FileText className="w-4 h-4" />
                  Open Student Resume ({selectedDetail.profile.resume.originalName})
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <div>
                <h4 className="font-semibold mb-2">
                  Applications ({selectedDetail.applications?.length || 0})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {(selectedDetail.applications || []).map((a) => (
                    <div
                      key={a._id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold">{a.internship?.title}</p>
                        <p className="text-slate-500">
                          {a.internship?.companyName} • Applied {formatDate(a.submittedAt)}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
