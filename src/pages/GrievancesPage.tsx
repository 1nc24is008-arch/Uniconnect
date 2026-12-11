import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, MessageSquare, Paperclip, Plus, Send } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { GrievanceCategory, GrievancePriority, GrievanceStatus } from '../types/university';
import { formatDateTime } from '../utils/helpers';

const STAGES: GrievanceStatus[] = ['Submitted', 'In Review', 'Resolved'];

export const GrievancesPage: React.FC = () => {
  const { state, currentUser, submitGrievance, updateGrievanceStatus, replyGrievance } =
    useUniversity();
  const { showToast } = useUI();

  const isStaff = currentUser?.role === 'faculty' || currentUser?.role === 'admin';
  const [statusFilter, setStatusFilter] = useState<'ALL' | GrievanceStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string>(state.grievances[0]?.id || '');

  // New Ticket Form
  const [showNew, setShowNew] = useState(false);
  const [category, setCategory] = useState<GrievanceCategory>('Academic');
  const [priority, setPriority] = useState<GrievancePriority>('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState('');

  // Reply / Status Note
  const [replyText, setReplyText] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const visibleTickets = useMemo(() => {
    const base = isStaff
      ? state.grievances
      : state.grievances.filter((g) => g.studentId === currentUser?.id);
    return base.filter((g) => statusFilter === 'ALL' || g.status === statusFilter);
  }, [state.grievances, isStaff, currentUser, statusFilter]);

  const activeTicket =
    visibleTickets.find((g) => g.id === selectedId) || visibleTickets[0] || null;

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (subject.trim().length < 5 || description.trim().length < 10) {
      showToast('Complete ticket details', 'error', 'Enter a clear subject and description.');
      return;
    }
    const created = submitGrievance({
      studentId: currentUser.id,
      category,
      priority,
      subject: subject.trim(),
      description: description.trim(),
      attachmentName: attachment.trim() || undefined,
    });
    setSelectedId(created.id);
    setSubject('');
    setDescription('');
    setAttachment('');
    setShowNew(false);
    showToast(`Ticket ${created.id} Submitted`, 'success', 'Track status timeline in real time.');
  };

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !currentUser || !replyText.trim()) return;
    replyGrievance(activeTicket.id, currentUser.name, currentUser.role, replyText.trim());
    setReplyText('');
    showToast('Reply posted', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Student Grievance & Redressal Portal
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Transparent tracking from submission to department review and resolution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['ALL', 'Submitted', 'In Review', 'Resolved', 'Rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>

          {currentUser?.role === 'student' && (
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Raise Grievance</span>
            </button>
          )}
        </div>
      </div>

      {/* Submit Grievance Form */}
      {showNew && currentUser?.role === 'student' && (
        <form
          onSubmit={handleSubmitTicket}
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            New Grievance Ticket
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GrievanceCategory)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Academic">Academic</option>
                <option value="Examination">Examination</option>
                <option value="Fee & Scholarship">Fee & Scholarship</option>
                <option value="Hostel & Campus">Hostel & Campus</option>
                <option value="IT & Portal">IT & Portal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as GrievancePriority)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold">Attachment (Optional Filename)</label>
              <input
                type="text"
                value={attachment}
                onChange={(e) => setAttachment(e.target.value)}
                placeholder="e.g. Receipt_Screenshot.png"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs font-semibold">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of the issue"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="mt-3">
            <label className="block text-xs font-semibold">Detailed Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include course codes, dates, or room numbers..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      )}

      {/* Split List + Ticket Detail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {visibleTickets.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No grievance tickets match this filter.
            </div>
          ) : (
            visibleTickets.map((t) => {
              const st = state.users.find((u) => u.id === t.studentId);
              const selected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`block w-full rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? 'border-[#0B1F3A] bg-white shadow-xs dark:border-amber-500 dark:bg-slate-900'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-semibold text-slate-500">{t.id}</span>
                    <span
                      className={`font-semibold ${
                        t.status === 'Resolved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : t.status === 'Rejected'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {t.subject}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {t.category} · {t.priority} Priority · {st?.name}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Ticket Detail + Timeline */}
        <div className="lg:col-span-7">
          {activeTicket ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {activeTicket.id} · {activeTicket.category} · {activeTicket.priority} Priority
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {activeTicket.subject}
                  </h3>
                </div>
                <span className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-amber-400">
                  {activeTicket.status}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {activeTicket.description}
              </p>

              {activeTicket.attachmentName && (
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#0B1F3A] dark:text-amber-400">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Attachment: {activeTicket.attachmentName}</span>
                </div>
              )}

              {/* Status Timeline Stepper */}
              <div className="mt-6 rounded-lg bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Resolution Timeline
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  {STAGES.map((stage, idx) => {
                    const reached =
                      activeTicket.status === stage ||
                      (stage === 'Submitted') ||
                      (stage === 'In Review' &&
                        (activeTicket.status === 'Resolved' || activeTicket.status === 'Rejected'));
                    return (
                      <div key={stage} className="flex items-center gap-2">
                        {reached ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className={reached ? 'font-semibold' : 'text-slate-400'}>
                          {idx === 2 && activeTicket.status === 'Rejected' ? 'Rejected' : stage}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                  {activeTicket.timeline.map((ev, i) => (
                    <div key={i} className="flex items-start justify-between gap-2 text-[11px]">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {ev.status}:
                        </span>{' '}
                        <span className="text-slate-600 dark:text-slate-400">{ev.note}</span>
                      </div>
                      <span className="shrink-0 font-mono text-slate-400 tabular-nums">
                        {formatDateTime(ev.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Staff Status Update Controls */}
              {isStaff && (
                <div className="mt-5 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Update Ticket Status
                  </p>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Status transition note..."
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <div className="flex gap-1.5">
                      {(['In Review', 'Resolved', 'Rejected'] as GrievanceStatus[]).map((nextSt) => (
                        <button
                          key={nextSt}
                          type="button"
                          onClick={() => {
                            updateGrievanceStatus(
                              activeTicket.id,
                              nextSt,
                              statusNote.trim() || `Marked ${nextSt} by ${currentUser?.name}`,
                              currentUser?.name || 'Staff'
                            );
                            setStatusNote('');
                            showToast(`Ticket marked ${nextSt}`, 'success');
                          }}
                          className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-[#0B1F3A] hover:text-white dark:border-slate-700 dark:hover:bg-amber-500 dark:hover:text-slate-950"
                        >
                          {nextSt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Replies Thread */}
              <div className="mt-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <MessageSquare className="h-4 w-4" />
                  <span>Conversation ({activeTicket.replies.length})</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {activeTicket.replies.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {r.senderName} ({r.senderRole})
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {formatDateTime(r.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700 dark:text-slate-300">{r.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleReply} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Select a ticket to inspect its status timeline.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
