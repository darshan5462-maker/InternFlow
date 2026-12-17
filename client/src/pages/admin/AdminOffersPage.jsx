import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ExternalLink, FileBadge2, Plus, Undo2 } from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminOffersPage() {
  const [offers, setOffers] = useState([]);
  const [selectedApps, setSelectedApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [offerFile, setOfferFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    applicationId: '',
    stipendAmount: 25000,
    stipendPeriod: 'Month',
    duration: '6 Months',
    joiningDate: '',
    expirationDate: '',
    terms: ''
  });

  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      if (statusFilter) params.set('status', statusFilter);

      const [offersRes, appsRes] = await Promise.all([
        api.get(`/offers?${params.toString()}`),
        api.get('/applications?status=Selected&limit=50')
      ]);
      setOffers(offersRes.data.data || []);
      setSelectedApps(appsRes.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const openCreate = () => {
    const first = selectedApps[0];
    const in10Days = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const in20Days = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setForm({
      applicationId: first?._id || '',
      stipendAmount: first?.internship?.stipend?.amount ?? 25000,
      stipendPeriod: first?.internship?.stipend?.period || 'Month',
      duration: first?.internship?.duration || '6 Months',
      joiningDate: in20Days,
      expirationDate: in10Days,
      terms: 'Standard university internship terms apply.'
    });
    setOfferFile(null);
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('stipendCurrency', 'INR');
      if (offerFile) {
        fd.append('offerLetter', offerFile);
      }
      await api.post('/offers', fd);
      toast.success('Offer released and student notified!');
      setCreateOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.patch(`/offers/${withdrawTarget._id}/withdraw`);
      toast.success('Offer withdrawn');
      setWithdrawTarget(null);
      loadData();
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Offer Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate offers for Selected candidates, attach PDF offer letters, and track responses.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            className="input-field w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Offer Statuses</option>
            <option value="Released">Released</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
            <option value="Withdrawn">Withdrawn</option>
          </select>
          <button
            type="button"
            onClick={openCreate}
            disabled={selectedApps.length === 0}
            title={
              selectedApps.length === 0
                ? 'Mark a candidate as "Selected" in Applications first'
                : 'Release new offer'
            }
            className="btn-primary shrink-0"
          >
            <Plus className="w-4 h-4" />
            Release Offer ({selectedApps.length} ready)
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : offers.length === 0 ? (
        <EmptyState
          icon={FileBadge2}
          title="No offers found"
          description="Select an applicant in Application Management before releasing an offer."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Role &amp; Company</th>
                  <th className="px-5 py-3.5">Stipend &amp; Duration</th>
                  <th className="px-5 py-3.5">Joining / Expiry</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {offers.map((o) => {
                  const letterUrl = getFileUrl(o.offerLetter);
                  return (
                    <tr key={o._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {o.student?.name}
                        </p>
                        <p className="text-xs text-slate-500">{o.student?.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{o.internship?.title}</p>
                        <p className="text-xs text-slate-500">{o.internship?.companyName}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p>{formatStipend(true, o.offeredStipend)}</p>
                        <p className="text-slate-500">{o.duration}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        <p>Join: {formatDate(o.joiningDate)}</p>
                        <p>Exp: {formatDate(o.expirationDate)}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                        {letterUrl && (
                          <a
                            href={letterUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            PDF <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {o.status === 'Released' && (
                          <button
                            type="button"
                            onClick={() => setWithdrawTarget(o)}
                            className="btn-secondary px-2.5 py-1.5 text-xs text-red-600"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Withdraw
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Release Internship Offer"
        subtitle="Select a candidate in 'Selected' status to issue an official offer."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label-text">Selected Candidate</label>
            <select
              required
              className="input-field"
              value={form.applicationId}
              onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
            >
              {selectedApps.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.student?.name} — {a.internship?.title} ({a.internship?.companyName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Stipend Amount (INR)</label>
              <input
                type="number"
                min="0"
                required
                className="input-field"
                value={form.stipendAmount}
                onChange={(e) => setForm({ ...form, stipendAmount: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Period</label>
              <select
                className="input-field"
                value={form.stipendPeriod}
                onChange={(e) => setForm({ ...form, stipendPeriod: e.target.value })}
              >
                <option value="Month">Month</option>
                <option value="Week">Week</option>
                <option value="Lump Sum">Lump Sum</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
            <div>
              <label className="label-text">Duration</label>
              <input
                type="text"
                required
                className="input-field"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Joining Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Offer Expiration Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.expirationDate}
                onChange={(e) => setForm({ ...form, expirationDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Offer Letter PDF (Optional, max 5MB)</label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="input-field py-1.5 text-xs"
              onChange={(e) => setOfferFile(e.target.files?.[0] || null)}
            />
          </div>

          <div>
            <label className="label-text">Terms &amp; Notes</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.terms}
              onChange={(e) => setForm({ ...form, terms: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Releasing...' : 'Release Offer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={handleWithdraw}
        loading={withdrawing}
        title="Withdraw Offer"
        message={`Withdraw the released offer for ${withdrawTarget?.student?.name}?`}
        confirmText="Withdraw Offer"
      />
    </div>
  );
}
