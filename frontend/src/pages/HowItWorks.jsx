import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck, Layers, MessageSquare } from 'lucide-react';
import Seo from '../components/Seo';
import SiteFooter from '../components/layout/SiteFooter';

export default function HowItWorks() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#243040] flex flex-col">
      <Seo
        title="How IndGig Works & Milestone Workflow"
        description="Understand how discovery, proposals, demo escrow funding, and milestone approvals work on IndGig."
        path="/how-it-works"
      />

      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#DDE5ED]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-[#5A6675] hover:text-[#2F6FAB]">
            <ArrowLeft className="w-4 h-4" /> Back to IndGig
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/freelancers" className="text-xs font-semibold text-[#5A6675] hover:text-[#2F6FAB]">Find Developers</Link>
            <Link to="/start/project" className="rounded-full bg-[#F2A541] hover:bg-[#D9943A] px-4 py-1.5 text-xs font-bold text-[#243040]">
              Post a Project
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <section className="space-y-3">
          <span className="text-xs font-bold text-[#2F6FAB] bg-[#EAF1F7] px-3 py-1 rounded-full uppercase tracking-wider">
            Platform Guide
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#243040]">How IndGig Works</h1>
          <p className="text-sm sm:text-base text-[#5A6675] leading-relaxed">
            IndGig connects clients and technical freelancers through transparent project scopes, direct invitations, and structured milestone delivery.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#DDE5ED] rounded-2xl p-5 space-y-2">
            <Layers className="w-5 h-5 text-[#2F6FAB]" />
            <h2 className="text-sm font-bold">1. Post or Discover</h2>
            <p className="text-xs text-[#5A6675] leading-relaxed">
              Clients post scoped projects or shortlist and invite developers from the directory. Freelancers browse or save search alerts.
            </p>
          </div>
          <div className="bg-white border border-[#DDE5ED] rounded-2xl p-5 space-y-2">
            <MessageSquare className="w-5 h-5 text-[#2F6FAB]" />
            <h2 className="text-sm font-bold">2. Propose &amp; Agree</h2>
            <p className="text-xs text-[#5A6675] leading-relaxed">
              Freelancers submit bids and proposed deliverables. Accepting a proposal locks the agreed budget into demo escrow.
            </p>
          </div>
          <div className="bg-white border border-[#DDE5ED] rounded-2xl p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#2F6FAB]" />
            <h2 className="text-sm font-bold">3. Deliver &amp; Release</h2>
            <p className="text-xs text-[#5A6675] leading-relaxed">
              Work progresses milestone by milestone with clear deliverable submissions, revision notes, and atomic demo-balance releases.
            </p>
          </div>
        </section>

        <section id="milestones" className="scroll-mt-24 bg-white border border-[#DDE5ED] rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-[#243040]">Milestone Workflow Details</h2>
          <ul className="space-y-3 text-sm text-[#5A6675]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#2F6FAB] shrink-0 mt-0.5" />
              <span><strong>Whole-Rupee Milestones:</strong> Every milestone uses an explicit positive whole-rupee amount matched against available escrow.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#2F6FAB] shrink-0 mt-0.5" />
              <span><strong>Submission &amp; Revision:</strong> Freelancers submit live links/notes; clients approve or request a revision with feedback.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#2F6FAB] shrink-0 mt-0.5" />
              <span><strong>Dispute Freeze Protection:</strong> Opening a dispute pauses milestone payout release until resolved.</span>
            </li>
          </ul>
          <div className="pt-4 flex flex-wrap gap-3">
            <Link to="/payment-info" className="px-4 py-2 rounded-xl bg-[#EAF1F7] text-[#2F6FAB] text-xs font-bold">
              Read Payment / Demo Mode Info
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
