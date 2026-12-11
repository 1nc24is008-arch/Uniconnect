import React, { useMemo, useState } from 'react';
import { AlertTriangle, Building2, Plus, Trash2 } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { DayOfWeek, DepartmentCode } from '../types/university';

const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const TimetablePage: React.FC = () => {
  const { state, currentUser, addTimetableSlot, deleteTimetableSlot } = useUniversity();
  const { showToast, confirmAction } = useUI();

  const isAdmin = currentUser?.role === 'admin';
  const [deptFilter, setDeptFilter] = useState<'ALL' | DepartmentCode>('ALL');

  // Admin Slot Builder
  const [courseId, setCourseId] = useState(state.courses[0].id);
  const [day, setDay] = useState<DayOfWeek>('Mon');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [roomId, setRoomId] = useState(state.classrooms[0].id);
  const [clashError, setClashError] = useState('');

  const filteredSlots = useMemo(() => {
    return state.timetable.filter((slot) => {
      if (currentUser?.role === 'faculty') return slot.facultyId === currentUser.id;
      if (currentUser?.role === 'student') {
        const course = state.courses.find((c) => c.id === slot.courseId);
        return course?.enrolledStudentIds.includes(currentUser.id);
      }
      return deptFilter === 'ALL' || slot.department === deptFilter;
    });
  }, [state.timetable, state.courses, currentUser, deptFilter]);

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const crs = state.courses.find((c) => c.id === courseId);
    if (!crs) return;
    const res = addTimetableSlot({
      courseId: crs.id,
      facultyId: crs.facultyId,
      department: crs.department,
      semester: crs.semester,
      day,
      startTime,
      endTime,
      roomId,
    });
    if (!res.ok) {
      setClashError(res.error || 'Schedule clash detected.');
      showToast('Timetable Clash Blocked', 'error', res.error);
      return;
    }
    setClashError('');
    showToast('Timetable Slot Added', 'success', `${crs.code} scheduled on ${day} ${startTime}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Timetable & Classroom Allocation
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Class schedules, faculty allocations, and automated room/faculty/batch clash detection.
          </p>
        </div>

        {isAdmin && (
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as 'ALL' | DepartmentCode)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">All Departments</option>
            {state.departments.map((d) => (
              <option key={d.code} value={d.code}>
                {d.code}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Admin Timetable Builder with Clash Detection */}
      {isAdmin && (
        <form
          onSubmit={handleAddSlot}
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Allocate Class Slot (Live Clash Validation)
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setClashError('');
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 lg:col-span-2"
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} ({c.department}) — {c.title}
                </option>
              ))}
            </select>
            <select
              value={day}
              onChange={(e) => {
                setDay(e.target.value as DayOfWeek);
                setClashError('');
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setClashError('');
                }}
                className="w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setClashError('');
                }}
                className="w-full rounded-lg border border-slate-200 px-2 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <select
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                setClashError('');
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {state.classrooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (Cap {r.capacity})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Allocate Slot</span>
            </button>
          </div>
          {clashError && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{clashError}</span>
            </div>
          )}
        </form>
      )}

      {/* Weekly Timetable Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((d) => {
          const daySlots = filteredSlots
            .filter((s) => s.day === d)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div
              key={d}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {d}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {daySlots.length} class(es)
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                {daySlots.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No classes scheduled</p>
                ) : (
                  daySlots.map((slot) => {
                    const crs = state.courses.find((c) => c.id === slot.courseId);
                    const fac = state.users.find((u) => u.id === slot.facultyId);
                    const rm = state.classrooms.find((r) => r.id === slot.roomId);
                    return (
                      <div
                        key={slot.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#0B1F3A] dark:text-amber-400 tabular-nums">
                            {slot.startTime} – {slot.endTime}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                confirmAction({
                                  title: 'Remove Timetable Slot?',
                                  message: `Remove ${crs?.code} on ${slot.day} ${slot.startTime}?`,
                                  destructive: true,
                                  confirmLabel: 'Remove',
                                  onConfirm: () => {
                                    deleteTimetableSlot(slot.id);
                                    showToast('Slot removed', 'info');
                                  },
                                })
                              }
                              className="text-slate-400 hover:text-red-600"
                              aria-label="Delete slot"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                          {crs?.code} · {crs?.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {fac?.name} · {rm?.name}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Campus Classrooms Directory */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <Building2 className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Allocated Campus Classrooms & Labs
          </h3>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {state.classrooms.map((rm) => (
            <div
              key={rm.id}
              className="rounded-lg border border-slate-200 p-3.5 text-xs dark:border-slate-800"
            >
              <p className="font-semibold text-slate-900 dark:text-white">{rm.name}</p>
              <p className="mt-0.5 text-slate-500">{rm.building}</p>
              <p className="mt-2 font-mono text-[11px] text-[#0B1F3A] dark:text-amber-400">
                {rm.type} · Cap {rm.capacity}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
