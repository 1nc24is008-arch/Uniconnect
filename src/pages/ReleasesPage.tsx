import React from 'react';
import { Sparkles, Star } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { formatDateTime, formatShortDate } from '../utils/helpers';

export const ReleasesPage: React.FC = () => {
  const { state, currentUser } = useUniversity();

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              What's New — UniConnect Release Notes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Continuous feature releases for Nagarjuna University. Use the floating Give Feedback button on any screen to share stakeholder input.
            </p>
          </div>
        </div>
      </div>

      {/* Release Notes Timeline */}
      <div className="space-y-4">
        {state.releaseNotes.map((rel) => (
          <div
            key={rel.version}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-amber-400">
                {rel.version}
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                Released {formatShortDate(rel.date)}
              </span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
              {rel.title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{rel.summary}</p>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs text-slate-700 dark:text-slate-300">
              {rel.changes.map((chg, idx) => (
                <li key={idx}>{chg}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Stakeholder Feedback Section */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {currentUser?.role === 'admin'
                ? 'All Collected Stakeholder Feedback'
                : 'Recent Campus Feedback'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submitted across all portal roles via the Give Feedback button
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
            {state.feedbackList.length} total
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {state.feedbackList.map((fb) => (
            <div
              key={fb.id}
              className="rounded-lg border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {fb.userName} · <span className="capitalize">{fb.userRole}</span>
                </span>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: fb.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {fb.area} · {formatDateTime(fb.createdAt)}
              </p>
              <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">{fb.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
