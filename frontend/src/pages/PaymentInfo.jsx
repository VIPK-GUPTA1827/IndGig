import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';
import Seo from '../components/Seo';
import SiteFooter from '../components/layout/SiteFooter';

export default function PaymentInfo() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#243040] flex flex-col">
      <Seo
        title="Payment & Demo Mode Information — IndGig"
        description="Learn how IndGig demo wallet balances, milestone escrow holds, disputes, and preview limitations work."
        path="/payment-info"
      />

      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#DDE5ED]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-[#5A6675] hover:text-[#2F6FAB]">
            <ArrowLeft className="w-4 h-4" /> Back to IndGig
          </Link>
          <Link to="/contact" className="text-xs font-bold text-[#2F6FAB] hover:underline">
            Need help? Contact Support
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#243040]">Payment &amp; Demo Mode Information</h1>
          <p className="text-sm text-[#5A6675]">
            Clear disclosure of how wallet balances, escrow holds, and milestones currently operate on IndGig.
          </p>
        </div>

        <div className="rounded-2xl bg-[#EAF1F7] border border-[#DDE5ED] p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#2F6FAB] shrink-0 mt-0.5" />
          <div className="text-sm text-[#243040] space-y-1">
            <p className="font-bold">IndGig runs in Preview Demo Mode</p>
            <p className="text-xs text-[#5A6675] leading-relaxed">
              Wallet balances shown on IndGig are simulated test credits used to verify escrow holds, milestone approvals, and transaction logs. No real bank charges, UPI transfers, card payouts, or cash withdrawals occur.
            </p>
          </div>
        </div>

        <section className="bg-white border border-[#DDE5ED] rounded-3xl p-6 sm:p-8 space-y-5 text-sm text-[#5A6675]">
          <div className="flex items-center gap-2 text-[#243040] font-bold text-base">
            <ShieldCheck className="w-5 h-5 text-[#2F6FAB]" />
            <h2>Supported Lifecycle vs Current Limitations</h2>
          </div>
          <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
            <p><strong>1. Proposal Acceptance &amp; Escrow Hold:</strong> When a client accepts a proposal, the agreed project amount moves atomically from the client&apos;s demo wallet into project escrow.</p>
            <p><strong>2. Milestone Approvals:</strong> Clients approve submitted milestones individually, crediting the freelancer&apos;s demo wallet only when escrow is active and undisputed.</p>
            <p><strong>3. Disputes &amp; Support:</strong> Active disputes freeze further milestone payouts. If you encounter an issue or need review help, open a support ticket from our Contact page.</p>
            <p><strong>4. Real Money Notice:</strong> Real-money deposits, GST invoicing, and bank payouts are not active in this preview release.</p>
          </div>

          <div className="pt-3 flex flex-wrap gap-3">
            <Link to="/how-it-works#milestones" className="px-4 py-2 rounded-xl bg-[#2F6FAB] text-white text-xs font-bold">
              View Milestone Workflow
            </Link>
            <Link to="/contact" className="px-4 py-2 rounded-xl border border-[#DDE5ED] text-[#243040] text-xs font-bold">
              Contact Support
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
