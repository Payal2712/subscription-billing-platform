import React from 'react';
import { Link } from 'react-router-dom';
import { XCircle, RefreshCw, CreditCard } from 'lucide-react';

export default function CheckoutFailed() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <div className="glass-card p-10 rounded-3xl border border-slate-800 shadow-2xl space-y-6">
        <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/30">
          <XCircle className="w-10 h-10" />
        </div>

        <h1 className="text-3xl font-extrabold text-white">Payment Unsuccessful</h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          We were unable to complete your transaction. No charges were made to your account. You can retry payment with a different payment method.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            to="/pricing"
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Checkout
          </Link>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center gap-2 transition-all"
          >
            <CreditCard className="w-4 h-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
