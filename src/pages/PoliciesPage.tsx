import React, { useState } from 'react';
import { Save, Settings2 } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { DepartmentCode, GradeBand } from '../types/university';

export const PoliciesPage: React.FC = () => {
  const { state, updateDepartmentPolicy, updateRegistrationWindow } = useUniversity();
  const { showToast } = useUI();

  const [selectedDept, setSelectedDept] = useState<DepartmentCode>('CSE');
  const activePolicy = state.departments.find((d) => d.code === selectedDept) || state.departments[0];

  const [threshold, setThreshold] = useState(activePolicy.attendanceThreshold);
  const [internalW, setInternalW] = useState(activePolicy.internalWeightage);
  const [breakdown, setBreakdown] = useState(activePolicy.assessmentBreakdown);
  const [gradingRules, setGradingRules] = useState<GradeBand[]>(activePolicy.gradingRules);

  // Registration Window Controls
  const [minCredits, setMinCredits] = useState(state.registrationWindow.minCredits);
  const [maxCredits, setMaxCredits] = useState(state.registrationWindow.maxCredits);
  const [endDate, setEndDate] = useState(state.registrationWindow.endDate.slice(0, 10));

  const handleSelectDept = (code: DepartmentCode) => {
    setSelectedDept(code);
    const p = state.departments.find((d) => d.code === code);
    if (p) {
      setThreshold(p.attendanceThreshold);
      setInternalW(p.internalWeightage);
      setBreakdown(p.assessmentBreakdown);
      setGradingRules(p.gradingRules);
    }
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (threshold < 50 || threshold > 100) {
      showToast('Invalid threshold', 'error', 'Attendance threshold must be between 50% and 100%.');
      return;
    }
    if (internalW < 10 || internalW > 70) {
      showToast('Invalid internal weight', 'error', 'Internal weightage must be between 10% and 70%.');
      return;
    }
    updateDepartmentPolicy(selectedDept, {
      attendanceThreshold: threshold,
      internalWeightage: internalW,
      externalWeightage: 100 - internalW,
      assessmentBreakdown: breakdown,
      gradingRules,
    });
    showToast(
      `${selectedDept} Policy Updated`,
      'success',
      `Attendance (${threshold}%), Assessment (${internalW}/${100 - internalW}), and grading bands applied system-wide.`
    );
  };

  const handleSaveWindow = (e: React.FormEvent) => {
    e.preventDefault();
    updateRegistrationWindow({
      minCredits,
      maxCredits,
      endDate: `${endDate}T23:59:00`,
    });
    showToast('Registration Window Settings Saved', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Settings2 className="h-5 w-5 text-[#0B1F3A] dark:text-amber-400" />
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Department Policies & Academic Rules
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes made here dynamically recalculate attendance warnings, marksheets, and SGPA across all portals.
            </p>
          </div>
        </div>

        {/* Department Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {state.departments.map((d) => (
            <button
              key={d.code}
              type="button"
              onClick={() => handleSelectDept(d.code)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedDept === d.code
                  ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {d.code} ({d.attendanceThreshold}%)
            </button>
          ))}
        </div>

        <form onSubmit={handleSavePolicy} className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold">
                Minimum Attendance Threshold (%)
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">
                Internal Weightage (%) · External: {100 - internalW}%
              </label>
              <input
                type="number"
                min={10}
                max={70}
                value={internalW}
                onChange={(e) => setInternalW(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Internal Assessment Breakdown</label>
              <input
                type="text"
                value={breakdown}
                onChange={(e) => setBreakdown(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Editable Grading Rules */}
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Editable Grading Bands — {activePolicy.name}
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-4 font-semibold">Grade</th>
                    <th className="py-2 pr-4 font-semibold">Min Score (%)</th>
                    <th className="py-2 pr-4 font-semibold">Grade Points</th>
                    <th className="py-2 font-semibold">Descriptor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {gradingRules.map((band, idx) => (
                    <tr key={band.grade}>
                      <td className="py-2 pr-4 font-mono font-bold text-[#0B1F3A] dark:text-amber-400">
                        {band.grade}
                      </td>
                      <td className="py-2 pr-4">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={band.minPercentage}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setGradingRules((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, minPercentage: val } : item))
                            );
                          }}
                          className="w-24 rounded-md border border-slate-200 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </td>
                      <td className="py-2 pr-4">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={band.points}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setGradingRules((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, points: val } : item))
                            );
                          }}
                          className="w-24 rounded-md border border-slate-200 px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{band.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save {selectedDept} Policy</span>
            </button>
          </div>
        </form>
      </div>

      {/* Registration Window Settings */}
      <form
        onSubmit={handleSaveWindow}
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Elective Registration Window Limits
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold">Minimum Credits</label>
            <input
              type="number"
              min={10}
              max={24}
              value={minCredits}
              onChange={(e) => setMinCredits(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Maximum Credits</label>
            <input
              type="number"
              min={18}
              max={32}
              value={maxCredits}
              onChange={(e) => setMaxCredits(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Window Close Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
            >
              Update Window
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
