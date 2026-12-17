import { Database, Lock, Server, Layers, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-3xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 text-xs font-semibold uppercase tracking-wider">
          MERN Stack Lab Exhibition
        </span>
        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          About Internship Application Manager
        </h1>
        <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
          Engineered as a full-stack, database-driven SaaS application using MongoDB, Express.js,
          React 18 (Vite + Tailwind CSS), and Node.js. Every business constraint—from duplicate
          application prevention to interview conflict detection and status transition state
          machines—is enforced on the backend.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: Database,
            title: '10 Normalized MongoDB Collections',
            body: 'Users, StudentProfiles, Internships, Applications (with embedded statusHistory & compound unique index), Interviews, Offers, InternshipProgress, CompletionRecords, Notifications, and ActivityLogs.'
          },
          {
            icon: Lock,
            title: 'Security & Access Control',
            body: 'JWT authentication, bcryptjs hashing, strict RBAC middleware, Helmet HTTP headers, CORS origin restrictions, auth rate limiting, input sanitization, and access-controlled private documents.'
          },
          {
            icon: Server,
            title: 'Modular REST API & Validation',
            body: 'Zod schemas validate every payload across 12 modular API routers (/api/auth, /api/students, /api/internships, /api/applications, /api/interviews, /api/offers, /api/progress, /api/completions, /api/notifications, /api/analytics, /api/reports).'
          },
          {
            icon: Layers,
            title: 'Production SaaS UI/UX',
            body: 'Responsive light/dark interface with Recharts analytics, React Hook Form + Zod client validation, loading skeletons, confirmation dialogs, and toast notifications.'
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="card p-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {card.body}
              </p>
            </div>
          );
        })}
      </div>

      <div className="card p-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-0">
        <div>
          <h3 className="text-xl font-bold">Ready to explore the live platform?</h3>
          <p className="text-sm text-indigo-100 mt-1">
            Sign in as a student or placement administrator to test the complete lifecycle.
          </p>
        </div>
        <Link
          to="/login"
          className="px-5 py-2.5 rounded-lg bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 transition inline-flex items-center gap-2 shrink-0"
        >
          Go to Login
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
