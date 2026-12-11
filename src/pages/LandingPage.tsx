import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUI } from '../context/UIContext';

const CAPABILITIES = [
  {
    num: '01',
    title: 'Attendance & Biometric Compliance',
    desc: 'Department-specific attendance thresholds (75%–85%), RFID terminal batch sync, and online medical/duty condonation approvals.',
    icon: ClipboardCheck,
  },
  {
    num: '02',
    title: 'Credit-Based Course & Elective Window',
    desc: 'Live seat tracking across Core, Elective, and Interdisciplinary courses with automatic 18–26 credit limit validation and lock dates.',
    icon: BookOpen,
  },
  {
    num: '03',
    title: 'Examinations, Grading & Marksheets',
    desc: 'Configurable internal/external assessment weights, instant result publication notifications, SGPA/CGPA computation, and printable transcripts.',
    icon: FileSpreadsheet,
  },
  {
    num: '04',
    title: 'Fee Ledger & Instant Receipts',
    desc: 'Transparent ₹ semester fee breakdown, simulated UPI/Card/NetBanking gateway, official printable receipts, and defaulter tracking.',
    icon: Wallet,
  },
];

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme } = useUI();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09111E] dark:text-slate-100">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0B1526]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#0B1F3A] dark:text-white whitespace-nowrap shrink-0"
          >
            UniConnect
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#overview" className="hover:text-[#0B1F3A] dark:hover:text-amber-400 whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#capabilities" className="hover:text-[#0B1F3A] dark:hover:text-amber-400 whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#roles" className="hover:text-[#0B1F3A] dark:hover:text-amber-400 whitespace-nowrap shrink-0">
              Portals
            </a>
            <a href="#campus" className="hover:text-[#0B1F3A] dark:hover:text-amber-400 whitespace-nowrap shrink-0">
              Campus
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <span>Portal Login</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="overview" className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A] dark:text-amber-400">
              <GraduationCap className="h-4 w-4" />
              <span>Nagarjuna University</span>
              <span aria-hidden="true">·</span>
              <span>Academic Year 2026–27</span>
            </div>
            <h1 className="mt-4 text-balance font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Unified academic operations for students, faculty, and families.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              UniConnect brings attendance compliance, credit-based elective registration, examination
              grading, ₹ fee settlements, and student grievance resolution into one transparent campus
              workspace for Nagarjuna University.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 whitespace-nowrap"
              >
                <span>Sign In to UniConnect</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#roles"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <span>Explore Role Portals</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
              <img
                src="/src/assets/images/nagarjuna_campus_hero_1797014799645.jpg"
                alt="Nagarjuna University main sandstone academic quadrangle at golden hour"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="text-xs font-medium text-amber-300">
                  Nagarjuna Nagar · Main Academic Quadrangle
                </p>
                <p className="mt-1 font-display text-lg font-semibold">
                  Five Schools · 28 Biometric Lecture Halls · Unified Digital Registry
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Institutional Metrics Strip */}
        <div className="mt-10 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
          <div className="border-slate-200 dark:border-slate-800 md:border-r md:pr-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Departments</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums dark:text-white">
              5 Schools
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              CSE, ECE, Mech, MBA, Arts
            </p>
          </div>
          <div className="border-slate-200 dark:border-slate-800 md:border-r md:pr-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Credit System</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums dark:text-white">
              18–26 Cr
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Core & Interdisciplinary Electives
            </p>
          </div>
          <div className="border-slate-200 dark:border-slate-800 md:border-r md:pr-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Attendance Engine</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums dark:text-white">
              75% / 85%
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Policy-driven Parent Alerts
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Fee Settlement</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums dark:text-white">
              ₹ Instant
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              UPI, Card & Printable Receipts
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section
        id="capabilities"
        className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#0F1A2C]"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Academic Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Built for every campus workflow from registration to convocation.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.num}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">
                      {cap.num}.
                    </span>
                    <Icon className="h-5 w-5 text-[#0B1F3A] dark:text-slate-300" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {cap.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campus & Role Portals */}
      <section id="roles" className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div id="campus" className="lg:col-span-5">
            <div className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
              <img
                src="/src/assets/images/nagarjuna_library_arch_1797014800564.jpg"
                alt="Nagarjuna University Central Library and Digital Study Atrium"
                referrerPolicy="no-referrer"
                className="h-full min-h-[280px] w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Role-Based Access Control
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Four dedicated portals synchronized in real time.
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="font-display text-base font-semibold text-[#0B1F3A] dark:text-amber-400">
                  Student Portal
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Attendance calendar, elective registration, printable marksheets, ₹ fee payment,
                  and tracked grievance tickets.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="font-display text-base font-semibold text-[#0B1F3A] dark:text-amber-400">
                  Faculty Workbench
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Bulk attendance marking, biometric terminal sync, internal/external marks entry,
                  and assignment distribution.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="font-display text-base font-semibold text-[#0B1F3A] dark:text-amber-400">
                  Parent View
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Read-only oversight of ward attendance alerts, semester grades, fee dues, and
                  official campus notices.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="font-display text-base font-semibold text-[#0B1F3A] dark:text-amber-400">
                  Registrar & Admin
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Department policies, timetable clash detection, CSV fee reports, external LMS &
                  biometric integrations.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>Interactive demo accounts ready for all 4 university roles.</span>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A] hover:underline dark:text-amber-400 whitespace-nowrap"
              >
                <span>Open Login</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-[#0B1526]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
            <span>UniConnect · Nagarjuna University, Nagarjuna Nagar, Andhra Pradesh</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
              Portal Sign In
            </Link>
            <span>Academic Session 2026–27</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
