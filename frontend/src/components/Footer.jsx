import React from 'react';
import { Zap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/60 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <span className="text-sm font-semibold text-slate-300">
            SaaSify Billing Platform &copy; {new Date().getFullYear()}
          </span>
        </div>

        <p className="text-xs text-slate-500">
          Powered by React, Node.js Express, Prisma, PostgreSQL &amp; Stripe Test Mode.
        </p>

        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span className="hover:text-slate-200 cursor-pointer">Privacy Policy</span>
          <span className="hover:text-slate-200 cursor-pointer">Terms of Service</span>
          <span className="hover:text-slate-200 cursor-pointer">API Docs</span>
        </div>
      </div>
    </footer>
  );
}
