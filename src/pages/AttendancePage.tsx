import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Fingerprint,
  Send,
  XCircle,
} from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { AttendanceStatus } from '../types/university';
import { calculateCourseAttendance, formatShortDate } from '../utils/helpers';

export const AttendancePage: React.FC = () => {
  const {
    state,
    currentUser,
    markAttendanceSession,
    simulateBiometricSync,
    submitCondonation,
    reviewCondonation,
  } = useUniversity();
  const { showToast } = useUI();

  const isFacultyOrAdmin = currentUser?.role === 'faculty' || currentUser?.role === 'admin';
  const targetStudentId =
    currentUser?.role === 'parent'
      ? currentUser.linkedStudentId || 'NU24CSE001'
      : currentUser?.id || '';

  const facultyCourses = useMemo(
    () =>
      currentUser?.role === 'faculty'
        ? state.courses.filter((c) => c.facultyId === currentUser.id)
        : state.courses,
    [state.courses, currentUser]
  );

  // Faculty Attendance Marking State
  const [selectedCourseId, setSelectedCourseId] = useState(facultyCourses[0]?.id || state.courses[0].id);
  const [sessionDate, setSessionDate] = useState('2026-12-11');
  const [slotLabel, setSlotLabel] = useState('09:00 – 10:00');
  const [topic, setTopic] = useState('');
  const [marksMap, setMarksMap] = useState<Record<string, AttendanceStatus>>({});

  // Student Condonation Form State
  const [condCourseId, setCondCourseId] = useState('');
  const [condReason, setCondReason] = useState('');
  const [condSessions, setCondSessions] = useState(1);
  const [condDoc, setCondDoc] = useState('Medical_Certificate.pdf');

  // Calendar Month Filter
  const [selectedStudentCourseFilter, setSelectedStudentCourseFilter] = useState<string>('ALL');

  const selectedCourse = state.courses.find((c) => c.id === selectedCourseId) || state.courses[0];
  const rosterStudents = useMemo(
    () =>
      state.users.filter(
        (u) => u.role === 'student' && selectedCourse?.enrolledStudentIds.includes(u.id)
      ),
    [state.users, selectedCourse]
  );

  const getStudentStatus = (sid: string): AttendanceStatus => marksMap[sid] || 'Present';

  const handleBulkMark = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    rosterStudents.forEach((st) => {
      next[st.id] = status;
    });
    setMarksMap(next);
    showToast(`Marked all ${rosterStudents.length} students ${status}`, 'info');
  };

  const handleSubmitAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      showToast('Lecture topic required', 'error', 'Enter the lecture or lab topic before saving.');
      return;
    }
    const finalRecords: Record<string, AttendanceStatus> = {};
    rosterStudents.forEach((st) => {
      finalRecords[st.id] = getStudentStatus(st.id);
    });
    const { lowAttendanceCount } = markAttendanceSession({
      courseId: selectedCourse.id,
      date: sessionDate,
      slotLabel,
      topic: topic.trim(),
      facultyId: currentUser?.id || selectedCourse.facultyId,
      source: 'Manual',
      records: finalRecords,
    });
    setTopic('');
    showToast(
      'Attendance recorded',
      'success',
      lowAttendanceCount > 0
        ? `Saved! ${lowAttendanceCount} low-attendance alert(s) dispatched to students & parents.`
        : `Session saved for ${selectedCourse.code}.`
    );
  };

  const handleBiometricSync = () => {
    const res = simulateBiometricSync(selectedCourse.id, currentUser?.id || selectedCourse.facultyId);
    showToast(
      'Biometric Terminal Synced',
      'success',
      `Imported ${res.syncedStudents} RFID punches for ${selectedCourse.code}. ${
        res.alertsTriggered > 0 ? `${res.alertsTriggered} parent/student alert(s) triggered.` : ''
      }`
    );
  };

  // Student / Parent View Data
  const targetStudent = state.users.find((u) => u.id === targetStudentId);
  const deptPolicy = state.departments.find((d) => d.code === targetStudent?.department);
  const threshold = deptPolicy?.attendanceThreshold ?? 75;

  const studentCourses = useMemo(
    () => state.courses.filter((c) => c.enrolledStudentIds.includes(targetStudentId)),
    [state.courses, targetStudentId]
  );

  const handleCondonationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCrs = condCourseId || studentCourses[0]?.id;
    if (!targetCrs) return;
    if (condReason.trim().length < 10) {
      showToast('Reason too short', 'error', 'Provide a detailed justification (at least 10 chars).');
      return;
    }
    submitCondonation({
      studentId: targetStudentId,
      courseId: targetCrs,
      reason: condReason.trim(),
      sessionsRequested: condSessions,
      supportingDoc: condDoc.trim() || 'Supporting_Document.pdf',
    });
    setCondReason('');
    showToast('Condonation Request Submitted', 'success', 'Sent to course faculty for approval.');
  };

  // Build December 2026 calendar grid for student sessions
  const studentSessions = useMemo(() => {
    return state.attendanceSessions.filter(
      (s) =>
        s.records[targetStudentId] &&
        (selectedStudentCourseFilter === 'ALL' || s.courseId === selectedStudentCourseFilter)
    );
  }, [state.attendanceSessions, targetStudentId, selectedStudentCourseFilter]);

  const calendarDays = useMemo(() => {
    return Array.from({ length: 31 }, (_, i) => {
      const dayNum = i + 1;
      const iso = `2026-12-${String(dayNum).padStart(2, '0')}`;
      const daySessions = studentSessions.filter((s) => s.date === iso);
      return { dayNum, iso, daySessions };
    });
  }, [studentSessions]);

  return (
    <div className="space-y-6">
      {/* Faculty & Admin Section */}
      {isFacultyOrAdmin ? (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Class Attendance Register
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bulk mark attendance or pull real-time punches from campus biometric terminals.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBiometricSync}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50 whitespace-nowrap"
              >
                <Fingerprint className="h-4 w-4" />
                <span>Simulate Biometric Device Sync</span>
              </button>
            </div>

            <form onSubmit={handleSubmitAttendance} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Subject / Class
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => {
                      setSelectedCourseId(e.target.value);
                      setMarksMap({});
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {facultyCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Session Date
                  </label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Time Slot
                  </label>
                  <select
                    value={slotLabel}
                    onChange={(e) => setSlotLabel(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="09:00 – 10:00">09:00 – 10:00</option>
                    <option value="10:15 – 11:15">10:15 – 11:15</option>
                    <option value="11:30 – 12:30">11:30 – 12:30</option>
                    <option value="14:00 – 15:00">14:00 – 15:00</option>
                    <option value="15:15 – 16:15">15:15 – 16:15</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Lecture Topic
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Deadlock Prevention & Recovery"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-2.5 dark:bg-slate-800/70">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Enrolled Roster: {rosterStudents.length} student(s) · Dept Threshold:{' '}
                  {state.departments.find((d) => d.code === selectedCourse.department)?.attendanceThreshold}%
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBulkMark('Present')}
                    className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    Bulk Mark All Present
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkMark('Absent')}
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                  >
                    Mark All Absent
                  </button>
                </div>
              </div>

              {rosterStudents.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500 dark:border-slate-700">
                  No students currently enrolled in {selectedCourse.code}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-semibold">Roll Number</th>
                        <th className="py-2.5 pr-4 font-semibold">Student</th>
                        <th className="py-2.5 pr-4 font-semibold">Current %</th>
                        <th className="py-2.5 text-right font-semibold">Session Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {rosterStudents.map((st) => {
                        const cond = state.condonationRequests
                          .filter(
                            (r) =>
                              r.studentId === st.id &&
                              r.courseId === selectedCourse.id &&
                              r.status === 'Approved'
                          )
                          .reduce((a, r) => a + r.sessionsRequested, 0);
                        const stat = calculateCourseAttendance(
                          st.id,
                          selectedCourse.id,
                          state.attendanceSessions,
                          cond
                        );
                        const deptThresh =
                          state.departments.find((d) => d.code === st.department)?.attendanceThreshold ?? 75;
                        const status = getStudentStatus(st.id);
                        return (
                          <tr key={st.id}>
                            <td className="py-3 pr-4 font-mono text-slate-600 dark:text-slate-300">
                              {st.rollNumber || st.id}
                            </td>
                            <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                              {st.name} · {st.department}
                            </td>
                            <td className="py-3 pr-4 font-mono tabular-nums">
                              <span
                                className={
                                  stat.percentage < deptThresh
                                    ? 'font-semibold text-red-600 dark:text-red-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }
                              >
                                {stat.percentage}% ({stat.attended}/{stat.total})
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
                                {(['Present', 'Late', 'Absent'] as AttendanceStatus[]).map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setMarksMap((m) => ({ ...m, [st.id]: opt }))}
                                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                      status === opt
                                        ? opt === 'Absent'
                                          ? 'bg-red-600 text-white'
                                          : opt === 'Late'
                                          ? 'bg-amber-500 text-slate-950'
                                          : 'bg-emerald-600 text-white'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={rosterStudents.length === 0}
                  className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132E53] disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  Save Attendance Session
                </button>
              </div>
            </form>
          </div>

          {/* Condonation Approval Queue */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Attendance Condonation Queue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Approve or reject medical and official duty leave requests. Approved sessions immediately adjust attendance %.
            </p>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {state.condonationRequests.map((req) => {
                const st = state.users.find((u) => u.id === req.studentId);
                const crs = state.courses.find((c) => c.id === req.courseId);
                return (
                  <div key={req.id} className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-slate-500">{req.id}</span>
                        <span>·</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {st?.name} ({st?.rollNumber})
                        </span>
                        <span>·</span>
                        <span className="font-medium text-[#0B1F3A] dark:text-amber-400">
                          {crs?.code} (+{req.sessionsRequested} session)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{req.reason}</p>
                      <p className="text-[11px] text-slate-500">
                        Attachment: {req.supportingDoc} · Submitted {formatShortDate(req.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {req.status === 'Pending' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              reviewCondonation(
                                req.id,
                                'Approved',
                                currentUser?.name || 'Faculty',
                                'Approved based on submitted document.'
                              );
                              showToast('Condonation Approved', 'success');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              reviewCondonation(
                                req.id,
                                'Rejected',
                                currentUser?.name || 'Faculty',
                                'Insufficient supporting documentation.'
                              );
                              showToast('Condonation Rejected', 'info');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      ) : (
                        <span
                          className={`font-mono text-xs font-semibold ${
                            req.status === 'Approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {req.status} · {req.reviewedBy}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* Student & Parent Attendance View */
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Subject-wise Attendance ({targetStudent?.name})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {targetStudent?.department} Department Minimum Threshold: {threshold}%
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#0B1F3A] dark:text-amber-400">
                Roll: {targetStudent?.rollNumber}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Course</th>
                    <th className="py-2.5 pr-4 font-semibold">Attended / Total</th>
                    <th className="py-2.5 pr-4 font-semibold">Condoned</th>
                    <th className="py-2.5 pr-4 font-semibold">Percentage</th>
                    <th className="py-2.5 text-right font-semibold">Policy Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentCourses.map((c) => {
                    const cond = state.condonationRequests
                      .filter(
                        (r) =>
                          r.studentId === targetStudentId &&
                          r.courseId === c.id &&
                          r.status === 'Approved'
                      )
                      .reduce((a, r) => a + r.sessionsRequested, 0);
                    const stat = calculateCourseAttendance(
                      targetStudentId,
                      c.id,
                      state.attendanceSessions,
                      cond
                    );
                    const isLow = stat.total > 0 && stat.percentage < threshold;
                    return (
                      <tr key={c.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {c.code} · {c.title}
                          </p>
                          <p className="text-[11px] text-slate-500">{c.type}</p>
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums">
                          {stat.attended} / {stat.total}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{cond > 0 ? `+${cond}` : '0'}</td>
                        <td className="py-3 pr-4 font-mono font-semibold tabular-nums">
                          <span
                            className={
                              isLow
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }
                          >
                            {stat.percentage}%
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Below {threshold}%</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Eligible</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Calendar View */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  December 2026 Attendance Calendar
                </h3>
              </div>
              <select
                value={selectedStudentCourseFilter}
                onChange={(e) => setSelectedStudentCourseFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Enrolled Courses</option>
                {studentCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-2 text-xs">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="pb-1 text-center font-semibold text-slate-500">
                  {d}
                </div>
              ))}
              {/* Dec 1, 2026 is Tuesday -> 1 leading offset */}
              <div />
              {calendarDays.map(({ dayNum, iso, daySessions }) => {
                const hasAbsent = daySessions.some((s) => s.records[targetStudentId] === 'Absent');
                const hasPresent = daySessions.some((s) => s.records[targetStudentId] === 'Present');
                return (
                  <div
                    key={iso}
                    className={`min-h-16 rounded-lg border p-2 ${
                      hasAbsent
                        ? 'border-red-200 bg-red-50/70 dark:border-red-900/60 dark:bg-red-950/30'
                        : hasPresent
                        ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-slate-100 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-800/30'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                      {dayNum}
                    </span>
                    <div className="mt-1 space-y-0.5">
                      {daySessions.map((s) => {
                        const c = state.courses.find((cr) => cr.id === s.courseId);
                        const st = s.records[targetStudentId];
                        return (
                          <div
                            key={s.id}
                            className={`truncate text-[10px] font-medium ${
                              st === 'Absent'
                                ? 'text-red-700 dark:text-red-300'
                                : 'text-emerald-800 dark:text-emerald-300'
                            }`}
                          >
                            {c?.code}: {st === 'Present' ? 'P' : st === 'Absent' ? 'A' : 'L'}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Condonation Request Form (Students only) & History */}
          <div className="grid gap-6 lg:grid-cols-2">
            {currentUser?.role === 'student' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Request Attendance Condonation
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Submit medical certificates or university duty-leave proofs for faculty approval.
                </p>
                <form onSubmit={handleCondonationSubmit} className="mt-4 space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Course
                      </label>
                      <select
                        value={condCourseId || studentCourses[0]?.id || ''}
                        onChange={(e) => setCondCourseId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {studentCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.code} — {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Sessions Requested
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={condSessions}
                        onChange={(e) => setCondSessions(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Supporting Document Filename
                    </label>
                    <input
                      type="text"
                      value={condDoc}
                      onChange={(e) => setCondDoc(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Reason / Justification
                    </label>
                    <textarea
                      rows={3}
                      value={condReason}
                      onChange={(e) => setCondReason(e.target.value)}
                      placeholder="Describe dates missed and official/medical reason..."
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Submit Request</span>
                  </button>
                </form>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Condonation History
              </h3>
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {state.condonationRequests.filter((r) => r.studentId === targetStudentId).length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No condonation requests submitted yet.
                  </p>
                ) : (
                  state.condonationRequests
                    .filter((r) => r.studentId === targetStudentId)
                    .map((r) => {
                      const crs = state.courses.find((c) => c.id === r.courseId);
                      return (
                        <div key={r.id} className="py-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {crs?.code} · +{r.sessionsRequested} session(s)
                            </span>
                            <span
                              className={`font-mono font-semibold ${
                                r.status === 'Approved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : r.status === 'Rejected'
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{r.reason}</p>
                          {r.remarks && (
                            <p className="mt-1 text-[11px] text-slate-500">
                              Remarks: {r.remarks} ({r.reviewedBy})
                            </p>
                          )}
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
