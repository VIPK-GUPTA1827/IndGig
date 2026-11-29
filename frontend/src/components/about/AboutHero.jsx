import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function AboutHero() {
  return (
    <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF1F7] border border-[#DDE5ED] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#2F6FAB]">
            About IndGig · Preview Release
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#243040] leading-tight tracking-tight">
            Built for teams and developers who want clear project scope from day one.
          </h1>

          <p className="text-base sm:text-lg text-[#5A6675] leading-relaxed">
            IndGig is an Indian milestone-based engineering marketplace. Instead of vague proposals and noisy bidding, startups and independent developers agree on clear deliverables, review work by stage, and collaborate in a focused project room.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              to="/start/project"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2F6FAB] hover:bg-[#255A8D] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors"
            >
              Post a Project <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-[#EAF1F7] border border-[#DDE5ED] px-5 py-3 text-sm font-bold text-[#243040] transition-colors"
            >
              Browse Projects
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center px-3 py-2 text-sm font-semibold text-[#2F6FAB] hover:underline"
            >
              Contact Support
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <figure className="bg-white rounded-2xl border border-[#DDE5ED] p-2.5 shadow-sm">
            <img
              src="/images/indgig_hero_exact_workspace.jpg"
              alt="IndGig project workspace preview showing milestone tracking and collaboration"
              className="w-full h-auto rounded-xl object-cover"
            />
            <figcaption className="px-2 pt-2.5 pb-1 text-xs font-medium text-[#5A6675] flex items-center justify-between">
              <span>Structured milestone room &amp; deliverable review</span>
              <Link to="/how-it-works" className="text-[#2F6FAB] font-semibold hover:underline">
                See workflow
              </Link>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
