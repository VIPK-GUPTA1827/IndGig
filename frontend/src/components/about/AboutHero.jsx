import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function AboutHero() {
  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-5 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF1F7] border border-[#DDE5ED] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#2F6FAB]">
            About IndGig
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#243040] leading-tight tracking-tight">
            A place for teams and developers to work together
          </h1>

          <p className="text-base sm:text-lg text-[#5A6675] leading-relaxed">
            IndGig connects teams with independent developers in India. Explore their past work, agree on what to build, and review each part together.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              to="/start/project"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2F6FAB] hover:bg-[#255A8D] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#2F6FAB]"
            >
              Post a Project <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-[#EAF1F7] border border-[#DDE5ED] px-5 py-3 text-sm font-bold text-[#243040] transition-colors focus-visible:outline-2 focus-visible:outline-[#2F6FAB]"
            >
              Browse Projects
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <figure className="bg-white rounded-2xl border border-[#DDE5ED] p-2.5 shadow-sm">
            <img
              src="/images/indgig-milestone-team.png"
              alt="A client and developer plan their next milestone at a board with the IndGig logo."
              width={1024}
              height={576}
              className="w-full h-auto rounded-xl block"
            />
            <figcaption className="px-2 pt-2.5 pb-1 text-sm font-medium text-[#5A6675] flex flex-wrap items-center justify-between gap-2">
              <span>Planning the next milestone together.</span>
              <Link to="/how-it-works" className="text-[#2F6FAB] font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-[#2F6FAB] rounded">
                See workflow
              </Link>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
