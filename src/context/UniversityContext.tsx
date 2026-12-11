import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_UNIVERSITY_STATE } from '../data/mockData';
import {
  Announcement,
  Assignment,
  AttendanceSession,
  AttendanceStatus,
  CondonationRequest,
  Course,
  DepartmentCode,
  DepartmentPolicy,
  ExamSchedule,
  FeeInvoice,
  FeePayment,
  GrievanceCategory,
  GrievancePriority,
  GrievanceStatus,
  GrievanceTicket,
  PortalNotification,
  RegistrationWindow,
  StakeholderFeedback,
  StudentMark,
  TimetableSlot,
  UniversityState,
  UserAccount,
  UserRole,
} from '../types/university';
import { calculateCourseAttendance, detectTimetableClash } from '../utils/helpers';

const STORAGE_STATE_KEY = 'uniconnect_nu_state_v1';
const STORAGE_AUTH_KEY = 'uniconnect_nu_session_v1';

interface LoginResult {
  ok: boolean;
  error?: string;
  user?: UserAccount;
}

interface UniversityContextValue {
  state: UniversityState;
  currentUser: UserAccount | null;
  login: (email: string, password: string, role: UserRole) => LoginResult;
  logout: () => void;
  resetDemoData: () => void;
  // Attendance & Condonation
  markAttendanceSession: (params: {
    courseId: string;
    date: string;
    slotLabel: string;
    topic: string;
    facultyId: string;
    source: 'Manual' | 'Biometric Sync';
    records: Record<string, AttendanceStatus>;
  }) => { lowAttendanceCount: number };
  simulateBiometricSync: (courseId: string, facultyId: string) => { syncedStudents: number; alertsTriggered: number };
  submitCondonation: (params: {
    studentId: string;
    courseId: string;
    reason: string;
    sessionsRequested: number;
    supportingDoc: string;
  }) => void;
  reviewCondonation: (requestId: string, status: 'Approved' | 'Rejected', reviewerName: string, remarks: string) => void;
  // Course & Registration
  toggleCourseEnrollment: (studentId: string, courseId: string) => { ok: boolean; error?: string };
  updateRegistrationWindow: (patch: Partial<RegistrationWindow>) => void;
  addCourse: (course: Omit<Course, 'id' | 'enrolledStudentIds'>) => void;
  // Exams & Marks
  scheduleExam: (exam: Omit<ExamSchedule, 'id'>) => void;
  saveStudentMark: (params: {
    studentId: string;
    courseId: string;
    semester: number;
    internalMarks: number;
    externalMarks: number;
    publishNow?: boolean;
  }) => void;
  publishCourseResults: (courseId: string) => number;
  // Fees
  payFeeInvoice: (params: {
    invoiceId: string;
    amount: number;
    method: FeePayment['method'];
  }) => FeePayment | null;
  // Grievances
  submitGrievance: (params: {
    studentId: string;
    category: GrievanceCategory;
    priority: GrievancePriority;
    subject: string;
    description: string;
    attachmentName?: string;
  }) => GrievanceTicket;
  updateGrievanceStatus: (
    ticketId: string,
    status: GrievanceStatus,
    note: string,
    actorName: string
  ) => void;
  replyGrievance: (
    ticketId: string,
    senderName: string,
    senderRole: UserRole,
    message: string
  ) => void;
  // Announcements, Assignments, Notifications
  postAnnouncement: (params: Omit<Announcement, 'id' | 'createdAt'>) => void;
  createAssignment: (params: Omit<Assignment, 'id' | 'createdAt' | 'submissions'>) => void;
  submitAssignment: (assignmentId: string, studentId: string, fileName: string, note?: string) => void;
  markNotificationRead: (notificationId: string, userId: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  // Admin Modules
  registerUser: (user: Omit<UserAccount, 'id' | 'avatarInitials'>) => UserAccount;
  updateUser: (userId: string, patch: Partial<UserAccount>) => void;
  deleteUser: (userId: string) => void;
  updateDepartmentPolicy: (code: DepartmentCode, patch: Partial<DepartmentPolicy>) => void;
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => { ok: boolean; error?: string };
  deleteTimetableSlot: (slotId: string) => void;
  // Integrations & Feedback
  toggleIntegration: (integrationId: string) => void;
  syncIntegrationNow: (integrationId: string) => void;
  submitFeedback: (params: Omit<StakeholderFeedback, 'id' | 'createdAt'>) => void;
}

const UniversityContext = createContext<UniversityContextValue | null>(null);

function loadState(): UniversityState {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return INITIAL_UNIVERSITY_STATE;
    const parsed = JSON.parse(raw) as UniversityState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.courses)) {
      return INITIAL_UNIVERSITY_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_UNIVERSITY_STATE;
  }
}

