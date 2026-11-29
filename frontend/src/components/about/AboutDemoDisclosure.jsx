import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export default function AboutDemoDisclosure() {
  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12">
      <div className="rounded-2xl bg-[#EAF1F7] border border-[#DDE5ED] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#243040]">
            <AlertCircle className="w-5 h-5 text-[#2F6FAB]" />
            <span>Demo payments</span>
          </div>
          <p className="text-base text-[#243040] leading-relaxed">
            You can try the marketplace and project workspace today. Payments use test credits during the preview. No real money changes hands.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <Link
            to="/payment-info"
            className="rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#DDE5ED] px-4 py-2.5 text-sm font-bold text-[#243040] transition-colors focus-visible:outline-2 focus-visible:outline-[#2F6FAB]"
          >
            Payment details
          </Link>
          <Link
            to="/how-it-works#milestones"
            className="text-sm font-semibold text-[#2F6FAB] hover:underline focus-visible:outline-2 focus-visible:outline-[#2F6FAB] rounded px-1 py-1"
          >
            How milestones work
          </Link>
        </div>
      </div>
    </section>
  );
}
