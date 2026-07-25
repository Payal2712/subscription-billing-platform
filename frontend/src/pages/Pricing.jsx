import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PlanCard from '../components/PlanCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { Shield, CreditCard } from 'lucide-react';

export default function Pricing() {
  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingPlanId, setLoadingPlanId] = useState(null);

  const { isAuthenticated } = useAuth();
  const { showError, showInfo } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const plansRes = await api.get('/plans');
        setPlans(plansRes.data.plans || []);

        if (isAuthenticated) {
          try {
            const subRes = await api.get('/subscription');
            setCurrentSub(subRes.data.subscription);
          } catch (e) {
            // Ignored if user has no subscription yet
          }
        }
      } catch (err) {
        showError('Failed to load subscription plans.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAuthenticated]);

  const handleSelectPlan = async (plan) => {
    if (!isAuthenticated) {
      showInfo('Please sign in or register to select a plan.');
      navigate('/login');
      return;
    }

    setLoadingPlanId(plan.id);
    try {
      const res = await api.post('/checkout', { planId: plan.id });
      const { url } = res.data;
      if (url) {
        window.location.href = url;
      } else {
        showError('Could not generate checkout session URL.');
      }
    } catch (err) {
      showError(err.message || 'Checkout session initiation failed.');
    } finally {
      setLoadingPlanId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoadingSpinner text="Fetching plans..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Title Header */}
      <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold uppercase tracking-wider">
          <CreditCard className="w-3.5 h-3.5" />
          Transparent Pricing
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
          Flexible Plans for Teams of All Sizes
        </h1>
        <p className="text-lg text-slate-400">
          Scale effortlessly from individual side-projects to enterprise-grade infrastructure.
        </p>
      </div>

      {/* Grid of Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-16">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isCurrentPlan={currentSub?.planId === plan.id && currentSub?.status === 'ACTIVE'}
            onSelectPlan={handleSelectPlan}
            loadingPlanId={loadingPlanId}
          />
        ))}
      </div>

      {/* Feature Guarantee Bar */}
      <div className="max-w-4xl mx-auto glass-card p-6 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-around gap-6 text-center sm:text-left">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-indigo-400 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-white">Stripe Test Mode Secure</h4>
            <p className="text-xs text-slate-400">No actual card charges executed during test mode</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-indigo-400 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-white">Cancel Anytime</h4>
            <p className="text-xs text-slate-400">Manage upgrades, downgrades, or cancellation instantly</p>
          </div>
        </div>
      </div>
    </div>
  );
}
