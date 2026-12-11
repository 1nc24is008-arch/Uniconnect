import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Lock, Plus, Unlock } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { CourseType, DepartmentCode } from '../types/university';
import { formatShortDate } from '../utils/helpers';

export const CoursesPage: React.FC = () => {
  const { state, currentUser, toggleCourseEnrollment, updateRegistrationWindow, addCourse } =
    useUniversity();
  const { showToast } = useUI();

  const [typeFilter, setTypeFilter] = useState<'ALL' | CourseType>('ALL');
  const [deptFilter, setDeptFilter] = useState<'ALL' | DepartmentCode>('ALL');
  const [countdownText, setCountdownText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Course Form
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDept, setNewDept] = useState<DepartmentCode>('CSE');
  const [newType, setNewType] = useState<CourseType>('Elective');
  const [newCredits, setNewCredits] = useState(3);
  const [newSeats, setNewSeats] = useState(40);
  const [newDesc, setNewDesc] = useState('');

  const win = state.registrationWindow;

  useEffect(() => {
    const computeCountdown = () => {
      const diff = new Date(win.endDate).getTime() - Date.now();
      if (win.isLocked) {
        setCountdownText('Window Locked by Registrar');
        return;
      }
      if (diff <= 0) {
        setCountdownText('Registration Window Closed');
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      setCountdownText(`${days}d ${hours}h ${mins}m remaining`);
    };
    computeCountdown();
    const timer = setInterval(computeCountdown, 30000);
    return () => clearInterval(timer);
  }, [win.endDate, win.isLocked]);

  const studentId = currentUser?.role === 'student' ? currentUser.id : '';
  const activeCredits = useMemo(() => {
    if (!studentId) return 0;
    return state.courses
      .filter((c) => c.enrolledStudentIds.includes(studentId))
      .reduce((sum, c) => sum + c.credits, 0);
  }, [state.courses, studentId]);

  const filteredCourses = useMemo(
    () =>
      state.courses.filter(
        (c) =>
          (typeFilter === 'ALL' || c.type === typeFilter) &&
          (deptFilter === 'ALL' || c.department === deptFilter)
      ),
    [state.courses, typeFilter, deptFilter]
  );

  const handleToggle = (courseId: string, courseCode: string, enrolled: boolean) => {
    if (!studentId) return;
    const res = toggleCourseEnrollment(studentId, courseId);
    if (!res.ok) {
      showToast('Registration rule blocked action', 'error', res.error);
      return;
    }
    showToast(
      enrolled ? `Dropped ${courseCode}` : `Enrolled in ${courseCode}`,
      'success',
      'Credit total updated automatically.'
    );
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newTitle.trim()) {
      showToast('Course code and title are required', 'error');
      return;
    }
    const faculty = state.users.find((u) => u.role === 'faculty' && u.department === newDept) ||
      state.users.find((u) => u.role === 'faculty')!;
    addCourse({
      code: newCode.trim().toUpperCase(),
      title: newTitle.trim(),
      department: newDept,
      semester: 5,
      credits: newCredits,
      type: newType,
      facultyId: faculty.id,
      maxSeats: newSeats,
      weeklyHours: newCredits,
      description: newDesc.trim() || 'University credit-based course module.',
    });
    setShowAddModal(false);
    setNewCode('');
    setNewTitle('');
    setNewDesc('');
    showToast('Course Added', 'success', `${newCode.toUpperCase()} is now open for registration.`);
  };

  return (
    <div className="space-y-6">
      {/* Registration Window Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <BookOpen className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
              <span className="font-semibold text-[#0B1F3A] dark:text-amber-400">
                {win.semesterLabel}
              </span>
              <span>·</span>
              <span className="tabular-nums">
                {formatShortDate(win.startDate)} – {formatShortDate(win.endDate)}
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              Credit-Based Course & Elective Registration
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Elective and interdisciplinary changes are permitted only within the active registration
              window ({win.minCredits}–{win.maxCredits} credit bounds).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Registration Window</span>
              </div>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                {countdownText}
              </p>
            </div>

            {currentUser?.role === 'student' && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800">
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Selected Credits
                </span>
                <p
                  className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                    activeCredits < win.minCredits || activeCredits > win.maxCredits
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {activeCredits} / {win.maxCredits} Cr (Min {win.minCredits})
                </p>
              </div>
            )}

            {currentUser?.role === 'admin' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateRegistrationWindow({ isLocked: !win.isLocked });
                    showToast(
                      win.isLocked ? 'Registration Window Unlocked' : 'Registration Window Locked',
                      'info'
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                    win.isLocked
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  {win.isLocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  <span>{win.isLocked ? 'Unlock Window' : 'Lock Electives'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#132E53]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Course</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {(['ALL', 'Core', 'Elective', 'Interdisciplinary'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab === 'ALL' ? 'All Courses' : tab}
            </button>
          ))}
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value as 'ALL' | DepartmentCode)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Departments</option>
          {state.departments.map((d) => (
            <option key={d.code} value={d.code}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Course Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredCourses.map((course) => {
          const faculty = state.users.find((u) => u.id === course.facultyId);
          const isEnrolled = studentId ? course.enrolledStudentIds.includes(studentId) : false;
          const seatsLeft = Math.max(0, course.maxSeats - course.enrolledStudentIds.length);
          const isWindowLocked = win.isLocked || Date.now() > new Date(win.endDate).getTime();

          return (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-[#0B1F3A] dark:text-amber-400">
                    {course.code} · {course.department}
                  </span>
                  <span>{course.type}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {course.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {course.description}
                </p>
                <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Faculty</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {faculty?.name || 'TBA'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Credits · Weekly Hours</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                      {course.credits} Cr · {course.weeklyHours} hrs
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Seats Remaining</span>
                    <span className="font-mono tabular-nums">
                      {seatsLeft} / {course.maxSeats}
                    </span>
                  </div>
                </div>
              </div>

              {currentUser?.role === 'student' && (
                <div className="mt-4 pt-2">
                  {course.type === 'Core' ? (
                    <div className="rounded-lg bg-slate-100 py-2 text-center text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {isEnrolled ? 'Enrolled (Mandatory Core)' : 'Core Subject (Department)'}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isWindowLocked}
                      onClick={() => handleToggle(course.id, course.code, isEnrolled)}
                      className={`w-full rounded-lg py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        isEnrolled
                          ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300'
                          : 'bg-[#0B1F3A] text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                      }`}
                    >
                      {isWindowLocked
                        ? 'Registration Locked'
                        : isEnrolled
                        ? `Drop ${course.type}`
                        : `Register (+${course.credits} Cr)`}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Course Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add University Course
            </h3>
            <form onSubmit={handleAddCourse} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Course Code</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="CS520"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Department</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as DepartmentCode)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {state.departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold">Course Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Quantum Computing Foundations"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as CourseType)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Core">Core</option>
                    <option value="Elective">Elective</option>
                    <option value="Interdisciplinary">Interdisciplinary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Credits</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={newCredits}
                    onChange={(e) => setNewCredits(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Seat Cap</label>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={newSeats}
                    onChange={(e) => setNewSeats(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                >
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
