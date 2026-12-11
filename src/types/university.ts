export type UserRole = 'student' | 'faculty' | 'parent' | 'admin';

export type DepartmentCode = 'CSE' | 'ECE' | 'Mechanical' | 'MBA' | 'Arts & Science';

export interface GradeBand {
  grade: string;
  minPercentage: number;
  points: number;
  label: string;
}

export interface DepartmentPolicy {
  code: DepartmentCode;
  name: string;
  hodName: string;
  attendanceThreshold: number; // e.g. 85 or 75
  internalWeightage: number; // e.g. 40
  externalWeightage: number; // e.g. 60
  assessmentBreakdown: string; // e.g. "20% Mid-Term · 15% Lab/Assignment · 5% Quiz"
  gradingRules: GradeBand[];
}

export interface AcademicHistoryItem {
  semester: number;
  sgpa: number;
  credits: number;
  status: 'Passed' | 'In Progress';
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department?: DepartmentCode;
  avatarInitials: string;
  phone: string;
  // Student fields
  rollNumber?: string;
  semester?: number;
  batch?: string;
  admissionDate?: string;
  guardianName?: string;
  linkedParentId?: string;
  creditsEarned?: number;
  creditsRequired?: number;
  cgpa?: number;
  academicHistory?: AcademicHistoryItem[];
  // Faculty fields
  designation?: string;
  employeeId?: string;
  specialization?: string;
  maxWeeklyHours?: number;
  // Parent fields
  linkedStudentId?: string;
  relation?: string;
  // Account status
  active: boolean;
}

export type CourseType = 'Core' | 'Elective' | 'Interdisciplinary';

export interface Course {
  id: string;
  code: string;
  title: string;
  department: DepartmentCode;
  semester: number;
  credits: number;
  type: CourseType;
  facultyId: string;
  maxSeats: number;
  enrolledStudentIds: string[];
  weeklyHours: number;
  description: string;
}

export interface RegistrationWindow {
  semesterLabel: string;
  startDate: string; // ISO
  endDate: string; // ISO
  minCredits: number;
  maxCredits: number;
  isLocked: boolean;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late';

export interface AttendanceSession {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  slotLabel: string;
  topic: string;
  facultyId: string;
  source: 'Manual' | 'Biometric Sync';
  records: Record<string, AttendanceStatus>;
}

export interface CondonationRequest {
  id: string;
  studentId: string;
  courseId: string;
  reason: string;
  sessionsRequested: number;
  supportingDoc: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  remarks?: string;
}

export interface ExamSchedule {
  id: string;
  courseId: string;
  examType: 'Mid-Term' | 'End-Semester' | 'Practical';
  date: string;
  timeSlot: string;
  room: string;
  maxMarks: number;
  status: 'Scheduled' | 'Completed';
}

export interface StudentMark {
  id: string;
  studentId: string;
  courseId: string;
  semester: number;
  internalMarks: number; // out of department internalWeightage
  externalMarks: number; // out of department externalWeightage
  isPublished: boolean;
  updatedAt: string;
}

export interface FeeInvoice {
  id: string;
  studentId: string;
  semester: number;
  academicYear: string;
  tuitionFee: number;
  hostelAndMessFee: number;
  examAndLabFee: number;
  libraryAndSportsFee: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: 'Paid' | 'Partial' | 'Pending';
}

export interface FeePayment {
  id: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  method: 'UPI' | 'Debit/Credit Card' | 'NetBanking';
  transactionRef: string;
  receiptNo: string;
  paidAt: string;
}

export type GrievanceCategory =
  | 'Academic'
  | 'Examination'
  | 'Fee & Scholarship'
  | 'Hostel & Campus'
  | 'IT & Portal';

export type GrievancePriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type GrievanceStatus = 'Submitted' | 'In Review' | 'Resolved' | 'Rejected';

export interface GrievanceTimelineEvent {
  status: GrievanceStatus;
  note: string;
  actorName: string;
  timestamp: string;
}

export interface GrievanceReply {
  id: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  timestamp: string;
}

export interface GrievanceTicket {
  id: string;
  studentId: string;
  category: GrievanceCategory;
  priority: GrievancePriority;
  subject: string;
  description: string;
  attachmentName?: string;
  status: GrievanceStatus;
  createdAt: string;
  updatedAt: string;
  timeline: GrievanceTimelineEvent[];
  replies: GrievanceReply[];
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  targetScope: 'All' | 'Department' | 'Course';
  targetDepartment?: DepartmentCode;
  targetCourseId?: string;
  category: 'Academic' | 'Examination' | 'Events' | 'Administration';
  createdAt: string;
}

export interface AssignmentSubmission {
  submittedAt: string;
  fileName: string;
  note?: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
  attachmentName?: string;
  createdBy: string;
  createdAt: string;
  submissions: Record<string, AssignmentSubmission>;
}

export type NotificationCategory =
  | 'Attendance'
  | 'Examination'
  | 'Fee'
  | 'Announcement'
  | 'Grievance'
  | 'Course';

export interface PortalNotification {
  id: string;
  recipientIds: string[]; // specific user IDs or ['ALL']
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  readBy: string[];
  linkTo?: string;
}

export interface Classroom {
  id: string;
  name: string;
  building: string;
  capacity: number;
  type: 'Lecture Hall' | 'Computer Lab' | 'Seminar Room';
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface TimetableSlot {
  id: string;
  courseId: string;
  facultyId: string;
  department: DepartmentCode;
  semester: number;
  day: DayOfWeek;
  startTime: string; // "09:00"
  endTime: string;   // "10:00"
  roomId: string;
}

export interface ExternalIntegration {
  id: string;
  name: string;
  provider: string;
  category: string;
  description: string;
  connected: boolean;
  lastSyncedAt: string;
  syncSummary: string;
  recordsSynced: number;
}

export interface ReleaseNote {
  version: string;
  date: string;
  title: string;
  summary: string;
  changes: string[];
}

export interface StakeholderFeedback {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  rating: number;
  area: string;
  comment: string;
  pagePath: string;
  createdAt: string;
}

export interface UniversityState {
  users: UserAccount[];
  departments: DepartmentPolicy[];
  courses: Course[];
  registrationWindow: RegistrationWindow;
  attendanceSessions: AttendanceSession[];
  condonationRequests: CondonationRequest[];
  examSchedules: ExamSchedule[];
  marks: StudentMark[];
  feeInvoices: FeeInvoice[];
  feePayments: FeePayment[];
  grievances: GrievanceTicket[];
  announcements: Announcement[];
  assignments: Assignment[];
  notifications: PortalNotification[];
  classrooms: Classroom[];
  timetable: TimetableSlot[];
  integrations: ExternalIntegration[];
  releaseNotes: ReleaseNote[];
  feedbackList: StakeholderFeedback[];
}
