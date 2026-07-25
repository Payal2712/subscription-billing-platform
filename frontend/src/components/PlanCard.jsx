import React from 'react';
import { Check, Sparkles, ArrowRight } from 'lucide-react';

export default function PlanCard({ plan, isCurrentPlan, onSelectPlan, loadingPlanId }) {
  const isPopular = plan.isPopular || plan.name === 'Pro';
  const isLoading = loadingPlanId === plan.id;

  return (
    <div
      className={`relative flex flex-col p-8 rounded-3xl transition-all duration-300 ${
        isPopular
          ? 'bg-gradient-to-b from-indigo-950/80 via-slate-900/90 to-slate-950 border-2 border-indigo-500/60 shadow-2xl shadow-indigo-600/20 scale-105 z-10'
          : 'bg-slate-900/60 border border-slate-800 hover:border-slate-700'
      }`}
    >
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30">
          <Sparkles className="w-3.5 h-3.5" />
          MOST POPULAR
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
        <p className="text-sm text-slate-400">
          {plan.name === 'Basic' && 'Ideal for personal projects and early experiments.'}
          {plan.name === 'Pro' && 'Designed for growing businesses & active developers.'}
          {plan.name === 'Enterprise' && 'Tailored infrastructure with dedicated support.'}
        </p>
      </div>

      <div className="flex items-baseline gap-1 mb-6">
        <span className="text-4xl font-extrabold text-white">${plan.price}</span>
        <span className="text-sm font-semibold text-slate-400">/month</span>
      </div>

      {/* Feature Bullet Points */}
      <ul className="space-y-3 mb-8 flex-1">
        <li className="flex items-center gap-3 text-sm text-slate-200">
          <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span>
            <strong>{plan.maxProjects === -1 ? 'Unlimited' : plan.maxProjects}</strong> {plan.maxProjects === 1 ? 'Project' : 'Projects'}
          </span>
        </li>
        <li className="flex items-center gap-3 text-sm text-slate-200">
          <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span>{plan.supportTier}</span>
        </li>

        {plan.features?.map((feature, idx) => (
          <li key={idx} className="flex items-center gap-3 text-sm text-slate-300">
            <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </div>
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {/* Plan Action CTA Button */}
      {isCurrentPlan ? (
        <button
          disabled
          className="w-full py-3 px-6 rounded-xl text-sm font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-default flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          Current Plan
        </button>
      ) : (
        <button
          onClick={() => onSelectPlan(plan)}
          disabled={isLoading}
          className={`w-full py-3 px-6 rounded-xl text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 ${
            isPopular
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 hover:scale-[1.02]'
              : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 hover:border-slate-600'
          }`}
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              Select Plan
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      )}
    </div>
  );
}
