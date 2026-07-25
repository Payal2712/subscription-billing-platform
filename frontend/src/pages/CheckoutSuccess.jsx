import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { CheckCircle2, ArrowRight, FileText, LayoutDashboard } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

export default function CheckoutSuccess() {
  const [searchParams] = useSearchParams();
  const [processing, setProcessing] = useState(true);
  const [confirmedData, setConfirmedData] = useState(null);

  const { showSuccess, showError } = useToast();

  const subId = searchParams.get('sub_id');
  const isMock = searchParams.get('mock') === 'true';

  useEffect(() => {
    const processPaymentConfirmation = async () => {
      if (subId && isMock) {
        try {
          const res = await api.post('/checkout/confirm-test', { subscriptionId: subId });
          setConfirmedData(res.data);
          showSuccess('Payment confirmed! Your subscription is now Active.');
        } catch (err) {
          showError(err.message || 'Failed to confirm test payment.');
        }
      }
      setProcessing(false);
    };

    processPaymentConfirmation();
  }, [subId, isMock]);

  if (processing) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoadingSpinner text="Finalizing payment & activating subscription..." />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <div className="glass-card p-10 rounded-3xl border border-slate-800 shadow-2xl space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <h1 className="text-3xl font-extrabold text-white">Payment Successful!</h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          Thank you for subscribing! Your payment has been processed and an invoice has been generated and sent to your email.
        </p>

        {confirmedData?.invoice && (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-left text-xs space-y-2">
            <div className="flex justify-between text-slate-400">
              <span>Invoice Number:</span>
              <span className="font-mono text-slate-200">{confirmedData.invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Plan:</span>
              <span className="font-semibold text-indigo-400">{confirmedData.invoice.planName}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Amount Paid:</span>
              <span className="font-semibold text-white">${confirmedData.invoice.amount.toFixed(2)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            to="/dashboard"
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
          >
            <LayoutDashboard className="w-4 h-4" />
            Go to Dashboard
          </Link>
          <Link
            to="/invoices"
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center gap-2 transition-all"
          >
            <FileText className="w-4 h-4" />
            View Invoices
          </Link>
        </div>
      </div>
    </div>
  );
}
