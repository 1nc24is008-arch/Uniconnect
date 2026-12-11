import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Moon,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { UserRole } from '../types/university';

const ROLE_OPTIONS: { value: UserRole; label: string; hint: string }[] = [
  { value: 'student', label: 'Student', hint: 'Attendance, courses, exams, fees & grievances' },
  { value: 'faculty', label: 'Faculty', hint: 'Mark attendance, enter marks, assignments' },
  { value: 'parent', label: 'Parent', hint: 'Read-only ward attendance, grades & fees' },
  { value: 'admin', label: 'Administrator', hint: 'KPIs, policies, timetable, integrations' },
];

export const LoginPage: React.FC = () => {
  const { state, login } = useUniversity();
  const { theme, toggleTheme, showToast } = useUI();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('aarav.24cs01@nagarjuna.edu.in');
  const [password, setPassword] = useState('Student@123');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleRoleSelect = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    const firstUser = state.users.find((u) => u.role === nextRole);
    if (firstUser) {
      setEmail(firstUser.email);
      setPassword(firstUser.password);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid university or registered email address.');
      return;
    }
    if (!password.trim()) {
      setError('Password is required.');
      return;
    }
    const res = login(email, password, role);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      return;
    }
    showToast(`Welcome back, ${res.user?.name}`, 'success', 'Signed in to UniConnect.');
    navigate('/portal');
  };

  const handleQuickLogin = (userEmail: string, userPass: string, userRole: UserRole) => {
    setRole(userRole);
    setEmail(userEmail);
    setPassword(userPass);
    setError('');
    const res = login(userEmail, userPass, userRole);
    if (res.ok) {
      showToast(`Signed in as ${res.user?.name}`, 'success');
      navigate('/portal');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09111E] dark:text-slate-100">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Nagarjuna University</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 pb-16 pt-2 lg:grid-cols-12">
        {/* Login Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F3A] text-amber-400">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                UniConnect Sign In
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nagarjuna University Integrated Portal
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Role Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Portal Role
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {ROLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleRoleSelect(opt.value)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      role === opt.value
                        ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className="block text-xs font-semibold">{opt.label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {ROLE_OPTIONS.find((r) => r.value === role)?.hint}
              </p>
            </div>

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                University / Registered Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="name@nagarjuna.edu.in"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-2.5 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <KeyRound className="h-4 w-4" />
              <span>Sign In as {ROLE_OPTIONS.find((r) => r.value === role)?.label}</span>
            </button>
          </form>
        </div>

        {/* Seeded Demo Credentials Directory */}
        <div className="rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Demo Access Directory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any seeded account below for one-click sign-in across all 4 roles.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {state.users.length} Seeded Accounts
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">User</th>
                  <th className="py-2.5 pr-3 font-semibold">Role · Dept</th>
                  <th className="py-2.5 pr-3 font-semibold">Email</th>
                  <th className="py-2.5 pr-3 font-semibold">Password</th>
                  <th className="py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                      <div>{u.name}</div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {u.id}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                      <span className="capitalize font-medium">{u.role}</span>
                      {u.department ? ` · ${u.department}` : ''}
                      {u.linkedStudentId ? ` · Ward ${u.linkedStudentId}` : ''}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {u.email}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {u.password}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleQuickLogin(u.email, u.password, u.role)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white dark:border-slate-700 dark:text-amber-400 dark:hover:bg-amber-500 dark:hover:text-slate-950 whitespace-nowrap"
                      >
                        <UserCheck className="h-3 w-3" />
                        <span>Sign In</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
