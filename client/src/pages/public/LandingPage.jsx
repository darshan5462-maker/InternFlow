import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileBadge2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react';
import api from '../../services/api';
import { formatDate, formatStipend } from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [featuredInternships, setFeaturedInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await api.get('/internships?limit=6');
        if (active) setFeaturedInternships(data.data || []);
      } catch {
        // Silent fallback if backend is offline on initial landing load
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const primaryCta = isAuthenticated
    ? isAdmin
      ? '/admin/dashboard'
      : '/student/dashboard'
    : '/register';

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950 pt-16 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              End-to-End University Internship Lifecycle Platform
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Discover, Apply &amp; Track{' '}
              <span className="text-indigo-600 dark:text-indigo-400">
                Every Internship Milestone
              </span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              A centralized MERN-stack platform uniting students and placement administrators—from
              opportunity discovery and conflict-free interview scheduling to offer decisions and
              verified completion certificates.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to={primaryCta} className="btn-primary px-6 py-3 text-base">
                {isAuthenticated ? 'Open Your Portal' : 'Get Started as Student'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                {isAuthenticated ? 'Switch Account' : 'Sign In to Portal'}
              </Link>
            </div>
          </div>

          {/* Workflow Highlights */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: ClipboardCheck,
                title: 'Validated Applications',
                desc: 'Eligibility checks, PDF resume snapshots, duplicate prevention, and strict status transitions.'
              },
              {
                icon: CalendarClock,
                title: 'Conflict-Free Interviews',
                desc: 'Real-time overlap detection for both students and interviewers with round feedback.'
              },
              {
                icon: FileBadge2,
                title: 'Digital Offer Workflow',
                desc: 'Release offer letters with deadlines; accept or decline offers with instant onboarding.'
              },
              {
                icon: Award,
                title: 'Verified Completions',
                desc: 'Track milestones, upload completion certificates, and obtain placement cell verification.'
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card p-6">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Open Opportunities Preview */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Live Internship Opportunities
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Fetched directly from MongoDB with automatic deadline enforcement.
            </p>
          </div>
          <Link
            to={isAuthenticated ? '/student/internships' : '/login'}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
          >
            Browse all opportunities
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-6 h-48 animate-pulse bg-slate-100 dark:bg-slate-900" />
            ))}
          </div>
        ) : featuredInternships.length === 0 ? (
          <div className="card p-10 text-center text-slate-500 dark:text-slate-400">
            <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-60" />
            <p>Start the backend server and run the database seed script to preview live opportunities here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredInternships.map((item) => (
              <div key={item._id} className="card p-6 flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {item.companyName}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location} ({item.workMode})
                    </span>
                    <span>{formatStipend(item.isPaid, item.stipend)}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(item.requiredSkills || []).slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Deadline: <strong className="text-slate-700 dark:text-slate-200">{formatDate(item.deadline)}</strong>
                  </span>
                  <Link
                    to={isAuthenticated ? `/student/internships/${item._id}` : '/login'}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Role Summary */}
      <section className="py-14 bg-white dark:bg-slate-900/50 border-t border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="card p-7">
            <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400 font-semibold text-sm mb-3">
              <Users className="w-4 h-4" />
              For Students
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              One Workspace From Application to Verified Certificate
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Build a rich academic profile with skills, education, and PDF resume',
                'Filter internships by stipend, work mode, skills, and deadlines',
                'Track 11-stage application status history and withdraw when eligible',
                'Record personal interview prep notes and respond to digital offers',
                'Log ongoing internship milestones and upload completion certificates'
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-7">
            <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400 font-semibold text-sm mb-3">
              <ShieldCheck className="w-4 h-4" />
              For Placement Administrators
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              Complete Governance, Conflict Checks &amp; Reporting
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Publish internships with eligibility rules and auto-expiring deadlines',
                'Review student resumes and advance candidates through valid transitions',
                'Schedule interviews with automatic student & interviewer conflict guards',
                'Release PDF offer letters and verify submitted completion certificates',
                'Analyze trends with interactive charts and export sanitized CSV reports'
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
