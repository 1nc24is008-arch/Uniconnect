import React, { useMemo, useState } from 'react';
import { Bell, Check, CheckCheck, FileUp, Megaphone, Plus, Upload } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { Announcement, DepartmentCode, NotificationCategory } from '../types/university';
import { formatDateTime, formatShortDate } from '../utils/helpers';

export const NoticesPage: React.FC = () => {
  const {
    state,
    currentUser,
    postAnnouncement,
    createAssignment,
    submitAssignment,
    markNotificationRead,
    markAllNotificationsRead,
  } = useUniversity();
  const { showToast } = useUI();

  const isStaff = currentUser?.role === 'faculty' || currentUser?.role === 'admin';
  const [activeTab, setActiveTab] = useState<'announcements' | 'assignments' | 'notifications'>(
    'announcements'
  );
  const [notifCategory, setNotifCategory] = useState<'ALL' | NotificationCategory>('ALL');

  // Post Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annScope, setAnnScope] = useState<Announcement['targetScope']>('All');
  const [annDept, setAnnDept] = useState<DepartmentCode>('CSE');
  const [annCategory, setAnnCategory] = useState<Announcement['category']>('Academic');

  // Upload Assignment Form
  const [asnCourseId, setAsnCourseId] = useState(state.courses[0].id);
  const [asnTitle, setAsnTitle] = useState('');
  const [asnDesc, setAsnDesc] = useState('');
  const [asnDue, setAsnDue] = useState('2026-12-22');
  const [asnMarks, setAsnMarks] = useState(15);
  const [asnFile, setAsnFile] = useState('Assignment_Brief.pdf');

  // Student Submission
  const [submissionFile, setSubmissionFile] = useState<Record<string, string>>({});

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return state.notifications.filter(
      (n) =>
        (n.recipientIds.includes('ALL') ||
          n.recipientIds.includes(currentUser.id) ||
          currentUser.role === 'admin') &&
        (notifCategory === 'ALL' || n.category === notifCategory)
    );
  }, [state.notifications, currentUser, notifCategory]);

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !annTitle.trim() || !annContent.trim()) {
      showToast('Title and message required', 'error');
      return;
    }
    postAnnouncement({
      title: annTitle.trim(),
      content: annContent.trim(),
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      targetScope: annScope,
      targetDepartment: annScope === 'Department' ? annDept : undefined,
      category: annCategory,
    });
    setAnnTitle('');
    setAnnContent('');
    showToast('Announcement Published', 'success', 'Notifications delivered to target recipients.');
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !asnTitle.trim()) {
      showToast('Assignment title required', 'error');
      return;
    }
    createAssignment({
      courseId: asnCourseId,
      title: asnTitle.trim(),
      description: asnDesc.trim() || 'Refer to attached specification document.',
      dueDate: asnDue,
      maxMarks: asnMarks,
      attachmentName: asnFile.trim() || undefined,
      createdBy: currentUser.id,
    });
    setAsnTitle('');
    setAsnDesc('');
    showToast('Assignment Uploaded', 'success', 'Enrolled students have been notified.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Announcements, Assignments & Notification Center
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Campus circulars, coursework deadlines, and categorized alerts.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'announcements', label: 'Announcements' },
              { id: 'assignments', label: 'Assignments' },
              { id: 'notifications', label: 'Notifications' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                activeTab === t.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements Tab */}
      {activeTab === 'announcements' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {isStaff && (
            <form
              onSubmit={handlePostAnnouncement}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Post Announcement
                </h3>
              </div>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold">Target Audience</label>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <select
                      value={annScope}
                      onChange={(e) => setAnnScope(e.target.value as Announcement['targetScope'])}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="All">All Campus</option>
                      <option value="Department">Department</option>
                    </select>
                    {annScope === 'Department' ? (
                      <select
                        value={annDept}
                        onChange={(e) => setAnnDept(e.target.value as DepartmentCode)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {state.departments.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.code}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={annCategory}
                        onChange={(e) => setAnnCategory(e.target.value as Announcement['category'])}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="Academic">Academic</option>
                        <option value="Examination">Examination</option>
                        <option value="Events">Events</option>
                        <option value="Administration">Administration</option>
                      </select>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Headline</label>
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Revised Lab Evaluation Schedule"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Message</label>
                  <textarea
                    rows={4}
                    value={annContent}
                    onChange={(e) => setAnnContent(e.target.value)}
                    placeholder="Enter notice details..."
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Publish Circular</span>
                </button>
              </div>
            </form>
          )}

          <div className={`space-y-4 ${isStaff ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
            {state.announcements.map((ann) => (
              <div
                key={ann.id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#0B1F3A] dark:text-amber-400">
                    {ann.category} ·{' '}
                    {ann.targetScope === 'Department'
                      ? `${ann.targetDepartment} Dept`
                      : 'All University'}
                  </span>
                  <span className="font-mono tabular-nums">{formatDateTime(ann.createdAt)}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                  {ann.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {ann.content}
                </p>
                <p className="mt-3 text-xs font-medium text-slate-500">
                  Posted by {ann.authorName}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assignments Tab */}
      {activeTab === 'assignments' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {isStaff && (
            <form
              onSubmit={handleCreateAssignment}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-[#0B1F3A] dark:text-amber-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Upload Course Assignment
                </h3>
              </div>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold">Course</label>
                  <select
                    value={asnCourseId}
                    onChange={(e) => setAsnCourseId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {state.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Assignment Title</label>
                  <input
                    type="text"
                    value={asnTitle}
                    onChange={(e) => setAsnTitle(e.target.value)}
                    placeholder="Lab 5: Distributed Consensus"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold">Due Date</label>
                    <input
                      type="date"
                      value={asnDue}
                      onChange={(e) => setAsnDue(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">Max Marks</label>
                    <input
                      type="number"
                      min={5}
                      max={50}
                      value={asnMarks}
                      onChange={(e) => setAsnMarks(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Brief Filename</label>
                  <input
                    type="text"
                    value={asnFile}
                    onChange={(e) => setAsnFile(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Instructions</label>
                  <textarea
                    rows={3}
                    value={asnDesc}
                    onChange={(e) => setAsnDesc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                >
                  Publish Assignment
                </button>
              </div>
            </form>
          )}

          <div className={`space-y-4 ${isStaff ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
            {state.assignments.map((asn) => {
              const crs = state.courses.find((c) => c.id === asn.courseId);
              const mySub = currentUser ? asn.submissions[currentUser.id] : undefined;
              const subCount = Object.keys(asn.submissions).length;
              return (
                <div
                  key={asn.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#0B1F3A] dark:text-amber-400">
                      {crs?.code} · {crs?.title}
                    </span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                      Due {formatShortDate(asn.dueDate)} · {asn.maxMarks} Marks
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                    {asn.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {asn.description}
                  </p>
                  {asn.attachmentName && (
                    <p className="mt-2 text-xs text-slate-500">Resource: {asn.attachmentName}</p>
                  )}

                  {currentUser?.role === 'student' && (
                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {mySub ? (
                        <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400">
                          <span className="font-semibold">
                            Submitted: {mySub.fileName}
                          </span>
                          <span className="font-mono">{formatDateTime(mySub.submittedAt)}</span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={submissionFile[asn.id] || ''}
                            onChange={(e) =>
                              setSubmissionFile((s) => ({ ...s, [asn.id]: e.target.value }))
                            }
                            placeholder="Filename e.g. RollNo_Lab4.zip"
                            className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const fname =
                                submissionFile[asn.id]?.trim() || `${currentUser.id}_${asn.id}.pdf`;
                              submitAssignment(asn.id, currentUser.id, fname);
                              showToast('Assignment Submitted', 'success', `Uploaded ${fname}`);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Submit Work</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isStaff && (
                    <p className="mt-3 border-t border-slate-100 pt-2.5 font-mono text-xs text-slate-500 dark:border-slate-800">
                      {subCount} / {crs?.enrolledStudentIds.length || 0} student submission(s) received
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Notification Center Tab */}
      {activeTab === 'notifications' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'Attendance', 'Examination', 'Fee', 'Announcement', 'Grievance', 'Course'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNotifCategory(cat)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      notifCategory === cat
                        ? 'bg-[#0B1F3A] text-white dark:bg-amber-500 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsRead(currentUser.id);
                  showToast('All notifications marked read', 'info');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:underline dark:text-amber-400"
              >
                <CheckCheck className="h-4 w-4" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {userNotifications.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                <Bell className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                No notifications in this category.
              </div>
            ) : (
              userNotifications.map((n) => {
                const isRead = currentUser ? n.readBy.includes(currentUser.id) : true;
                return (
                  <div
                    key={n.id}
                    className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center ${
                      !isRead ? 'bg-amber-50/40 px-3 dark:bg-amber-950/10' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-[#0B1F3A] dark:text-amber-400">
                          {n.category}
                        </span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">{formatDateTime(n.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                    </div>
                    {!isRead && currentUser && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id, currentUser.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark read</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
