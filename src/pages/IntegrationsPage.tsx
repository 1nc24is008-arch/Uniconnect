import React, { useState } from 'react';
import { CheckCircle2, PlugZap, Power, RefreshCw, XCircle } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { formatDateTime } from '../utils/helpers';

export const IntegrationsPage: React.FC = () => {
  const { state, toggleIntegration, syncIntegrationNow } = useUniversity();
  const { showToast } = useUI();
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const handleSync = (id: string, name: string) => {
    setSyncingId(id);
    setTimeout(() => {
      syncIntegrationNow(id);
      setSyncingId(null);
      showToast(`${name} Synced`, 'success', 'Latest records imported into UniConnect.');
    }, 450);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <PlugZap className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              External Campus Integrations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage connections and run on-demand syncs with payment gateways, biometric terminals, LMS, scholarship, and placement platforms.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {state.integrations.map((int) => {
          const isSyncing = syncingId === int.id;
          return (
            <div
              key={int.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {int.category} · {int.provider}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {int.name}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
                      int.connected
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {int.connected ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Connected</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        <span>Disconnected</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {int.description}
                </p>

                <div className="mt-4 rounded-lg bg-slate-50 p-3.5 text-xs dark:bg-slate-800/70">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Last Synced</span>
                    <span className="font-mono tabular-nums">{formatDateTime(int.lastSyncedAt)}</span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Synced Records</span>
                    <span className="font-mono font-semibold tabular-nums">{int.recordsSynced}</span>
                  </div>
                  <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    {int.syncSummary}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    toggleIntegration(int.id);
                    showToast(
                      int.connected ? `${int.name} Disconnected` : `${int.name} Connected`,
                      'info'
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    int.connected
                      ? 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      : 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{int.connected ? 'Disconnect' : 'Connect'}</span>
                </button>

                <button
                  type="button"
                  disabled={!int.connected || isSyncing}
                  onClick={() => handleSync(int.id, int.name)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
