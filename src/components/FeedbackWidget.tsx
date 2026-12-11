import React, { useState } from 'react';
import { MessageSquarePlus, Star, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';

const AREAS = [
  'Dashboard & Navigation',
  'Attendance Management',
  'Course Registration',
  'Examinations & Results',
  'Fee Payments & Receipts',
  'Grievance Portal',
  'Timetable & Scheduling',
  'Integrations & Admin',
];

export const FeedbackWidget: React.FC = () => {
  const { currentUser, submitFeedback } = useUniversity();
  const { showToast } = useUI();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [area, setArea] = useState(AREAS[0]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 6) {
      setError('Please enter at least a brief sentence of feedback.');
      return;
    }
    submitFeedback({
      userId: currentUser?.id || 'GUEST',
      userName: currentUser?.name || 'Campus Visitor',
      userRole: currentUser?.role || 'student',
      rating,
      area,
      comment: comment.trim(),
      pagePath: location.pathname,
    });
    setComment('');
    setRating(5);
    setError('');
    setOpen(false);
    showToast('Feedback recorded', 'success', 'Thank you for helping improve UniConnect.');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-[#0B1F3A] px-3.5 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#132E53] dark:border-amber-400/50 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500 whitespace-nowrap"
      >
        <MessageSquarePlus className="h-4 w-4 text-amber-400 dark:text-slate-950" />
        <span>Give Feedback</span>
      </button>

      {open && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Release Feedback
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  UniConnect v2.4.0 · Nagarjuna University Stakeholder Review
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close feedback modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Overall Experience Rating
                </label>
                <div className="mt-2 flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="rounded-md p-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={`Rate ${star} out of 5`}
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-mono text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                    {rating}/5
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="fb-area"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Module Tested
                </label>
                <select
                  id="fb-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {AREAS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="fb-comment"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Observations & Suggestions
                </label>
                <textarea
                  id="fb-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    setError('');
                  }}
                  placeholder="Share what worked well or what needs adjustment..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
                >
                  Submit Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
