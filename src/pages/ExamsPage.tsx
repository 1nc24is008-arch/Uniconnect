import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Plus, Printer, Send } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { calculateSGPA, formatShortDate, resolveGrade } from '../utils/helpers';

export const ExamsPage: React.FC = () => {
  const { state, currentUser, scheduleExam, saveStudentMark, publishCourseResults } = useUniversity();
  const { showToast } = useUI();

  const isStaff = currentUser?.role === 'faculty' || currentUser?.role === 'admin';
  const targetStudentId =
    currentUser?.role === 'parent'
      ? currentUser.linkedStudentId || 'NU24CSE001'
      : currentUser?.id || '';
  const targetStudent = state.users.find((u) => u.id === targetStudentId);

  // Staff Exam Scheduling
  const [exCourseId, setExCourseId] = useState(state.courses[0].id);
  const [exType, setExType] = useState<'Mid-Term' | 'End-Semester' | 'Practical'>('End-Semester');
  const [exDate, setExDate] = useState('2026-12-23');
  const [exSlot, setExSlot] = useState('09:30 – 12:30');
  const [exRoom, setExRoom] = useState('Academic Block A · Hall 202');

  // Staff Marks Entry
  const staffCourses = useMemo(
    () =>
      currentUser?.role === 'faculty'
        ? state.courses.filter((c) => c.facultyId === currentUser.id)
        : state.courses,
    [state.courses, currentUser]
  );
  const [marksCourseId, setMarksCourseId] = useState(staffCourses[0]?.id || state.courses[0].id);
  const marksCourse = state.courses.find((c) => c.id === marksCourseId) || state.courses[0];
  const marksDeptPolicy = state.departments.find((d) => d.code === marksCourse.department);

  const [draftMarks, setDraftMarks] = useState<
    Record<string, { internal: number; external: number }>
  >({});

  const getStudentMarkDraft = (sid: string) => {
    if (draftMarks[sid]) return draftMarks[sid];
    const existing = state.marks.find((m) => m.studentId === sid && m.courseId === marksCourse.id);
    return {
      internal: existing?.internalMarks ?? 0,
      external: existing?.externalMarks ?? 0,
    };
  };

  const handleScheduleExam = (e: React.FormEvent) => {
    e.preventDefault();
    const crs = state.courses.find((c) => c.id === exCourseId);
    const dept = state.departments.find((d) => d.code === crs?.department);
    scheduleExam({
      courseId: exCourseId,
      examType: exType,
      date: exDate,
      timeSlot: exSlot,
      room: exRoom.trim() || 'Main Examination Hall',
      maxMarks: exType === 'End-Semester' ? dept?.externalWeightage ?? 60 : dept?.internalWeightage ?? 40,
      status: 'Scheduled',
    });
    showToast('Exam Scheduled', 'success', `Instant notifications sent to ${crs?.code} students & parents.`);
  };

  const handleSaveStudentMark = (sid: string) => {
    const draft = getStudentMarkDraft(sid);
    const maxInt = marksDeptPolicy?.internalWeightage ?? 40;
    const maxExt = marksDeptPolicy?.externalWeightage ?? 60;
    if (draft.internal < 0 || draft.internal > maxInt || draft.external < 0 || draft.external > maxExt) {
      showToast(
        'Marks out of bounds',
        'error',
        `${marksCourse.department} scheme allows Internal 0–${maxInt} and External 0–${maxExt}.`
      );
      return;
    }
    saveStudentMark({
      studentId: sid,
      courseId: marksCourse.id,
      semester: marksCourse.semester,
      internalMarks: draft.internal,
      externalMarks: draft.external,
    });
    showToast('Marks Saved', 'success', `Updated marks for ${sid} in ${marksCourse.code}.`);
  };

  const handlePublishCourse = () => {
    const publishedCount = publishCourseResults(marksCourse.id);
    if (publishedCount === 0) {
      showToast('All saved marks are already published', 'info');
    } else {
      showToast(
        'Results Published',
        'success',
        `Published ${publishedCount} result(s) for ${marksCourse.code} and notified students.`
      );
    }
  };

  // Student / Parent Marksheet
  const publishedMarks = useMemo(
    () => state.marks.filter((m) => m.studentId === targetStudentId && m.isPublished),
    [state.marks, targetStudentId]
  );
  const sgpa = useMemo(
    () => calculateSGPA(publishedMarks, state.courses, state.departments),
    [publishedMarks, state.courses, state.departments]
  );

  return (
    <div className="space-y-6">
      {/* Exam Timetable */}
      <div className="no-print rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Examination Schedule — Odd Semester 2026–27
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Department internal/external assessment schemes apply automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Date</th>
                <th className="py-2.5 pr-4 font-semibold">Course</th>
                <th className="py-2.5 pr-4 font-semibold">Exam Type</th>
                <th className="py-2.5 pr-4 font-semibold">Time & Venue</th>
                <th className="py-2.5 text-right font-semibold">Max Marks · Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.examSchedules.map((ex) => {
                const c = state.courses.find((cr) => cr.id === ex.courseId);
                return (
                  <tr key={ex.id}>
                    <td className="py-3 pr-4 font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                      {formatShortDate(ex.date)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {c?.code} · {c?.title}
                      </span>
                      <span className="block text-[11px] text-slate-500">{c?.department}</span>
                    </td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">{ex.examType}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {ex.timeSlot} · {ex.room}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">
                      {ex.maxMarks} ·{' '}
                      <span
                        className={
                          ex.status === 'Completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {ex.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff Controls: Schedule Exam & Enter Marks */}
      {isStaff ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Schedule New Examination
            </h3>
            <form onSubmit={handleScheduleExam} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <select
                value={exCourseId}
                onChange={(e) => setExCourseId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {staffCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              <select
                value={exType}
                onChange={(e) => setExType(e.target.value as 'Mid-Term' | 'End-Semester' | 'Practical')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="End-Semester">End-Semester</option>
                <option value="Mid-Term">Mid-Term</option>
                <option value="Practical">Practical</option>
              </select>
              <input
                type="date"
                value={exDate}
                onChange={(e) => setExDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={exRoom}
                onChange={(e) => setExRoom(e.target.value)}
                placeholder="Hall / Venue"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Schedule & Notify</span>
              </button>
            </form>
          </div>

          {/* Internal & External Marks Entry */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Marks Entry & Result Publication
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {marksCourse.department} Scheme: {marksDeptPolicy?.internalWeightage}% Internal +{' '}
                  {marksDeptPolicy?.externalWeightage}% External ({marksDeptPolicy?.assessmentBreakdown})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={marksCourseId}
                  onChange={(e) => {
                    setMarksCourseId(e.target.value);
                    setDraftMarks({});
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {staffCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handlePublishCourse}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Publish Results</span>
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Student</th>
                    <th className="py-2.5 pr-4 font-semibold">
                      Internal (/{marksDeptPolicy?.internalWeightage ?? 40})
                    </th>
                    <th className="py-2.5 pr-4 font-semibold">
                      External (/{marksDeptPolicy?.externalWeightage ?? 60})
                    </th>
                    <th className="py-2.5 pr-4 font-semibold">Total · Grade</th>
                    <th className="py-2.5 pr-4 font-semibold">Status</th>
                    <th className="py-2.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {marksCourse.enrolledStudentIds.map((sid) => {
                    const st = state.users.find((u) => u.id === sid);
                    const existing = state.marks.find(
                      (m) => m.studentId === sid && m.courseId === marksCourse.id
                    );
                    const draft = getStudentMarkDraft(sid);
                    const total = draft.internal + draft.external;
                    const grade = resolveGrade(total, marksDeptPolicy?.gradingRules || []);
                    return (
                      <tr key={sid}>
                        <td className="py-3 pr-4">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {st?.name || sid}
                          </span>
                          <span className="block font-mono text-[11px] text-slate-500">
                            {st?.rollNumber || sid}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            min={0}
                            max={marksDeptPolicy?.internalWeightage ?? 40}
                            value={draft.internal}
                            onChange={(e) =>
                              setDraftMarks((d) => ({
                                ...d,
                                [sid]: { ...draft, internal: Number(e.target.value) },
                              }))
                            }
                            className="w-20 rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            min={0}
                            max={marksDeptPolicy?.externalWeightage ?? 60}
                            value={draft.external}
                            onChange={(e) =>
                              setDraftMarks((d) => ({
                                ...d,
                                [sid]: { ...draft, external: Number(e.target.value) },
                              }))
                            }
                            className="w-20 rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                        </td>
                        <td className="py-3 pr-4 font-mono font-semibold tabular-nums">
                          {total}/100 · {grade.grade} ({grade.points})
                        </td>
                        <td className="py-3 pr-4">
                          {existing?.isPublished ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Published</span>
                            </span>
                          ) : (
                            <span className="font-medium text-amber-600 dark:text-amber-400">
                              Draft / Unreleased
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSaveStudentMark(sid)}
                            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white dark:border-slate-700 dark:text-amber-400 dark:hover:bg-amber-500 dark:hover:text-slate-950"
                          >
                            Save
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Student / Parent Official Printable Marksheet */
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-[#0B1F3A] dark:text-amber-400">
                NAGARJUNA UNIVERSITY · CONTROLLER OF EXAMINATIONS
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                Provisional Grade Card & Semester Marksheet
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
                {targetStudent?.name} · {targetStudent?.rollNumber} · {targetStudent?.department} ·
                Semester {targetStudent?.semester}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
            >
              <Printer className="h-4 w-4" />
              <span>Print Marksheet</span>
            </button>
          </div>

          {publishedMarks.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No published results for this semester yet.
            </div>
          ) : (
            <>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2.5 pr-4 font-semibold">Course Code & Title</th>
                      <th className="py-2.5 pr-4 font-semibold">Credits</th>
                      <th className="py-2.5 pr-4 font-semibold">Internal</th>
                      <th className="py-2.5 pr-4 font-semibold">External</th>
                      <th className="py-2.5 pr-4 font-semibold">Total</th>
                      <th className="py-2.5 text-right font-semibold">Grade · Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {publishedMarks.map((m) => {
                      const c = state.courses.find((cr) => cr.id === m.courseId);
                      const dept = state.departments.find((d) => d.code === c?.department);
                      const total = m.internalMarks + m.externalMarks;
                      const band = resolveGrade(total, dept?.gradingRules || []);
                      return (
                        <tr key={m.id}>
                          <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                            {c?.code} · {c?.title}
                          </td>
                          <td className="py-3 pr-4 font-mono tabular-nums">{c?.credits}</td>
                          <td className="py-3 pr-4 font-mono tabular-nums">{m.internalMarks}</td>
                          <td className="py-3 pr-4 font-mono tabular-nums">{m.externalMarks}</td>
                          <td className="py-3 pr-4 font-mono font-semibold tabular-nums">{total}/100</td>
                          <td className="py-3 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums dark:text-amber-400">
                            {band.grade} ({band.points}) · {band.label}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-slate-50 px-5 py-4 dark:bg-slate-800/70">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Evaluated using dynamic {targetStudent?.department} department grading bands.
                </div>
                <div className="flex items-center gap-6 font-mono text-sm font-bold tabular-nums">
                  <span>Semester SGPA: {sgpa.toFixed(2)}</span>
                  <span className="text-[#0B1F3A] dark:text-amber-400">
                    Cumulative CGPA: {(targetStudent?.cgpa ?? sgpa).toFixed(2)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
