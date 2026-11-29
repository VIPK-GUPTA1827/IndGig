import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export default function AboutDemoDisclosure() {
  return (
    <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="rounded-2xl bg-[#EAF1F7] border border-[#DDE5ED] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#243040]">
            <AlertCircle className="w-5 h-5 text-[#2F6FAB]" />
            <span>Preview Demo Mode · Transparent Status</span>
          </div>
          <p className="text-base text-[#243040] leading-relaxed">
            IndGig is currently running in <strong>Preview Demo Mode</strong>. Wallet balances and milestone escrow holds use simulated test credits so teams and developers can test project scoping, milestone approvals, dispute freezes, and private room collaboration end to end.
          </p>
          <p className="text-sm text-[#5A6675] leading-relaxed">
            No real bank debits, UPI transfers, card settlements, or GST invoices happen in this preview build.
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-wrap lg:flex-col gap-3 lg:items-end">
          <Link
            to="/payment-info"
            className="rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#DDE5ED] px-4 py-2.5 text-sm font-bold text-[#243040] transition-colors"
          >
            Read Payment &amp; Demo Details
          </Link>
          <Link
            to="/how-it-works#milestones"
            className="text-sm font-semibold text-[#2F6FAB] hover:underline px-1"
          >
            Explore Milestone Workflow
          </Link>
        </div>
      </div>
    </section>
  );
}
