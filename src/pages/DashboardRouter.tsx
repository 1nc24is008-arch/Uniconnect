import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Megaphone,
  MessageSquareWarning,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import {
  calculateCourseAttendance,
  calculateOverallAttendance,
  calculateSGPA,
  exportToCSV,
  formatINR,
  formatShortDate,
} from '../utils/helpers';

export const DashboardRouter: React.FC = () => {
  const { currentUser } = useUniversity();
  if (!currentUser) return null;

  if (currentUser.role === 'student') return <StudentDashboard studentId={currentUser.id} isParentView={false} />;
  if (currentUser.role === 'parent') {
    return (
      <StudentDashboard
        studentId={currentUser.linkedStudentId || 'NU24CSE001'}
        isParentView={true}
      />
    );
  }
  if (currentUser.role === 'faculty') return <FacultyDashboard />;
  return <AdminDashboard />;
};

const StudentDashboard: React.FC<{ studentId: string; isParentView: boolean }> = ({
  studentId,
  isParentView,
}) => {
  const { state, currentUser } = useUniversity();
  const student = state.users.find((u) => u.id === studentId);
  const deptPolicy = state.departments.find((d) => d.code === student?.department);
  const threshold = deptPolicy?.attendanceThreshold ?? 75;

  const enrolledCourses = useMemo(
    () => state.courses.filter((c) => c.enrolledStudentIds.includes(studentId)),
    [state.courses, studentId]
  );

  const condonationByCourse = useMemo(() => {
    const map: Record<string, number> = {};
    state.condonationRequests
      .filter((r) => r.studentId === studentId && r.status === 'Approved')
      .forEach((r) => {
        map[r.courseId] = (map[r.courseId] || 0) + r.sessionsRequested;
      });
    return map;
  }, [state.condonationRequests, studentId]);

  const overallAtt = useMemo(
    () => calculateOverallAttendance(studentId, enrolledCourses, state.attendanceSessions, condonationByCourse),
    [studentId, enrolledCourses, state.attendanceSessions, condonationByCourse]
  );

  const courseAttendanceData = useMemo(
    () =>
      enrolledCourses.map((c) => {
        const stat = calculateCourseAttendance(
          studentId,
          c.id,
          state.attendanceSessions,
          condonationByCourse[c.id] || 0
        );
        return {
          code: c.code,
          title: c.title,
          percentage: stat.percentage,
          attended: stat.attended,
          total: stat.total,
        };
      }),
    [enrolledCourses, studentId, state.attendanceSessions, condonationByCourse]
  );

  const lowSubjects = courseAttendanceData.filter((c) => c.total > 0 && c.percentage < threshold);

  const studentMarks = state.marks.filter((m) => m.studentId === studentId);
  const currentSGPA = useMemo(
    () => calculateSGPA(studentMarks, state.courses, state.departments) || student?.academicHistory?.slice(-1)[0]?.sgpa || 0,
    [studentMarks, state.courses, state.departments, student]
  );

  const invoice = state.feeInvoices.find((f) => f.studentId === studentId);
  const pendingFee = invoice ? Math.max(0, invoice.totalAmount - invoice.paidAmount) : 0;

  const upcomingExams = useMemo(() => {
    const enrolledIds = new Set(enrolledCourses.map((c) => c.id));
    return state.examSchedules.filter((ex) => enrolledIds.has(ex.courseId) && ex.status === 'Scheduled');
  }, [state.examSchedules, enrolledCourses]);

  const todayTimetable = useMemo(() => {
    const enrolledIds = new Set(enrolledCourses.map((c) => c.id));
    return state.timetable.filter((t) => enrolledIds.has(t.courseId)).slice(0, 4);
  }, [state.timetable, enrolledCourses]);

  const relevantAnnouncements = useMemo(
    () =>
      state.announcements
        .filter(
          (a) =>
            a.targetScope === 'All' ||
            (a.targetScope === 'Department' && a.targetDepartment === student?.department)
        )
        .slice(0, 3),
    [state.announcements, student?.department]
  );

  if (!student) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        No linked student record found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1F3A] font-mono text-base font-bold text-amber-400">
            {student.avatarInitials}
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isParentView
                ? `Parent Read-Only View (${currentUser?.name} · ${currentUser?.relation || 'Guardian'})`
                : 'Student Academic Overview'}
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {student.name}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              {student.rollNumber} · {student.department} · Semester {student.semester} · Batch{' '}
              {student.batch}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!isParentView && (
            <Link
              to="/portal/courses"
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Course Registration
            </Link>
          )}
          <Link
            to="/portal/fees"
            className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            {isParentView ? 'View Fee Ledger' : 'Pay Fees / Receipts'}
          </Link>
        </div>
      </div>

      {/* Low Attendance Alert */}
      {(overallAtt.percentage < threshold || lowSubjects.length > 0) && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <p className="text-sm font-semibold">
                Low Attendance Warning — {student.department} Policy Requires {threshold}%
              </p>
              <p className="mt-0.5 text-xs text-red-800 dark:text-red-300">
                {lowSubjects.length > 0
                  ? `Below threshold in: ${lowSubjects
                      .map((s) => `${s.code} (${s.percentage}%)`)
                      .join(', ')}.`
                  : `Overall attendance is ${overallAtt.percentage}%.`}{' '}
                {isParentView
                  ? 'Please review with your ward and monitor condonation status.'
                  : 'Submit an attendance condonation request if you have valid medical or duty documentation.'}
              </p>
            </div>
          </div>
          <Link
            to="/portal/attendance"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
          >
            <span>{isParentView ? 'Inspect Attendance' : 'Apply Condonation'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Overall Attendance</span>
            <ClipboardCheck className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              overallAtt.percentage < threshold
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {overallAtt.percentage}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {overallAtt.attended}/{overallAtt.total} sessions · Target {threshold}%
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Credits Earned / Required</span>
            <BookOpen className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {student.creditsEarned ?? 0} / {student.creditsRequired ?? 160}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {enrolledCourses.reduce((s, c) => s + c.credits, 0)} credits active this semester
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>SGPA / Cumulative CGPA</span>
            <GraduationCap className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {currentSGPA.toFixed(2)} / {(student.cgpa ?? 0).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            10-point Nagarjuna University scale
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pending Fee Balance</span>
            <Wallet className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              pendingFee > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatINR(pendingFee)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {pendingFee > 0 && invoice ? `Due by ${formatShortDate(invoice.dueDate)}` : 'All semester dues cleared'}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Subject-wise Attendance vs {threshold}% Threshold
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Includes approved condonation adjustments
              </p>
            </div>
            <Link
              to="/portal/attendance"
              className="text-xs font-semibold text-[#0B1F3A] hover:underline dark:text-amber-400"
            >
              Details
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseAttendanceData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => [`${value ?? 0}%`, 'Attendance']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine y={threshold} stroke="#D97706" strokeDasharray="4 4" />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                  {courseAttendanceData.map((entry) => (
                    <Cell
                      key={entry.code}
                      fill={entry.percentage < threshold ? '#DC2626' : '#0B1F3A'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Semester SGPA Progression
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Academic performance trajectory across terms
              </p>
            </div>
            <Link
              to="/portal/exams"
              className="text-xs font-semibold text-[#0B1F3A] hover:underline dark:text-amber-400"
            >
              Marksheet
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={(student.academicHistory || []).map((h) => ({
                  sem: `Sem ${h.semester}`,
                  sgpa: h.sgpa,
                }))}
                margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="sem" tick={{ fontSize: 12 }} />
                <YAxis domain={[6, 10]} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="sgpa"
                  stroke="#C8921F"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0B1F3A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Schedule, Upcoming Exams, Announcements */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Weekly Class Schedule
            </h3>
            <CalendarClock className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {todayTimetable.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No classes scheduled.</p>
            ) : (
              todayTimetable.map((slot) => {
                const c = state.courses.find((cr) => cr.id === slot.courseId);
                const rm = state.classrooms.find((r) => r.id === slot.roomId);
                return (
                  <div key={slot.id} className="py-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0B1F3A] dark:text-amber-400">
                        {c?.code} · {slot.day}
                      </span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {slot.startTime}–{slot.endTime}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                      {c?.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{rm?.name}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming Examinations
            </h3>
            <FileSpreadsheet className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingExams.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No upcoming exams.</p>
            ) : (
              upcomingExams.slice(0, 4).map((ex) => {
                const c = state.courses.find((cr) => cr.id === ex.courseId);
                return (
                  <div key={ex.id} className="py-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {c?.code} · {ex.examType}
                      </span>
                      <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                        {formatShortDate(ex.date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{c?.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ex.timeSlot} · {ex.room}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Campus Announcements
            </h3>
            <Megaphone className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {relevantAnnouncements.map((ann) => (
              <div key={ann.id} className="py-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#0B1F3A] dark:text-amber-400">
                    {ann.category}
                  </span>
                  <span className="tabular-nums">{formatShortDate(ann.createdAt)}</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {ann.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {ann.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const FacultyDashboard: React.FC = () => {
  const { state, currentUser } = useUniversity();
  if (!currentUser) return null;

  const allocatedCourses = state.courses.filter((c) => c.facultyId === currentUser.id);
  const weeklyHours = allocatedCourses.reduce((s, c) => s + c.weeklyHours, 0);
  const pendingCondonations = state.condonationRequests.filter((r) => {
    const c = state.courses.find((cr) => cr.id === r.courseId);
    return r.status === 'Pending' && c?.facultyId === currentUser.id;
  }).length;
  const facultySlots = state.timetable.filter((t) => t.facultyId === currentUser.id);

  const courseChartData = allocatedCourses.map((c) => ({
    code: c.code,
    enrolled: c.enrolledStudentIds.length,
    capacity: c.maxSeats,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Faculty Academic Workbench
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {currentUser.name}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            {currentUser.designation} · {currentUser.department} · {currentUser.specialization}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/portal/attendance"
            className="rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            Mark Attendance
          </Link>
          <Link
            to="/portal/exams"
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Enter Marks
          </Link>
          <Link
            to="/portal/notices"
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Post Notice / Assignment
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Allocated Subjects</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {allocatedCourses.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Active Odd Semester 2026–27</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Weekly Teaching Workload</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {weeklyHours} / {currentUser.maxWeeklyHours || 16} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Lectures & Labs combined</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pending Condonations</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {pendingCondonations}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Awaiting faculty review</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Enrolled Learners</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {allocatedCourses.reduce((s, c) => s + c.enrolledStudentIds.length, 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Across {allocatedCourses.length} sections</p>
        </div>
      </div>

      {/* Subjects & Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Allocated Courses & Teaching Schedule
          </h3>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {allocatedCourses.map((c) => {
              const slots = facultySlots.filter((s) => s.courseId === c.id);
              return (
                <div key={c.id} className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {c.code} · {c.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.department} Sem {c.semester} · {c.type} · {c.credits} Credits ·{' '}
                      {c.enrolledStudentIds.length}/{c.maxSeats} Enrolled
                    </p>
                  </div>
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                    {slots.length > 0
                      ? slots.map((s) => `${s.day} ${s.startTime}`).join(' · ')
                      : 'Flexible Studio'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Enrollment Fill by Course
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Current roster vs seat capacity</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseChartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="enrolled" name="Enrolled" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="capacity" name="Seat Cap" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminDashboard: React.FC = () => {
  const { state } = useUniversity();
  const { showToast } = useUI();

  const students = state.users.filter((u) => u.role === 'student');
  const faculty = state.users.filter((u) => u.role === 'faculty');
  const totalFeeCollected = state.feeInvoices.reduce((s, f) => s + f.paidAmount, 0);
  const totalFeeBilled = state.feeInvoices.reduce((s, f) => s + f.totalAmount, 0);
  const totalFeePending = Math.max(0, totalFeeBilled - totalFeeCollected);
  const openGrievances = state.grievances.filter(
    (g) => g.status === 'Submitted' || g.status === 'In Review'
  ).length;

  const avgCampusAttendance = useMemo(() => {
    if (students.length === 0) return 0;
    const sum = students.reduce((acc, st) => {
      const enrolled = state.courses.filter((c) => c.enrolledStudentIds.includes(st.id));
      const stat = calculateOverallAttendance(st.id, enrolled, state.attendanceSessions);
      return acc + stat.percentage;
    }, 0);
    return Math.round((sum / students.length) * 10) / 10;
  }, [students, state.courses, state.attendanceSessions]);

  const deptAnalytics = useMemo(
    () =>
      state.departments.map((dept) => {
        const deptStudents = students.filter((s) => s.department === dept.code);
        const deptStudentIds = new Set(deptStudents.map((s) => s.id));
        const collected = state.feeInvoices
          .filter((i) => deptStudentIds.has(i.studentId))
          .reduce((s, i) => s + i.paidAmount, 0);
        const pending = state.feeInvoices
          .filter((i) => deptStudentIds.has(i.studentId))
          .reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
        return {
          department: dept.code,
          threshold: dept.attendanceThreshold,
          collectedLakh: Math.round((collected / 1000) * 10) / 10,
          pendingLakh: Math.round((pending / 1000) * 10) / 10,
        };
      }),
    [state.departments, students, state.feeInvoices]
  );

  const handleExportSummaryCSV = () => {
    exportToCSV(
      'Nagarjuna_University_KPI_Summary.csv',
      ['Roll Number', 'Student Name', 'Department', 'Semester', 'CGPA', 'Fee Paid (INR)', 'Fee Pending (INR)'],
      students.map((st) => {
        const inv = state.feeInvoices.find((f) => f.studentId === st.id);
        return [
          st.rollNumber || st.id,
          st.name,
          st.department || '-',
          st.semester || 1,
          st.cgpa || 0,
          inv?.paidAmount || 0,
          inv ? Math.max(0, inv.totalAmount - inv.paidAmount) : 0,
        ];
      })
    );
    showToast('CSV Report Exported', 'success', 'Downloaded Nagarjuna_University_KPI_Summary.csv');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Nagarjuna University · Registrar & Executive Console
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            University Operations Overview
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportSummaryCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV Report</span>
          </button>
          <Link
            to="/portal/policies"
            className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            Department Policies
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Students</span>
            <Users className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {students.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across 5 schools</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Faculty</span>
            <GraduationCap className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {faculty.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{state.courses.length} active courses</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Avg Attendance</span>
            <ClipboardCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {avgCampusAttendance}%
          </p>
          <p className="mt-1 text-xs text-slate-500">{state.attendanceSessions.length} logged sessions</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Fees Collected</span>
            <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatINR(totalFeeCollected)}
          </p>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 tabular-nums">
            Pending: {formatINR(totalFeePending)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Open Grievances</span>
            <MessageSquareWarning className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {openGrievances}
          </p>
          <p className="mt-1 text-xs text-slate-500">{state.grievances.length} total tickets</p>
        </div>
      </div>

      {/* Charts + Stakeholder Feedback */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Fee Collection vs Pending by Department (₹ in Thousands)
          </h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptAnalytics} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val) => [`₹${val ?? 0}k`, '']} />
                <Bar dataKey="collectedLakh" name="Collected (₹k)" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pendingLakh" name="Pending (₹k)" fill="#C8921F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Stakeholder Feedback
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Collected via floating release widget
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0B1F3A] dark:text-amber-400 tabular-nums">
              {state.feedbackList.length} entries
            </span>
          </div>
          <div className="mt-3 max-h-60 space-y-3 overflow-y-auto pr-1">
            {state.feedbackList.map((fb) => (
              <div
                key={fb.id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {fb.userName} ({fb.userRole})
                  </span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {fb.rating}/5 ★
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {fb.area} · {formatShortDate(fb.createdAt)}
                </p>
                <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">{fb.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Admin Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/portal/directory"
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0B1F3A] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-500"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">User Directory</p>
            <p className="text-xs text-slate-500">Register students & assign roles</p>
          </div>
          <CheckCircle2 className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
        </Link>
        <Link
          to="/portal/timetable"
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0B1F3A] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-500"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Timetable Clash Check</p>
            <p className="text-xs text-slate-500">{state.timetable.length} scheduled slots</p>
          </div>
          <CalendarClock className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
        </Link>
        <Link
          to="/portal/integrations"
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0B1F3A] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-500"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Campus Integrations</p>
            <p className="text-xs text-slate-500">
              {state.integrations.filter((i) => i.connected).length}/{state.integrations.length} active
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
        </Link>
        <Link
          to="/portal/fees"
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0B1F3A] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-500"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Fee Defaulters List</p>
            <p className="text-xs text-slate-500">Collection report & CSV export</p>
          </div>
          <Wallet className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
        </Link>
      </div>
    </div>
  );
};
