import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { DepartmentCode, UserAccount, UserRole } from '../types/university';
import { exportToCSV, formatShortDate } from '../utils/helpers';

export const DirectoryPage: React.FC = () => {
  const { state, registerUser, updateUser, deleteUser } = useUniversity();
  const { showToast, confirmAction } = useUI();

  const [tab, setTab] = useState<'students' | 'faculty' | 'all'>('students');
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);
  const [showRegister, setShowRegister] = useState(false);

  // Registration Form State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('Student@123');
  const [regRole, setRegRole] = useState<UserRole>('student');
  const [regDept, setRegDept] = useState<DepartmentCode>('CSE');
  const [regPhone, setRegPhone] = useState('+91 98480 55001');
  const [regSemester, setRegSemester] = useState(1);
  const [regBatch, setRegBatch] = useState('2026–2030');
  const [regGuardian, setRegGuardian] = useState('');
  const [regDesignation, setRegDesignation] = useState('Assistant Professor');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users.filter((u) => {
      if (tab === 'students' && u.role !== 'student') return false;
      if (tab === 'faculty' && u.role !== 'faculty') return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q)
      );
    });
  }, [state.users, tab, search]);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.includes('@')) {
      showToast('Invalid details', 'error', 'Enter a valid full name and email address.');
      return;
    }
    const created = registerUser({
      name: regName.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword || 'Campus@123',
      role: regRole,
      department: regRole === 'parent' ? undefined : regDept,
      phone: regPhone.trim(),
      semester: regRole === 'student' ? regSemester : undefined,
      batch: regRole === 'student' ? regBatch : undefined,
      admissionDate: regRole === 'student' ? '2026-12-11' : undefined,
      guardianName: regRole === 'student' ? regGuardian.trim() || 'Parent Guardian' : undefined,
      designation: regRole === 'faculty' ? regDesignation : undefined,
      maxWeeklyHours: regRole === 'faculty' ? 16 : undefined,
      active: true,
    });
    setShowRegister(false);
    setRegName('');
    setRegEmail('');
    setRegGuardian('');
    showToast('Account Registered', 'success', `${created.name} (${created.id}) added to directory.`);
  };

  const handleExportDirectory = () => {
    exportToCSV(
      'Nagarjuna_University_Directory.csv',
      ['ID', 'Name', 'Role', 'Department', 'Email', 'Phone', 'Status'],
      filteredUsers.map((u) => [
        u.id,
        u.name,
        u.role,
        u.department || '-',
        u.email,
        u.phone,
        u.active ? 'Active' : 'Inactive',
      ])
    );
    showToast('Directory Exported', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Student, Faculty & Role Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Register students, inspect academic history, manage faculty workload, and assign portal roles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportDirectory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRegister(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Register User / Student</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'students', label: 'Students' },
              { id: 'faculty', label: 'Faculty & Workload' },
              { id: 'all', label: 'All Users & Roles' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, email, dept..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      {/* Directory Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        {filteredUsers.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No accounts match your search query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">ID</th>
                  <th className="py-2.5 pr-4 font-semibold">Name & Contact</th>
                  <th className="py-2.5 pr-4 font-semibold">Department</th>
                  <th className="py-2.5 pr-4 font-semibold">Role</th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {tab === 'faculty' ? 'Allocated Courses · Hrs' : 'Academic / Status'}
                  </th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => {
                  const facCourses = state.courses.filter((c) => c.facultyId === u.id);
                  const facHours = facCourses.reduce((s, c) => s + c.weeklyHours, 0);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {u.id}
                      </td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="text-left font-semibold text-[#0B1F3A] hover:underline dark:text-amber-400"
                        >
                          {u.name}
                        </button>
                        <p className="font-mono text-[11px] text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3 pr-4">{u.department || '—'}</td>
                      <td className="py-3 pr-4">
                        <select
                          value={u.role}
                          onChange={(e) => {
                            updateUser(u.id, { role: e.target.value as UserRole });
                            showToast('Role Updated', 'success', `${u.name} set to ${e.target.value}.`);
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs capitalize dark:border-slate-700 dark:bg-slate-800"
                        >
                          <option value="student">student</option>
                          <option value="faculty">faculty</option>
                          <option value="parent">parent</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums">
                        {u.role === 'faculty'
                          ? `${facCourses.length} subjects · ${facHours}/${u.maxWeeklyHours || 16} hrs`
                          : u.role === 'student'
                          ? `Sem ${u.semester} · CGPA ${(u.cgpa ?? 0).toFixed(2)}`
                          : u.active
                          ? 'Active'
                          : 'Inactive'}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            Profile
                          </button>
                          {u.id !== 'NU-ADM-001' && (
                            <button
                              type="button"
                              onClick={() =>
                                confirmAction({
                                  title: 'Delete User Account?',
                                  message: `Permanently remove ${u.name} (${u.id}) from Nagarjuna University directory?`,
                                  destructive: true,
                                  confirmLabel: 'Delete Account',
                                  onConfirm: () => {
                                    deleteUser(u.id);
                                    showToast('Account Deleted', 'info', `${u.name} removed.`);
                                  },
                                })
                              }
                              className="rounded-md p-1 text-slate-400 hover:text-red-600"
                              aria-label="Delete user"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Profile & Academic History Drawer/Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {selectedUser.id} · {selectedUser.role.toUpperCase()}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {selectedUser.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-mono">{selectedUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone</span>
                <span className="font-mono">{selectedUser.phone}</span>
              </div>
              {selectedUser.department && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Department</span>
                  <span>{selectedUser.department}</span>
                </div>
              )}
              {selectedUser.admissionDate && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Admission Date · Batch</span>
                  <span className="font-mono">
                    {formatShortDate(selectedUser.admissionDate)} · {selectedUser.batch}
                  </span>
                </div>
              )}
              {selectedUser.guardianName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Guardian</span>
                  <span>{selectedUser.guardianName}</span>
                </div>
              )}
              {selectedUser.designation && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Designation</span>
                  <span>{selectedUser.designation}</span>
                </div>
              )}
            </div>

            {selectedUser.academicHistory && selectedUser.academicHistory.length > 0 && (
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Academic Semester History
                </p>
                <div className="mt-2 space-y-1.5 text-xs">
                  {selectedUser.academicHistory.map((h) => (
                    <div
                      key={h.semester}
                      className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5 dark:bg-slate-800"
                    >
                      <span>Semester {h.semester}</span>
                      <span className="font-mono tabular-nums">
                        SGPA {h.sgpa.toFixed(2)} · {h.credits} Cr · {h.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Register User Modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Register New University Member
              </h3>
              <button type="button" onClick={() => setShowRegister(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleRegister} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold">Full Name</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Divya Krishnan"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold">Role</label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="parent">Parent</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold">Email</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="divya@nagarjuna.edu.in"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold">Initial Password</label>
                  <input
                    type="text"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold">Department</label>
                  <select
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value as DepartmentCode)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    {state.departments.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold">Phone</label>
                  <input
                    type="text"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              {regRole === 'student' && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold">Semester</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={regSemester}
                      onChange={(e) => setRegSemester(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold">Batch</label>
                    <input
                      type="text"
                      value={regBatch}
                      onChange={(e) => setRegBatch(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold">Guardian Name</label>
                    <input
                      type="text"
                      value={regGuardian}
                      onChange={(e) => setRegGuardian(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
              )}
              {regRole === 'faculty' && (
                <div>
                  <label className="block font-semibold">Designation</label>
                  <input
                    type="text"
                    value={regDesignation}
                    onChange={(e) => setRegDesignation(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRegister(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
