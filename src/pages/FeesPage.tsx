import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Landmark,
  Printer,
  Receipt,
  Smartphone,
  X,
} from 'lucide-react';
import { useUniversity } from '../context/UniversityContext';
import { useUI } from '../context/UIContext';
import { FeeInvoice, FeePayment } from '../types/university';
import { exportToCSV, formatDateTime, formatINR, formatShortDate } from '../utils/helpers';

export const FeesPage: React.FC = () => {
  const { state, currentUser, payFeeInvoice } = useUniversity();
  const { showToast } = useUI();

  const isAdmin = currentUser?.role === 'admin';
  const targetStudentId =
    currentUser?.role === 'parent'
      ? currentUser.linkedStudentId || 'NU24CSE001'
      : currentUser?.id || '';

  const [payingInvoice, setPayingInvoice] = useState<FeeInvoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<FeePayment['method']>('UPI');
  const [upiId, setUpiId] = useState('aarav.sharma@okaxis');
  const [activeReceipt, setActiveReceipt] = useState<FeePayment | null>(null);

  const studentInvoice = useMemo(
    () => state.feeInvoices.find((f) => f.studentId === targetStudentId),
    [state.feeInvoices, targetStudentId]
  );
  const studentPayments = useMemo(
    () => state.feePayments.filter((p) => p.studentId === targetStudentId),
    [state.feePayments, targetStudentId]
  );

  // Admin Defaulters & Collection Stats
  const totalBilled = state.feeInvoices.reduce((s, f) => s + f.totalAmount, 0);
  const totalCollected = state.feeInvoices.reduce((s, f) => s + f.paidAmount, 0);
  const defaulters = state.feeInvoices.filter((f) => f.paidAmount < f.totalAmount);

  const openPaymentModal = (inv: FeeInvoice) => {
    setPayingInvoice(inv);
    setPayAmount(Math.max(0, inv.totalAmount - inv.paidAmount));
    setPayMethod('UPI');
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    const due = Math.max(0, payingInvoice.totalAmount - payingInvoice.paidAmount);
    if (payAmount <= 0 || payAmount > due) {
      showToast('Invalid payment amount', 'error', `Enter an amount between ₹1 and ${formatINR(due)}.`);
      return;
    }
    const receipt = payFeeInvoice({
      invoiceId: payingInvoice.id,
      amount: payAmount,
      method: payMethod,
    });
    setPayingInvoice(null);
    if (receipt) {
      setActiveReceipt(receipt);
    }
    showToast('Payment Successful', 'success', `Confirmed ${formatINR(payAmount)} via ${payMethod}.`);
  };

  const handleExportCollectionCSV = () => {
    exportToCSV(
      'Nagarjuna_University_Fee_Collection_Report.csv',
      ['Invoice ID', 'Roll No', 'Student', 'Department', 'Total (INR)', 'Paid (INR)', 'Balance (INR)', 'Status', 'Due Date'],
      state.feeInvoices.map((inv) => {
        const st = state.users.find((u) => u.id === inv.studentId);
        return [
          inv.id,
          st?.rollNumber || inv.studentId,
          st?.name || '-',
          st?.department || '-',
          inv.totalAmount,
          inv.paidAmount,
          Math.max(0, inv.totalAmount - inv.paidAmount),
          inv.status,
          inv.dueDate,
        ];
      })
    );
    showToast('Fee Collection Report Exported', 'success');
  };

  return (
    <div className="space-y-6">
      {isAdmin ? (
        <>
          {/* Admin Summary */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                University Fee Collection & Defaulters Report
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Academic Year 2026–27 · Real-time ledger across all departments
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCollectionCSV}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Collection CSV</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Total Billed</p>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{formatINR(totalBilled)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Total Collected</p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                {formatINR(totalCollected)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Outstanding Dues ({defaulters.length} students)</p>
              <p className="mt-2 font-mono text-2xl font-bold text-red-600 tabular-nums dark:text-red-400">
                {formatINR(Math.max(0, totalBilled - totalCollected))}
              </p>
            </div>
          </div>

          {/* All Invoices & Defaulters */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Student Fee Ledger & Defaulters List
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Student</th>
                    <th className="py-2.5 pr-4 font-semibold">Invoice</th>
                    <th className="py-2.5 pr-4 font-semibold">Total</th>
                    <th className="py-2.5 pr-4 font-semibold">Paid</th>
                    <th className="py-2.5 pr-4 font-semibold">Balance</th>
                    <th className="py-2.5 pr-4 font-semibold">Due Date</th>
                    <th className="py-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.feeInvoices.map((inv) => {
                    const st = state.users.find((u) => u.id === inv.studentId);
                    const bal = Math.max(0, inv.totalAmount - inv.paidAmount);
                    return (
                      <tr key={inv.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900 dark:text-white">{st?.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {st?.rollNumber} · {st?.department}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-mono">{inv.id}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{formatINR(inv.totalAmount)}</td>
                        <td className="py-3 pr-4 font-mono text-emerald-700 tabular-nums dark:text-emerald-400">
                          {formatINR(inv.paidAmount)}
                        </td>
                        <td className="py-3 pr-4 font-mono font-semibold text-red-600 tabular-nums dark:text-red-400">
                          {formatINR(bal)}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{formatShortDate(inv.dueDate)}</td>
                        <td className="py-3 text-right font-semibold">
                          <span
                            className={
                              inv.status === 'Paid'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : inv.status === 'Partial'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-600 dark:text-red-400'
                            }
                          >
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Student / Parent Fee Desk */
        <>
          {studentInvoice ? (
            <div className="no-print grid gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-xs text-slate-500">{studentInvoice.id}</p>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                      Semester {studentInvoice.semester} Fee Structure ({studentInvoice.academicYear})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Due Date: {formatShortDate(studentInvoice.dueDate)}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-bold ${
                      studentInvoice.status === 'Paid'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {studentInvoice.status.toUpperCase()}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Tuition & Academic Fee</span>
                    <span className="font-mono tabular-nums">{formatINR(studentInvoice.tuitionFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Hostel & Mess Charges</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(studentInvoice.hostelAndMessFee)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Examination & Lab Fee</span>
                    <span className="font-mono tabular-nums">{formatINR(studentInvoice.examAndLabFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-300">Library & Sports Council</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(studentInvoice.libraryAndSportsFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold dark:border-slate-800">
                    <span>Total Billed</span>
                    <span className="font-mono tabular-nums">{formatINR(studentInvoice.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Amount Paid</span>
                    <span className="font-mono tabular-nums">{formatINR(studentInvoice.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold dark:border-slate-800">
                    <span>Balance Payable</span>
                    <span className="font-mono text-[#0B1F3A] tabular-nums dark:text-amber-400">
                      {formatINR(Math.max(0, studentInvoice.totalAmount - studentInvoice.paidAmount))}
                    </span>
                  </div>
                </div>

                {studentInvoice.paidAmount < studentInvoice.totalAmount && (
                  <div className="mt-6 flex justify-end">
                    <button
                      type="button"
                      onClick={() => openPaymentModal(studentInvoice)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132E53] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>
                        Pay Now (
                        {formatINR(Math.max(0, studentInvoice.totalAmount - studentInvoice.paidAmount))})
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Payment History */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Payment History & Receipts
                </h3>
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {studentPayments.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500">No payments recorded yet.</p>
                  ) : (
                    studentPayments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 py-3.5">
                        <div>
                          <p className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                            {p.receiptNo} · {formatINR(p.amount)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {p.method} · {formatShortDate(p.paidAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(p)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 dark:border-slate-700 dark:text-amber-400 dark:hover:bg-slate-800"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          <span>Receipt</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No fee invoice found for this account.
            </div>
          )}
        </>
      )}

      {/* Simulated Payment Gateway Modal */}
      {payingInvoice && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  EduPay Fee Gateway
                </h3>
                <p className="text-xs text-slate-500">Nagarjuna University Finance Desk</p>
              </div>
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold">Amount to Pay (₹)</label>
                <input
                  type="number"
                  min={1}
                  max={payingInvoice.totalAmount - payingInvoice.paidAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Payment Method</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'UPI', icon: Smartphone },
                      { id: 'Debit/Credit Card', icon: CreditCard },
                      { id: 'NetBanking', icon: Landmark },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPayMethod(m.id)}
                        className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-[11px] font-semibold ${
                          payMethod === m.id
                            ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="truncate">{m.id === 'Debit/Credit Card' ? 'Card' : m.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {payMethod === 'UPI' && (
                <div>
                  <label className="block text-xs font-semibold">UPI ID / VPA</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Complete Payment {formatINR(payAmount)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Receipt View */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-7 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-bold text-[#0B1F3A]">NAGARJUNA UNIVERSITY · FEE RECEIPT</p>
                <h3 className="mt-1 font-display text-xl font-bold">Official Payment Acknowledgement</h3>
              </div>
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            </div>

            <div className="mt-5 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt Number</span>
                <span className="font-mono font-semibold">{activeReceipt.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Student ID</span>
                <span className="font-mono font-semibold">{activeReceipt.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Reference</span>
                <span className="font-mono">{activeReceipt.invoiceId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode</span>
                <span>{activeReceipt.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway Ref</span>
                <span className="font-mono">{activeReceipt.transactionRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Timestamp</span>
                <span className="font-mono">{formatDateTime(activeReceipt.paidAt)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
                <span>Amount Paid</span>
                <span className="font-mono text-emerald-700">{formatINR(activeReceipt.amount)}</span>
              </div>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
