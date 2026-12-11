import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Moon,
  PlugZap,
  RefreshCw,
  ScrollText,
  Settings2,
  Sparkles,
  Sun,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { UserRole } from '../types/university';
import { formatDateTime } from '../utils/helpers';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/portal', label: 'Dashboard', icon: LayoutDashboard, roles: ['student', 'faculty', 'parent', 'admin'], end: true },
  { to: '/portal/attendance', label: 'Attendance', icon: ClipboardCheck, roles: ['student', 'faculty', 'parent', 'admin'] },
  { to: '/portal/courses', label: 'Courses & Electives', icon: BookOpen, roles: ['student', 'faculty', 'admin'] },
  { to: '/portal/exams', label: 'Exams & Results', icon: FileSpreadsheet, roles: ['student', 'faculty', 'parent', 'admin'] },
  { to: '/portal/fees', label: 'Fee Desk', icon: Wallet, roles: ['student', 'parent', 'admin'] },
  { to: '/portal/grievances', label: 'Grievances', icon: MessageSquareWarning, roles: ['student', 'faculty', 'admin'] },
  { to: '/portal/notices', label: 'Notices & Assignments', icon: ScrollText, roles: ['student', 'faculty', 'parent', 'admin'] },
  { to: '/portal/timetable', label: 'Timetable & Rooms', icon: CalendarClock, roles: ['student', 'faculty', 'admin'] },
  { to: '/portal/directory', label: 'Students & Faculty', icon: Users, roles: ['admin'] },
  { to: '/portal/policies', label: 'Admin Policies', icon: Settings2, roles: ['admin'] },
  { to: '/portal/integrations', label: 'Integrations', icon: PlugZap, roles: ['admin'] },
  { to: '/portal/releases', label: "What's New", icon: Sparkles, roles: ['student', 'faculty', 'parent', 'admin'] },
];

export const PortalLayout: React.FC = () => {
  const { state, currentUser, logout, markNotificationRead, markAllNotificationsRead, resetDemoData } =
    useUniversity();
  const { theme, toggleTheme, showToast, confirmAction } = useUI();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => currentUser && item.roles.includes(currentUser.role)),
    [currentUser]
  );

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return state.notifications.filter(
      (n) =>
        n.recipientIds.includes('ALL') ||
        n.recipientIds.includes(currentUser.id) ||
        currentUser.role === 'admin'
    );
  }, [state.notifications, currentUser]);

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return userNotifications.filter((n) => !n.readBy.includes(currentUser.id)).length;
  }, [userNotifications, currentUser]);

  const activeNav = visibleNav.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)
  );

  const roleLabel =
    currentUser?.role === 'admin'
      ? 'Administrator'
      : currentUser?.role === 'faculty'
      ? 'Faculty'
      : currentUser?.role === 'parent'
      ? 'Parent'
      : 'Student';

  const handleLogout = () => {
    logout();
    showToast('Signed out', 'info', 'You have been logged out of UniConnect.');
    navigate('/login');
  };

  const handleResetDemo = () => {
    confirmAction({
      title: 'Reset Portal Demo Data?',
      message:
        'This restores all seeded Nagarjuna University students, attendance logs, fee payments, and department policies back to defaults.',
      confirmLabel: 'Reset Data',
      destructive: true,
      onConfirm: () => {
        resetDemoData();
        setProfileOpen(false);
        showToast('Demo data restored', 'success', 'All university records reset to initial seed.');
      },
    });
  };

  if (!currentUser) return null;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09111E] dark:text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-[#0B1F3A] text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/portal" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block font-display text-base font-bold tracking-tight text-white">
                UniConnect
              </span>
              <span className="block truncate text-[11px] text-slate-300">
                Nagarjuna University
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-lg bg-white/5 px-3 py-2.5 text-xs">
            <p className="font-medium text-white truncate">{currentUser.name}</p>
            <p className="mt-0.5 text-slate-300 truncate">
              {roleLabel} · {currentUser.department || 'Parent Access'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0F1A2C]/95 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">Nagarjuna University</span>
              <span className="hidden text-slate-300 dark:text-slate-600 sm:inline">/</span>
              <h1 className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">
                {activeNav?.label || 'Portal'}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Theme Switch */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Notifications
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {unreadCount} unread alerts
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead(currentUser.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0B1F3A] hover:underline dark:text-amber-400"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                    {userNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-slate-500">
                        No notifications yet.
                      </div>
                    ) : (
                      userNotifications.slice(0, 10).map((n) => {
                        const isRead = n.readBy.includes(currentUser.id);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id, currentUser.id);
                              setNotifOpen(false);
                              if (n.linkTo) navigate(n.linkTo);
                            }}
                            className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                              !isRead ? 'bg-amber-50/50 dark:bg-amber-950/15' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-[#0B1F3A] dark:text-amber-400">
                                {n.category}
                              </span>
                              <span className="tabular-nums">{formatDateTime(n.createdAt)}</span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {n.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                              {n.message}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                  <div className="border-t border-slate-200 px-4 py-2.5 text-center dark:border-slate-800">
                    <Link
                      to="/portal/notices"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-[#0B1F3A] hover:underline dark:text-amber-400"
                    >
                      Open Notification Center
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-left transition-colors hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0B1F3A] font-mono text-xs font-semibold text-amber-400 dark:bg-amber-500 dark:text-slate-950">
                  {currentUser.avatarInitials}
                </span>
                <span className="hidden max-w-32 truncate text-xs font-semibold text-slate-800 dark:text-slate-100 sm:inline">
                  {currentUser.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {currentUser.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {roleLabel} · {currentUser.id}
                    </p>
                  </div>
                  <Link
                    to="/portal/releases"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span>Release Notes (v2.4.0)</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <UserCog className="h-4 w-4 text-slate-400" />
                    <span>Switch Role Account</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className="h-4 w-4 text-slate-400" />
                    <span>Reset Demo Data</span>
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
