import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SubscriptionBadge from '../components/SubscriptionBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  Zap,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  XCircle,
  FileText,
  AlertCircle,
  Clock
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Modal State
  const [modalMode, setModalMode] = useState(null); // 'upgrade' | 'downgrade' | 'cancel' | null
  const [selectedPlanId, setSelectedPlanId] = useState('');

  const fetchDashboardData = async () => {
    try {
      const [subRes, plansRes] = await Promise.all([
        api.get('/subscription'),
        api.get('/plans')
      ]);
      setSubscription(subRes.data.subscription);
      setPlans(plansRes.data.plans || []);
    } catch (err) {
      showError('Failed to load subscription dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleUpgrade = async () => {
    if (!selectedPlanId) return;
    setActionLoading(true);
    try {
      await api.post('/subscription/upgrade', { planId: selectedPlanId });
      showSuccess('Subscription upgraded successfully!');
      setModalMode(null);
      fetchDashboardData();
    } catch (err) {
      showError(err.message || 'Upgrade failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDowngrade = async () => {
    if (!selectedPlanId) return;
    setActionLoading(true);
    try {
      await api.post('/subscription/downgrade', { planId: selectedPlanId });
      showSuccess('Subscription downgraded successfully!');
      setModalMode(null);
      fetchDashboardData();
    } catch (err) {
      showError(err.message || 'Downgrade failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    try {
      await api.post('/subscription/cancel');
      showSuccess('Subscription scheduled for cancellation at period end.');
      setModalMode(null);
      fetchDashboardData();
    } catch (err) {
      showError(err.message || 'Cancellation request failed.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoadingSpinner text="Loading dashboard..." />
      </div>
    );
  }

  const currentPlan = subscription?.plan;
  const currentPrice = currentPlan?.price || 0;
  const availableUpgrades = plans.filter((p) => p.price > currentPrice);
  const availableDowngrades = plans.filter((p) => p.price < currentPrice);

  const formattedPeriodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : 'N/A';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your plan, billing renewal, and project limits
          </p>
        </div>

        <Link
          to="/invoices"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm font-semibold hover:border-slate-700 hover:bg-slate-800 transition-all self-start md:self-auto"
        >
          <FileText className="w-4 h-4 text-indigo-400" />
          View Invoices
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Current Plan Main Card */}
        <div className="lg:col-span-2 glass-card p-8 rounded-3xl border border-slate-800 flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Current Plan</span>
              <h2 className="text-3xl font-bold text-white mt-1">
                {currentPlan ? `${currentPlan.name} Plan` : 'No Active Plan'}
              </h2>
              <div className="flex items-baseline gap-1 mt-2">
                <span className="text-3xl font-black text-indigo-400">${currentPrice}</span>
                <span className="text-xs text-slate-400">/month</span>
              </div>
            </div>
            <SubscriptionBadge status={subscription?.status || 'EXPIRED'} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-slate-900 text-indigo-400 border border-slate-800">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Project Limit</p>
                <p className="text-sm font-semibold text-slate-200">
                  {currentPlan ? (currentPlan.maxProjects === -1 ? 'Unlimited Projects' : `${currentPlan.maxProjects} Projects`) : '0 Projects'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-slate-900 text-indigo-400 border border-slate-800">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Renewal / Expire Date</p>
                <p className="text-sm font-semibold text-slate-200">{formattedPeriodEnd}</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!subscription || subscription.status === 'EXPIRED' ? (
              <Link
                to="/pricing"
                className="px-6 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
              >
                <Zap className="w-4 h-4" />
                Select a Plan
              </Link>
            ) : (
              <>
                <button
                  onClick={() => {
                    setSelectedPlanId(availableUpgrades[0]?.id || '');
                    setModalMode('upgrade');
                  }}
                  disabled={availableUpgrades.length === 0}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Upgrade Plan
                </button>

                <button
                  onClick={() => {
                    setSelectedPlanId(availableDowngrades[0]?.id || '');
                    setModalMode('downgrade');
                  }}
                  disabled={availableDowngrades.length === 0}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5"
                >
                  <ArrowDownRight className="w-4 h-4" />
                  Downgrade
                </button>

                {subscription.status === 'ACTIVE' && (
                  <button
                    onClick={() => setModalMode('cancel')}
                    className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all flex items-center gap-1.5 ml-auto"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel Subscription
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Account Summary Side Card */}
        <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-6">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            Billing Summary
          </h3>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-800">
              <span className="text-slate-400">Account Email:</span>
              <span className="font-medium text-slate-200">{user?.email}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800">
              <span className="text-slate-400">Support Tier:</span>
              <span className="font-medium text-indigo-400">{currentPlan?.supportTier || 'Standard'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800">
              <span className="text-slate-400">Auto Renew:</span>
              <span className="font-medium text-slate-200">
                {subscription?.cancelAtPeriodEnd ? 'Disabled (Ends on expiry)' : 'Enabled'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300">
            <p className="font-semibold mb-1">Stripe Test Mode</p>
            <p className="text-indigo-300/80">
              All payment operations run in Stripe Test Mode. No real credit card charges are incurred.
            </p>
          </div>
        </div>
      </div>

      {/* Upgrade / Downgrade / Cancel Modals */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card p-8 rounded-3xl max-w-md w-full border border-slate-800 space-y-6 relative">
            <h3 className="text-2xl font-bold text-white capitalize">
              {modalMode} Subscription
            </h3>

            {modalMode === 'cancel' ? (
              <p className="text-sm text-slate-400">
                Are you sure you want to cancel your subscription? You will continue to have access to{' '}
                <strong>{currentPlan?.name} Plan</strong> features until <strong>{formattedPeriodEnd}</strong>.
              </p>
            ) : (
              <div className="space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Select Target Plan
                </label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-indigo-500"
                >
                  {(modalMode === 'upgrade' ? availableUpgrades : availableDowngrades).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} Plan — ${p.price}/mo ({p.maxProjects === -1 ? 'Unlimited' : p.maxProjects} Projects)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setModalMode(null)}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={
                  modalMode === 'upgrade'
                    ? handleUpgrade
                    : modalMode === 'downgrade'
                    ? handleDowngrade
                    : handleCancel
                }
                disabled={actionLoading}
                className={`px-5 py-2 rounded-xl text-sm font-bold text-white flex items-center gap-2 ${
                  modalMode === 'cancel'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-indigo-600 hover:bg-indigo-500'
                }`}
              >
                {actionLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  `Confirm ${modalMode}`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
