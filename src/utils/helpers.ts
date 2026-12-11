import {
  AttendanceSession,
  Course,
  DepartmentPolicy,
  GradeBand,
  StudentMark,
  TimetableSlot,
} from '../types/university';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(isoOrDate: string): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateCourseAttendance(
  studentId: string,
  courseId: string,
  sessions: AttendanceSession[],
  approvedCondonationSessions = 0
): { attended: number; total: number; percentage: number } {
  const courseSessions = sessions.filter((s) => s.courseId === courseId && s.records[studentId]);
  const total = courseSessions.length;
  if (total === 0) return { attended: 0, total: 0, percentage: 100 };

  const rawAttended = courseSessions.filter(
    (s) => s.records[studentId] === 'Present' || s.records[studentId] === 'Late'
  ).length;
  const attended = Math.min(total, rawAttended + approvedCondonationSessions);
  const percentage = Math.round((attended / total) * 1000) / 10;
  return { attended, total, percentage };
}

export function calculateOverallAttendance(
  studentId: string,
  enrolledCourses: Course[],
  sessions: AttendanceSession[],
  condonationByCourse: Record<string, number> = {}
): { attended: number; total: number; percentage: number } {
  let attendedSum = 0;
  let totalSum = 0;
  for (const c of enrolledCourses) {
    const stat = calculateCourseAttendance(
      studentId,
      c.id,
      sessions,
      condonationByCourse[c.id] || 0
    );
    attendedSum += stat.attended;
    totalSum += stat.total;
  }
  if (totalSum === 0) return { attended: 0, total: 0, percentage: 100 };
  return {
    attended: attendedSum,
    total: totalSum,
    percentage: Math.round((attendedSum / totalSum) * 1000) / 10,
  };
}

export function resolveGrade(
  totalScore: number,
  gradingRules: GradeBand[]
): GradeBand {
  const sorted = [...gradingRules].sort((a, b) => b.minPercentage - a.minPercentage);
  for (const band of sorted) {
    if (totalScore >= band.minPercentage) {
      return band;
    }
  }
  return sorted[sorted.length - 1] || { grade: 'F', minPercentage: 0, points: 0, label: 'Fail' };
}

export function calculateSGPA(
  studentMarks: StudentMark[],
  courses: Course[],
  departments: DepartmentPolicy[]
): number {
  let totalCredits = 0;
  let weightedPoints = 0;

  for (const mark of studentMarks) {
    if (!mark.isPublished) continue;
    const course = courses.find((c) => c.id === mark.courseId);
    if (!course) continue;
    const dept = departments.find((d) => d.code === course.department);
    if (!dept) continue;
    const total = mark.internalMarks + mark.externalMarks;
    const band = resolveGrade(total, dept.gradingRules);
    totalCredits += course.credits;
    weightedPoints += course.credits * band.points;
  }

  if (totalCredits === 0) return 0;
  return Math.round((weightedPoints / totalCredits) * 100) / 100;
}

export function detectTimetableClash(
  candidate: Omit<TimetableSlot, 'id'>,
  existing: TimetableSlot[],
  excludeId?: string
): string | null {
  const parseMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };
  const candStart = parseMinutes(candidate.startTime);
  const candEnd = parseMinutes(candidate.endTime);
  if (candEnd <= candStart) {
    return 'End time must be after start time.';
  }

  for (const slot of existing) {
    if (excludeId && slot.id === excludeId) continue;
    if (slot.day !== candidate.day) continue;
    const sStart = parseMinutes(slot.startTime);
    const sEnd = parseMinutes(slot.endTime);
    const overlaps = candStart < sEnd && candEnd > sStart;
    if (!overlaps) continue;

    if (slot.roomId === candidate.roomId) {
      return `Classroom clash detected (${slot.startTime}–${slot.endTime} on ${slot.day}).`;
    }
    if (slot.facultyId === candidate.facultyId) {
      return `Faculty schedule clash detected (${slot.startTime}–${slot.endTime} on ${slot.day}).`;
    }
    if (slot.department === candidate.department && slot.semester === candidate.semester) {
      return `Student batch clash for ${slot.department} Sem ${slot.semester} (${slot.startTime}–${slot.endTime}).`;
    }
  }
  return null;
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
