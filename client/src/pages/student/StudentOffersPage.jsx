import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, ExternalLink, FileBadge2, XCircle } from 'lucide-react';
import api, { getFileUrl } from '../../services/api';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function StudentOffersPage() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [decisionModal, setDecisionModal] = useState(null); // { offer, decision }
  const [responseNote, setResponseNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOffers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/offers');
      setOffers(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleRespond = async (e) => {
    e.preventDefault();
    if (!decisionModal) return;
    setSubmitting(true);
    try {
      await api.patch(`/offers/${decisionModal.offer._id}/respond`, {
        decision: decisionModal.decision,
        responseNote
      });
      toast.success(
        decisionModal.decision === 'Accepted'
          ? 'Offer accepted! Internship progress tracking has started.'
          : 'Offer declined.'
      );
      setDecisionModal(null);
      setResponseNote('');
      loadOffers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Received Offers</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review offer terms, download offer letters, and accept or decline before the deadline.
        </p>
      </div>

      {loading ? (
        <SkeletonTable rows={3} />
      ) : offers.length === 0 ? (
        <EmptyState
          icon={FileBadge2}
          title="No offers received yet"
          description="Once you are selected and an administrator releases an offer, it will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {offers.map((offer) => {
            const isExpired =
              offer.status === 'Expired' || new Date(offer.expirationDate) < new Date();
            const canRespond = offer.status === 'Released' && !isExpired;
            const letterUrl = getFileUrl(offer.offerLetter);

            return (
              <div key={offer._id} className="card p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {offer.internship?.companyName}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {offer.internship?.title}
                    </h2>
                  </div>
                  <StatusBadge status={isExpired && offer.status === 'Released' ? 'Expired' : offer.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
                  <div>
                    <p className="text-slate-400">Offered Stipend</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {formatStipend(true, offer.offeredStipend)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Duration</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {offer.duration}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Joining Date</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {formatDate(offer.joiningDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Respond Before</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {formatDate(offer.expirationDate)}
                    </p>
                  </div>
                </div>

                {offer.terms && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{offer.terms}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {letterUrl ? (
                    <a
                      href={letterUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary text-xs"
                    >
                      View Offer Letter PDF
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">No PDF attached</span>
                  )}

                  {canRespond && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDecisionModal({ offer, decision: 'Rejected' });
                          setResponseNote('');
                        }}
                        className="btn-secondary text-xs text-red-600 dark:text-red-400"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDecisionModal({ offer, decision: 'Accepted' });
                          setResponseNote('');
                        }}
                        className="btn-primary text-xs bg-emerald-600 hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Accept Offer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={
          decisionModal?.decision === 'Accepted'
            ? 'Accept Internship Offer'
            : 'Reject Internship Offer'
        }
        subtitle={
          decisionModal
            ? `${decisionModal.offer.internship?.title} at ${decisionModal.offer.internship?.companyName}`
            : ''
        }
      >
        <form onSubmit={handleRespond} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {decisionModal?.decision === 'Accepted'
              ? 'By accepting this offer, your internship onboarding and progress tracker will be initialized automatically.'
              : 'Are you sure you want to decline this offer? This decision cannot be reversed.'}
          </p>
          <div>
            <label className="label-text">Optional Note</label>
            <textarea
              rows={3}
              placeholder="Add an optional note for the placement team..."
              className="input-field"
              value={responseNote}
              onChange={(e) => setResponseNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDecisionModal(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={
                decisionModal?.decision === 'Accepted'
                  ? 'btn-primary bg-emerald-600 hover:bg-emerald-700'
                  : 'btn-danger'
              }
            >
              {submitting
                ? 'Submitting...'
                : decisionModal?.decision === 'Accepted'
                ? 'Confirm Acceptance'
                : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