export const UniversityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UniversityState>(loadState);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_AUTH_KEY)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota issues
    }
  }, [state]);

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem(STORAGE_AUTH_KEY, currentUserId);
    } else {
      localStorage.removeItem(STORAGE_AUTH_KEY);
    }
  }, [currentUserId]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const login = useCallback(
    (email: string, password: string, role: UserRole): LoginResult => {
      const normalized = email.trim().toLowerCase();
      const matched = state.users.find(
        (u) => u.email.toLowerCase() === normalized && u.role === role
      );
      if (!matched) {
        return { ok: false, error: `No ${role} account found for ${email}.` };
      }
      if (!matched.active) {
        return { ok: false, error: 'This account is currently deactivated. Contact Registrar.' };
      }
      if (matched.password !== password) {
        return { ok: false, error: 'Incorrect password. Please check the demo credentials.' };
      }
      setCurrentUserId(matched.id);
      return { ok: true, user: matched };
    },
    [state.users]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_STATE_KEY);
    setState(INITIAL_UNIVERSITY_STATE);
  }, []);

  const buildLowAttendanceAlerts = (
    nextSessions: AttendanceSession[],
    courseId: string,
    prevState: UniversityState
  ): PortalNotification[] => {
    const course = prevState.courses.find((c) => c.id === courseId);
    if (!course) return [];
    const alerts: PortalNotification[] = [];

    for (const sid of course.enrolledStudentIds) {
      const student = prevState.users.find((u) => u.id === sid);
      if (!student) continue;
      const deptPolicy = prevState.departments.find((d) => d.code === student.department);
      const threshold = deptPolicy?.attendanceThreshold ?? 75;
      const approvedCondonation = prevState.condonationRequests
        .filter((r) => r.studentId === sid && r.courseId === courseId && r.status === 'Approved')
        .reduce((acc, r) => acc + r.sessionsRequested, 0);

      const stat = calculateCourseAttendance(sid, courseId, nextSessions, approvedCondonation);
      if (stat.total > 0 && stat.percentage < threshold) {
        const recipients = [sid];
        if (student.linkedParentId) recipients.push(student.linkedParentId);
        alerts.push({
          id: `NOTIF-ATT-${Date.now()}-${sid}`,
          recipientIds: recipients,
          category: 'Attendance',
          title: `Low Attendance Alert: ${course.code} (${stat.percentage}%)`,
          message: `${student.name} (${student.rollNumber || sid}) is at ${stat.percentage}% in ${course.title}, below the ${threshold}% ${student.department} threshold.`,
          createdAt: new Date().toISOString(),
          readBy: [],
          linkTo: '/portal/attendance',
        });
      }
    }
    return alerts;
  };

  const markAttendanceSession: UniversityContextValue['markAttendanceSession'] = useCallback(
    ({ courseId, date, slotLabel, topic, facultyId, source, records }) => {
      let lowAttendanceCount = 0;
      setState((prev) => {
        const newSession: AttendanceSession = {
          id: `ATT-${Date.now()}`,
          courseId,
          date,
          slotLabel,
          topic,
          facultyId,
          source,
          records,
        };
        const nextSessions = [newSession, ...prev.attendanceSessions];
        const alerts = buildLowAttendanceAlerts(nextSessions, courseId, prev);
        lowAttendanceCount = alerts.length;
        return {
          ...prev,
          attendanceSessions: nextSessions,
          notifications: [...alerts, ...prev.notifications],
        };
      });
      return { lowAttendanceCount };
    },
    []
  );

  const simulateBiometricSync: UniversityContextValue['simulateBiometricSync'] = useCallback(
    (courseId, facultyId) => {
      let syncedStudents = 0;
      let alertsTriggered = 0;
      setState((prev) => {
        const course = prev.courses.find((c) => c.id === courseId);
        if (!course) return prev;
        const records: Record<string, AttendanceStatus> = {};
        course.enrolledStudentIds.forEach((sid, idx) => {
          records[sid] = idx === 0 && course.enrolledStudentIds.length > 1 ? 'Absent' : 'Present';
          syncedStudents += 1;
        });
        const newSession: AttendanceSession = {
          id: `ATT-BIO-${Date.now()}`,
          courseId,
          date: new Date().toISOString().slice(0, 10),
          slotLabel: 'Biometric Batch Sync',
          topic: `${course.code} Terminal Punch Import`,
          facultyId,
          source: 'Biometric Sync',
          records,
        };
        const nextSessions = [newSession, ...prev.attendanceSessions];
        const alerts = buildLowAttendanceAlerts(nextSessions, courseId, prev);
        alertsTriggered = alerts.length;
        const updatedIntegrations = prev.integrations.map((int) =>
          int.id === 'INT-BIO'
            ? {
                ...int,
                lastSyncedAt: new Date().toISOString(),
                recordsSynced: int.recordsSynced + syncedStudents,
                syncSummary: `Imported ${syncedStudents} RFID check-ins for ${course.code}`,
              }
            : int
        );
        return {
          ...prev,
          attendanceSessions: nextSessions,
          notifications: [...alerts, ...prev.notifications],
          integrations: updatedIntegrations,
        };
      });
      return { syncedStudents, alertsTriggered };
    },
    []
  );

  const submitCondonation: UniversityContextValue['submitCondonation'] = useCallback(
    ({ studentId, courseId, reason, sessionsRequested, supportingDoc }) => {
      setState((prev) => {
        const req: CondonationRequest = {
          id: `COND-${Date.now().toString().slice(-4)}`,
          studentId,
          courseId,
          reason,
          sessionsRequested,
          supportingDoc,
          status: 'Pending',
          createdAt: new Date().toISOString(),
        };
        const course = prev.courses.find((c) => c.id === courseId);
        const student = prev.users.find((u) => u.id === studentId);
        const facultyNotif: PortalNotification = {
          id: `NOTIF-COND-${Date.now()}`,
          recipientIds: course ? [course.facultyId, 'NU-ADM-001'] : ['NU-ADM-001'],
          category: 'Attendance',
          title: `Condonation Request: ${student?.name || studentId}`,
          message: `Requested ${sessionsRequested} session(s) condonation in ${course?.code || courseId}.`,
          createdAt: new Date().toISOString(),
          readBy: [],
          linkTo: '/portal/attendance',
        };
        return {
          ...prev,
          condonationRequests: [req, ...prev.condonationRequests],
          notifications: [facultyNotif, ...prev.notifications],
        };
      });
    },
    []
  );

  const reviewCondonation: UniversityContextValue['reviewCondonation'] = useCallback(
    (requestId, status, reviewerName, remarks) => {
      setState((prev) => {
        const target = prev.condonationRequests.find((r) => r.id === requestId);
        if (!target) return prev;
        const student = prev.users.find((u) => u.id === target.studentId);
        const course = prev.courses.find((c) => c.id === target.courseId);
        const recipients = [target.studentId];
        if (student?.linkedParentId) recipients.push(student.linkedParentId);

        const notif: PortalNotification = {
          id: `NOTIF-CREV-${Date.now()}`,
          recipientIds: recipients,
          category: 'Attendance',
          title: `Attendance Condonation ${status}`,
          message: `Your condonation request for ${course?.code || target.courseId} (${target.sessionsRequested} session) was ${status.toLowerCase()} by ${reviewerName}.`,
          createdAt: new Date().toISOString(),
          readBy: [],
          linkTo: '/portal/attendance',
        };
        return {
          ...prev,
          condonationRequests: prev.condonationRequests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status,
                  reviewedBy: reviewerName,
                  reviewedAt: new Date().toISOString(),
                  remarks,
                }
              : r
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    []
  );

  const toggleCourseEnrollment: UniversityContextValue['toggleCourseEnrollment'] = useCallback(
    (studentId, courseId) => {
      const now = Date.now();
      const win = state.registrationWindow;
      const start = new Date(win.startDate).getTime();
      const end = new Date(win.endDate).getTime();
      if (win.isLocked || now < start || now > end) {
        return { ok: false, error: 'Registration window is closed or locked by Administration.' };
      }

      const course = state.courses.find((c) => c.id === courseId);
      if (!course) return { ok: false, error: 'Course not found.' };
      if (course.type === 'Core') {
        return { ok: false, error: 'Core courses are mandatory and cannot be dropped.' };
      }

      const isEnrolled = course.enrolledStudentIds.includes(studentId);
      const currentCredits = state.courses
        .filter((c) => c.enrolledStudentIds.includes(studentId))
        .reduce((sum, c) => sum + c.credits, 0);

      if (isEnrolled) {
        const nextCredits = currentCredits - course.credits;
        if (nextCredits < win.minCredits) {
          return {
            ok: false,
            error: `Dropping ${course.code} reduces credits to ${nextCredits}, below minimum ${win.minCredits} credits.`,
          };
        }
      } else {
        if (course.enrolledStudentIds.length >= course.maxSeats) {
          return { ok: false, error: `${course.code} has reached its ${course.maxSeats}-seat cap.` };
        }
        const nextCredits = currentCredits + course.credits;
        if (nextCredits > win.maxCredits) {
          return {
            ok: false,
            error: `Adding ${course.code} exceeds the maximum ${win.maxCredits}-credit semester limit.`,
          };
        }
      }

      setState((prev) => ({
        ...prev,
        courses: prev.courses.map((c) =>
          c.id === courseId
            ? {
                ...c,
                enrolledStudentIds: isEnrolled
                  ? c.enrolledStudentIds.filter((id) => id !== studentId)
                  : [...c.enrolledStudentIds, studentId],
              }
            : c
        ),
      }));
      return { ok: true };
    },
    [state.courses, state.registrationWindow]
  );

  const updateRegistrationWindow = useCallback((patch: Partial<RegistrationWindow>) => {
    setState((prev) => ({
      ...prev,
      registrationWindow: { ...prev.registrationWindow, ...patch },
    }));
  }, []);

  const addCourse: UniversityContextValue['addCourse'] = useCallback((courseData) => {
    setState((prev) => ({
      ...prev,
      courses: [
        ...prev.courses,
        {
          ...courseData,
          id: `CRS-${courseData.code}-${Date.now().toString().slice(-3)}`,
          enrolledStudentIds: [],
        },
      ],
    }));
  }, []);

  const scheduleExam: UniversityContextValue['scheduleExam'] = useCallback((exam) => {
    setState((prev) => {
      const course = prev.courses.find((c) => c.id === exam.courseId);
      const recipients = course ? [...course.enrolledStudentIds] : ['ALL'];
      prev.users.forEach((u) => {
        if (u.role === 'parent' && u.linkedStudentId && recipients.includes(u.linkedStudentId)) {
          recipients.push(u.id);
        }
      });
      const notif: PortalNotification = {
        id: `NOTIF-EXM-${Date.now()}`,
        recipientIds: recipients,
        category: 'Examination',
        title: `Exam Scheduled: ${course?.code || ''} (${exam.examType})`,
        message: `${course?.title || 'Course'} ${exam.examType} scheduled on ${exam.date} (${exam.timeSlot}) in ${exam.room}.`,
        createdAt: new Date().toISOString(),
        readBy: [],
        linkTo: '/portal/exams',
      };
      return {
        ...prev,
        examSchedules: [
          ...prev.examSchedules,
          { ...exam, id: `EXM-${Date.now().toString().slice(-4)}` },
        ],
        notifications: [notif, ...prev.notifications],
      };
    });
  }, []);

  const saveStudentMark: UniversityContextValue['saveStudentMark'] = useCallback(
    ({ studentId, courseId, semester, internalMarks, externalMarks, publishNow }) => {
      setState((prev) => {
        const existing = prev.marks.find(
          (m) => m.studentId === studentId && m.courseId === courseId
        );
        const now = new Date().toISOString();
        const nextMarks = existing
          ? prev.marks.map((m) =>
              m.id === existing.id
                ? {
                    ...m,
                    internalMarks,
                    externalMarks,
                    isPublished: publishNow !== undefined ? publishNow : m.isPublished,
                    updatedAt: now,
                  }
                : m
            )
          : [
              ...prev.marks,
              {
                id: `MRK-${Date.now()}`,
                studentId,
                courseId,
                semester,
                internalMarks,
                externalMarks,
                isPublished: Boolean(publishNow),
                updatedAt: now,
              },
            ];

        const nextNotifs = [...prev.notifications];
        if (publishNow) {
          const course = prev.courses.find((c) => c.id === courseId);
          const student = prev.users.find((u) => u.id === studentId);
          const recipients = [studentId];
          if (student?.linkedParentId) recipients.push(student.linkedParentId);
          nextNotifs.unshift({
            id: `NOTIF-MRK-${Date.now()}-${studentId}`,
            recipientIds: recipients,
            category: 'Examination',
            title: `Result Published: ${course?.code || courseId}`,
            message: `Marks and grade for ${course?.title || courseId} are now available on the Examination Desk.`,
            createdAt: now,
            readBy: [],
            linkTo: '/portal/exams',
          });
        }
        return { ...prev, marks: nextMarks, notifications: nextNotifs };
      });
    },
    []
  );

  const publishCourseResults: UniversityContextValue['publishCourseResults'] = useCallback((courseId) => {
    let count = 0;
    setState((prev) => {
      const course = prev.courses.find((c) => c.id === courseId);
      const affectedStudents: string[] = [];
      const nextMarks = prev.marks.map((m) => {
        if (m.courseId === courseId && !m.isPublished) {
          count += 1;
          affectedStudents.push(m.studentId);
          return { ...m, isPublished: true, updatedAt: new Date().toISOString() };
        }
        return m;
      });
      if (affectedStudents.length === 0) return prev;
      const recipients = [...affectedStudents];
      prev.users.forEach((u) => {
        if (u.role === 'parent' && u.linkedStudentId && recipients.includes(u.linkedStudentId)) {
          recipients.push(u.id);
        }
      });
      const notif: PortalNotification = {
        id: `NOTIF-PUB-${Date.now()}`,
        recipientIds: recipients,
        category: 'Examination',
        title: `Semester Results Published: ${course?.code || courseId}`,
        message: `${course?.title || 'Course'} grades and SGPA computation are now live.`,
        createdAt: new Date().toISOString(),
        readBy: [],
        linkTo: '/portal/exams',
      };
      return {
        ...prev,
        marks: nextMarks,
        notifications: [notif, ...prev.notifications],
      };
    });
    return count;
  }, []);

  const payFeeInvoice: UniversityContextValue['payFeeInvoice'] = useCallback(
    ({ invoiceId, amount, method }) => {
      let createdPayment: FeePayment | null = null;
      setState((prev) => {
        const inv = prev.feeInvoices.find((f) => f.id === invoiceId);
        if (!inv) return prev;
        const paidAt = new Date().toISOString();
        const payment: FeePayment = {
          id: `PAY-${Date.now().toString().slice(-5)}`,
          invoiceId,
          studentId: inv.studentId,
          amount,
          method,
          transactionRef: `${method === 'UPI' ? 'UPI' : method === 'NetBanking' ? 'NB' : 'CARD'}-${Math.floor(
            10000000 + Math.random() * 89999999
          )}`,
          receiptNo: `NU-RCP-2026-${Math.floor(5000 + Math.random() * 4999)}`,
          paidAt,
        };
        createdPayment = payment;
        const nextPaid = Math.min(inv.totalAmount, inv.paidAmount + amount);
        const nextStatus: FeeInvoice['status'] =
          nextPaid >= inv.totalAmount ? 'Paid' : nextPaid > 0 ? 'Partial' : 'Pending';
        const student = prev.users.find((u) => u.id === inv.studentId);
        const recipients = [inv.studentId];
        if (student?.linkedParentId) recipients.push(student.linkedParentId);

        const notif: PortalNotification = {
          id: `NOTIF-FEE-${Date.now()}`,
          recipientIds: recipients,
          category: 'Fee',
          title: `Fee Payment Confirmed (₹${amount.toLocaleString('en-IN')})`,
          message: `Receipt ${payment.receiptNo} generated for Invoice ${inv.id} via ${method}.`,
          createdAt: paidAt,
          readBy: [],
          linkTo: '/portal/fees',
        };
        return {
          ...prev,
          feeInvoices: prev.feeInvoices.map((f) =>
            f.id === invoiceId ? { ...f, paidAmount: nextPaid, status: nextStatus } : f
          ),
          feePayments: [payment, ...prev.feePayments],
          notifications: [notif, ...prev.notifications],
        };
      });
      return createdPayment;
    },
    []
  );

  const submitGrievance: UniversityContextValue['submitGrievance'] = useCallback(
    ({ studentId, category, priority, subject, description, attachmentName }) => {
      const now = new Date().toISOString();
      const student = state.users.find((u) => u.id === studentId);
      const ticket: GrievanceTicket = {
        id: `NU-GRV-2026-${Math.floor(105 + Math.random() * 890)}`,
        studentId,
        category,
        priority,
        subject,
        description,
        attachmentName,
        status: 'Submitted',
        createdAt: now,
        updatedAt: now,
        timeline: [
          {
            status: 'Submitted',
            note: `Ticket submitted under ${category} (${priority} priority).`,
            actorName: student?.name || studentId,
            timestamp: now,
          },
        ],
        replies: [],
      };

      setState((prev) => ({
        ...prev,
        grievances: [ticket, ...prev.grievances],
        notifications: [
          {
            id: `NOTIF-GRV-${Date.now()}`,
            recipientIds: ['NU-ADM-001', 'NU-FAC-101', 'NU-FAC-102'],
            category: 'Grievance',
            title: `New Grievance ${ticket.id}: ${subject}`,
            message: `${student?.name || studentId} raised a ${priority} priority ticket under ${category}.`,
            createdAt: now,
            readBy: [],
            linkTo: '/portal/grievances',
          },
          ...prev.notifications,
        ],
      }));
      return ticket;
    },
    [state.users]
  );

  const updateGrievanceStatus: UniversityContextValue['updateGrievanceStatus'] = useCallback(
    (ticketId, status, note, actorName) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.grievances.find((g) => g.id === ticketId);
        if (!target) return prev;
        const notif: PortalNotification = {
          id: `NOTIF-GRVU-${Date.now()}`,
          recipientIds: [target.studentId],
          category: 'Grievance',
          title: `Grievance ${ticketId} marked ${status}`,
          message: note || `Status updated by ${actorName}.`,
          createdAt: now,
          readBy: [],
          linkTo: '/portal/grievances',
        };
        return {
          ...prev,
          grievances: prev.grievances.map((g) =>
            g.id === ticketId
              ? {
                  ...g,
                  status,
                  updatedAt: now,
                  timeline: [...g.timeline, { status, note, actorName, timestamp: now }],
                }
              : g
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    []
  );

  const replyGrievance: UniversityContextValue['replyGrievance'] = useCallback(
    (ticketId, senderName, senderRole, message) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        grievances: prev.grievances.map((g) =>
          g.id === ticketId
            ? {
                ...g,
                updatedAt: now,
                replies: [
                  ...g.replies,
                  {
                    id: `REP-${Date.now()}`,
                    senderName,
                    senderRole,
                    message,
                    timestamp: now,
                  },
                ],
              }
            : g
        ),
      }));
    },
    []
  );

  const postAnnouncement: UniversityContextValue['postAnnouncement'] = useCallback((params) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const ann: Announcement = {
        ...params,
        id: `ANN-${Date.now()}`,
        createdAt: now,
      };
      let recipients: string[] = ['ALL'];
      if (params.targetScope === 'Department' && params.targetDepartment) {
        recipients = prev.users
          .filter((u) => u.department === params.targetDepartment)
          .map((u) => u.id);
      } else if (params.targetScope === 'Course' && params.targetCourseId) {
        const c = prev.courses.find((cr) => cr.id === params.targetCourseId);
        recipients = c ? [...c.enrolledStudentIds] : ['ALL'];
      }
      const notif: PortalNotification = {
        id: `NOTIF-ANN-${Date.now()}`,
        recipientIds: recipients,
        category: 'Announcement',
        title: params.title,
        message: `${params.authorName} posted a ${params.category} announcement.`,
        createdAt: now,
        readBy: [],
        linkTo: '/portal/notices',
      };
      return {
        ...prev,
        announcements: [ann, ...prev.announcements],
        notifications: [notif, ...prev.notifications],
      };
    });
  }, []);

  const createAssignment: UniversityContextValue['createAssignment'] = useCallback((params) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const course = prev.courses.find((c) => c.id === params.courseId);
      const asn: Assignment = {
        ...params,
        id: `ASN-${Date.now()}`,
        createdAt: now,
        submissions: {},
      };
      const notif: PortalNotification = {
        id: `NOTIF-ASN-${Date.now()}`,
        recipientIds: course ? course.enrolledStudentIds : ['ALL'],
        category: 'Course',
        title: `New Assignment: ${course?.code || ''} — ${params.title}`,
        message: `Due on ${params.dueDate} (${params.maxMarks} marks).`,
        createdAt: now,
        readBy: [],
        linkTo: '/portal/notices',
      };
      return {
        ...prev,
        assignments: [asn, ...prev.assignments],
        notifications: [notif, ...prev.notifications],
      };
    });
  }, []);

  const submitAssignment: UniversityContextValue['submitAssignment'] = useCallback(
    (assignmentId, studentId, fileName, note) => {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                submissions: {
                  ...a.submissions,
                  [studentId]: {
                    submittedAt: new Date().toISOString(),
                    fileName,
                    note,
                  },
                },
              }
            : a
        ),
      }));
    },
    []
  );

  const markNotificationRead = useCallback((notificationId: string, userId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId && !n.readBy.includes(userId)
          ? { ...n, readBy: [...n.readBy, userId] }
          : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !n.readBy.includes(userId) ? { ...n, readBy: [...n.readBy, userId] } : n
      ),
    }));
  }, []);

  const registerUser: UniversityContextValue['registerUser'] = useCallback((userData) => {
    const initials = userData.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('');
    const prefix =
      userData.role === 'student'
        ? `NU26${(userData.department || 'GEN').slice(0, 3).toUpperCase()}`
        : userData.role === 'faculty'
        ? 'NU-FAC-'
        : userData.role === 'parent'
        ? 'NU-PAR-'
        : 'NU-ADM-';
    const id = userData.rollNumber || `${prefix}${Math.floor(100 + Math.random() * 899)}`;
    const created: UserAccount = {
      ...userData,
      id,
      avatarInitials: initials || 'NU',
      rollNumber: userData.role === 'student' ? userData.rollNumber || id : undefined,
      creditsEarned: userData.role === 'student' ? userData.creditsEarned ?? 0 : undefined,
      creditsRequired: userData.role === 'student' ? userData.creditsRequired ?? 160 : undefined,
      cgpa: userData.role === 'student' ? userData.cgpa ?? 8.0 : undefined,
      academicHistory:
        userData.role === 'student'
          ? userData.academicHistory ?? [
              { semester: userData.semester || 1, sgpa: 8.0, credits: 22, status: 'In Progress' },
            ]
          : undefined,
    };

    setState((prev) => {
      const nextInvoices = [...prev.feeInvoices];
      if (created.role === 'student') {
        nextInvoices.push({
          id: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
          studentId: created.id,
          semester: created.semester || 1,
          academicYear: '2026–27',
          tuitionFee: 68000,
          hostelAndMessFee: 30000,
          examAndLabFee: 6000,
          libraryAndSportsFee: 3500,
          totalAmount: 107500,
          paidAmount: 0,
          dueDate: '2026-12-30',
          status: 'Pending',
        });
      }
      return {
        ...prev,
        users: [...prev.users, created],
        feeInvoices: nextInvoices,
      };
    });
    return created;
  }, []);

  const updateUser: UniversityContextValue['updateUser'] = useCallback((userId, patch) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
    }));
  }, []);

  const deleteUser: UniversityContextValue['deleteUser'] = useCallback((userId) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      courses: prev.courses.map((c) => ({
        ...c,
        enrolledStudentIds: c.enrolledStudentIds.filter((sid) => sid !== userId),
      })),
    }));
  }, []);

  const updateDepartmentPolicy: UniversityContextValue['updateDepartmentPolicy'] = useCallback(
    (code, patch) => {
      setState((prev) => ({
        ...prev,
        departments: prev.departments.map((d) => (d.code === code ? { ...d, ...patch } : d)),
      }));
    },
    []
  );

  const addTimetableSlot: UniversityContextValue['addTimetableSlot'] = useCallback(
    (slot) => {
      const clash = detectTimetableClash(slot, state.timetable);
      if (clash) {
        return { ok: false, error: clash };
      }
      setState((prev) => ({
        ...prev,
        timetable: [...prev.timetable, { ...slot, id: `TT-${Date.now().toString().slice(-4)}` }],
      }));
      return { ok: true };
    },
    [state.timetable]
  );

  const deleteTimetableSlot = useCallback((slotId: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== slotId),
    }));
  }, []);

  const toggleIntegration = useCallback((integrationId: string) => {
    setState((prev) => ({
      ...prev,
      integrations: prev.integrations.map((int) =>
        int.id === integrationId ? { ...int, connected: !int.connected } : int
      ),
    }));
  }, []);

  const syncIntegrationNow = useCallback((integrationId: string) => {
    setState((prev) => ({
      ...prev,
      integrations: prev.integrations.map((int) => {
        if (int.id !== integrationId) return int;
        const delta = Math.floor(4 + Math.random() * 18);
        return {
          ...int,
          lastSyncedAt: new Date().toISOString(),
          recordsSynced: int.recordsSynced + delta,
          syncSummary: `Synced +${delta} records successfully at ${new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
        };
      }),
    }));
  }, []);

  const submitFeedback: UniversityContextValue['submitFeedback'] = useCallback((params) => {
    setState((prev) => ({
      ...prev,
      feedbackList: [
        {
          ...params,
          id: `FB-${Date.now().toString().slice(-5)}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.feedbackList,
      ],
    }));
  }, []);

  const value: UniversityContextValue = {
    state,
    currentUser,
    login,
    logout,
    resetDemoData,
    markAttendanceSession,
    simulateBiometricSync,
    submitCondonation,
    reviewCondonation,
    toggleCourseEnrollment,
    updateRegistrationWindow,
    addCourse,
    scheduleExam,
    saveStudentMark,
    publishCourseResults,
    payFeeInvoice,
    submitGrievance,
    updateGrievanceStatus,
    replyGrievance,
    postAnnouncement,
    createAssignment,
    submitAssignment,
    markNotificationRead,
    markAllNotificationsRead,
    registerUser,
    updateUser,
    deleteUser,
    updateDepartmentPolicy,
    addTimetableSlot,
    deleteTimetableSlot,
    toggleIntegration,
    syncIntegrationNow,
    submitFeedback,
  };

  return <UniversityContext.Provider value={value}>{children}</UniversityContext.Provider>;
};

export function useUniversity() {
  const ctx = useContext(UniversityContext);
  if (!ctx) throw new Error('useUniversity must be used inside UniversityProvider');
  return ctx;
}
