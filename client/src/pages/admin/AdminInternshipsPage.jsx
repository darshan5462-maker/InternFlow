import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Archive, Briefcase, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import {
  INTERNSHIP_CATEGORIES,
  OPPORTUNITY_STATUSES,
  WORK_MODES
} from '../../utils/constants';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pagination from '../../components/ui/Pagination';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

const EMPTY_FORM = {
  title: '',
  companyName: '',
  companyLogoUrl: '',
  description: '',
  requiredSkills: '',
  category: 'Software Engineering',
  location: '',
  workMode: 'Hybrid',
  isPaid: true,
  stipendAmount: 20000,
  stipendPeriod: 'Month',
  duration: '3 Months',
  durationMonths: 3,
  openings: 2,
  deadline: '',
  startDate: '',
  endDate: '',
  minCgpa: 0,
  eligibleDepartments: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  status: 'Open'
};

export default function AdminInternshipsPage() {
  const [internships, setInternships] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', status: '', page: 1 });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [logoFile, setLogoFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInternships = async (curr = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: curr.page, limit: 12 });
      if (curr.q) params.set('q', curr.q);
      if (curr.status) params.set('status', curr.status);
      const { data } = await api.get(`/internships?${params.toString()}`);
      setInternships(data.data || []);
      setMeta(data.meta || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInternships();
  }, [filters.page, filters.status]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setLogoFile(null);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title || '',
      companyName: item.companyName || '',
      companyLogoUrl: item.companyLogoUrl || '',
      description: item.description || '',
      requiredSkills: (item.requiredSkills || []).join(', '),
      category: item.category || 'Software Engineering',
      location: item.location || '',
      workMode: item.workMode || 'Hybrid',
      isPaid: item.isPaid ?? true,
      stipendAmount: item.stipend?.amount ?? 0,
      stipendPeriod: item.stipend?.period || 'Month',
      duration: item.duration || '3 Months',
      durationMonths: item.durationMonths || 3,
      openings: item.openings || 1,
      deadline: item.deadline ? item.deadline.slice(0, 10) : '',
      startDate: item.startDate ? item.startDate.slice(0, 10) : '',
      endDate: item.endDate ? item.endDate.slice(0, 10) : '',
      minCgpa: item.eligibility?.minCgpa ?? 0,
      eligibleDepartments: (item.eligibility?.eligibleDepartments || []).join(', '),
      contactName: item.contactInfo?.name || '',
      contactEmail: item.contactInfo?.email || '',
      contactPhone: item.contactInfo?.phone || '',
      status: item.status || 'Open'
    });
    setLogoFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        companyName: form.companyName,
        companyLogoUrl: form.companyLogoUrl,
        description: form.description,
        requiredSkills: form.requiredSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        category: form.category,
        location: form.location,
        workMode: form.workMode,
        isPaid: Boolean(form.isPaid),
        stipend: {
          amount: form.isPaid ? Number(form.stipendAmount) || 0 : 0,
          currency: 'INR',
          period: form.isPaid ? form.stipendPeriod : 'Unpaid'
        },
        duration: form.duration,
        durationMonths: Number(form.durationMonths) || 3,
        openings: Number(form.openings) || 1,
        deadline: form.deadline,
        startDate: form.startDate,
        endDate: form.endDate,
        eligibility: {
          minCgpa: Number(form.minCgpa) || 0,
          eligibleDepartments: form.eligibleDepartments
            .split(',')
            .map((d) => d.trim())
            .filter(Boolean)
        },
        contactInfo: {
          name: form.contactName,
          email: form.contactEmail,
          phone: form.contactPhone
        },
        status: form.status
      };

      let body = payload;
      if (logoFile) {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => {
          fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        });
        fd.append('companyLogo', logoFile);
        body = fd;
      }

      if (editingId) {
        await api.put(`/internships/${editingId}`, body);
        toast.success('Internship updated');
      } else {
        await api.post('/internships', body);
        toast.success('Internship opportunity created');
      }
      setModalOpen(false);
      loadInternships();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveOrDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(
        `/internships/${deleteTarget.item._id}?mode=${deleteTarget.mode}`
      );
      toast.success(data.message);
      setDeleteTarget(null);
      loadInternships();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Internship Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create, edit, archive, or delete internship postings. Expired opportunities auto-close.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" />
          New Internship
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const next = { ...filters, page: 1 };
          setFilters(next);
          loadInternships(next);
        }}
        className="card p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by role, company, or location..."
            className="input-field pl-10"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        <select
          className="input-field sm:w-44"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
        >
          <option value="">All Statuses</option>
          {OPPORTUNITY_STATUSES.map((s) => (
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
      ) : internships.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No internships found"
          description="Create your first internship opportunity for students."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              Create Internship
            </button>
          }
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Title &amp; Company</th>
                    <th className="px-5 py-3.5">Mode &amp; Stipend</th>
                    <th className="px-5 py-3.5">Deadline</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {internships.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-xs text-slate-500">
                          {item.companyName} • {item.category}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p>
                          {item.workMode} • {item.openings} openings
                        </p>
                        <p className="text-slate-500">
                          {formatStipend(item.isPaid, item.stipend)}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {formatDate(item.deadline)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {item.status !== 'Archived' && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ item, mode: 'archive' })}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                            title="Archive"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ item, mode: 'delete' })}
                          className="btn-secondary px-2.5 py-1.5 text-xs text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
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
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Internship Opportunity' : 'Create Internship Opportunity'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Internship Title</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Company Name</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {INTERNSHIP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Work Mode</label>
              <select
                className="input-field"
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value })}
              >
                {WORK_MODES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Location</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Status</label>
              <select
                className="input-field"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {OPPORTUNITY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Description (min 20 characters)</label>
            <textarea
              rows={3}
              required
              minLength={20}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Required Skills (comma-separated)</label>
              <input
                type="text"
                required
                placeholder="React, Node.js, MongoDB"
                className="input-field"
                value={form.requiredSkills}
                onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Duration Label</label>
              <input
                type="text"
                required
                placeholder="6 Months"
                className="input-field"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Number of Openings</label>
              <input
                type="number"
                min="1"
                required
                className="input-field"
                value={form.openings}
                onChange={(e) => setForm({ ...form, openings: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Compensation Type</label>
              <select
                className="input-field"
                value={form.isPaid ? 'paid' : 'unpaid'}
                onChange={(e) => setForm({ ...form, isPaid: e.target.value === 'paid' })}
              >
                <option value="paid">Paid Internship</option>
                <option value="unpaid">Unpaid Internship</option>
              </select>
            </div>
            <div>
              <label className="label-text">Stipend Amount (INR)</label>
              <input
                type="number"
                min="0"
                disabled={!form.isPaid}
                className="input-field"
                value={form.stipendAmount}
                onChange={(e) => setForm({ ...form, stipendAmount: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Stipend Period</label>
              <select
                disabled={!form.isPaid}
                className="input-field"
                value={form.stipendPeriod}
                onChange={(e) => setForm({ ...form, stipendPeriod: e.target.value })}
              >
                <option value="Month">Month</option>
                <option value="Week">Week</option>
                <option value="Lump Sum">Lump Sum</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Application Deadline</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Internship Start Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Internship End Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Min CGPA Eligibility</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                className="input-field"
                value={form.minCgpa}
                onChange={(e) => setForm({ ...form, minCgpa: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Eligible Departments (optional)</label>
              <input
                type="text"
                placeholder="Computer Science, IT"
                className="input-field"
                value={form.eligibleDepartments}
                onChange={(e) => setForm({ ...form, eligibleDepartments: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Company Logo (Optional Image)</label>
              <input
                type="file"
                accept="image/*"
                className="input-field py-1.5 text-xs"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Contact Name</label>
              <input
                type="text"
                className="input-field"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Contact Email</label>
              <input
                type="email"
                className="input-field"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Contact Phone</label>
              <input
                type="text"
                className="input-field"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Internship'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleArchiveOrDelete}
        loading={deleting}
        title={deleteTarget?.mode === 'delete' ? 'Delete Internship' : 'Archive Internship'}
        message={
          deleteTarget?.mode === 'delete'
            ? `Delete "${deleteTarget?.item?.title}"? If applications exist, it will be archived safely instead.`
            : `Archive "${deleteTarget?.item?.title}" so students can no longer apply?`
        }
        confirmText={deleteTarget?.mode === 'delete' ? 'Delete / Archive' : 'Archive'}
      />
    </div>
  );
}
