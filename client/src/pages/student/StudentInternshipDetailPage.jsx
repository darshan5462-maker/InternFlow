import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  MapPin,
  Send,
  Users
} from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { formatDate, formatStipend, getErrorMessage } from '../../utils/formatters';

export default function StudentInternshipDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async () => {
    try {
      const { data } = await api.get(`/internships/${id}`);
      setDetail(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/applications', {
        internshipId: id,
        coverLetter
      });
      toast.success('Application submitted successfully!');
      setApplyOpen(false);
      navigate(`/student/applications/${data.data._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="card p-10 text-center text-slate-500">Loading internship details...</div>;
  }

  if (!detail?.internship) {
    return (
      <div className="card p-10 text-center">
        <p className="text-slate-500">Internship not found.</p>
        <Link to="/student/internships" className="btn-secondary mt-4">
          Back to Opportunities
        </Link>
      </div>
    );
  }

  const { internship, myApplication, eligibilityCheck, applicantCount } = detail;
  const isClosed = internship.status !== 'Open' || new Date(internship.deadline) < new Date();
  const canApply = !myApplication && !isClosed && eligibilityCheck?.eligible !== false;

  return (
    <div className="space-y-6">
      <Link
        to="/student/internships"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Opportunities
      </Link>

      <div className="card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                <Building2 className="w-4 h-4" />
                {internship.companyName}
              </span>
              <StatusBadge status={internship.status} />
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium">
                {internship.category}
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {internship.title}
            </h1>
          </div>

          <div className="shrink-0">
            {myApplication ? (
              <Link
                to={`/student/applications/${myApplication._id}`}
                className="btn-secondary"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Applied ({myApplication.status}) — View Application
              </Link>
            ) : (
              <button
                type="button"
                disabled={!canApply}
                onClick={() => setApplyOpen(true)}
                className="btn-primary px-6 py-3"
              >
                <Send className="w-4 h-4" />
                {isClosed ? 'Applications Closed' : 'Apply Now'}
              </button>
            )}
          </div>
        </div>

        {/* Eligibility Banner */}
        {!myApplication && eligibilityCheck && !eligibilityCheck.eligible && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex items-start gap-3 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Eligibility Requirements Not Met</p>
              <ul className="mt-1 list-disc list-inside text-xs space-y-0.5">
                {eligibilityCheck.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <Link to="/student/profile" className="underline text-xs font-semibold mt-1 inline-block">
                Update your Student Profile →
              </Link>
            </div>
          </div>
        )}

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Location
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              {internship.location} ({internship.workMode})
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5" /> Stipend
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              {formatStipend(internship.isPaid, internship.stipend)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Duration
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              {internship.duration}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Apply By
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              {formatDate(internship.deadline)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Openings / Applicants
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              {internship.openings} openings • {applicantCount} applied
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Role Description
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {internship.description}
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Required Skills
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {(internship.requiredSkills || []).map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                Eligibility &amp; Schedule
              </h3>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <li>Minimum CGPA: {internship.eligibility?.minCgpa || 'No minimum'}</li>
                <li>
                  Departments:{' '}
                  {internship.eligibility?.eligibleDepartments?.length
                    ? internship.eligibility.eligibleDepartments.join(', ')
                    : 'All departments'}
                </li>
                <li>
                  Internship Dates: {formatDate(internship.startDate)} to{' '}
                  {formatDate(internship.endDate)}
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                Recruiter Contact
              </h3>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <li>Contact: {internship.contactInfo?.name || internship.companyName}</li>
                <li>Email: {internship.contactInfo?.email || '—'}</li>
                <li>Posted on: {formatDate(internship.postedDate)}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${internship.title}`}
        subtitle={`${internship.companyName} • Your latest uploaded PDF resume will be attached automatically.`}
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="label-text">Cover Letter / Statement of Interest</label>
            <textarea
              rows={5}
              placeholder="Highlight relevant projects, coursework, and why you are a great fit..."
              className="input-field"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setApplyOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
