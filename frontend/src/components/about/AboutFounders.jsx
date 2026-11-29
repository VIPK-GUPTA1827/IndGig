import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';

const FOUNDERS = [
  {
    name: 'Vipin Gupta',
    role: 'Founder & Full-Stack Engineer',
    photo: '/images/vipin_founder.jpg',
    alt: 'Vipin Gupta — Founder & Developer at IndGig',
    bio: 'Leads backend architecture, transactional escrow state, security hardening, and full-stack product delivery on IndGig.',
    portfolioUrl: 'https://vipingupta-portfolio.netlify.app/',
    portfolioLabel: 'Portfolio'
  },
  {
    name: 'Abhinandan Girjesh Pandey',
    role: 'Co-Founder & Product Operations',
    photo: '/images/abhinandan_cofounder.jpg',
    alt: 'Abhinandan Girjesh Pandey — Co-Founder at IndGig',
    bio: 'Focuses on developer workflows, client onboarding clarity, milestone quality standards, and community feedback.',
    portfolioUrl: 'https://abhinandan.sites.tab.bot/',
    portfolioLabel: 'Profile'
  }
];

export default function AboutFounders() {
  return (
    <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-8">
      <div className="max-w-2xl space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#243040]">
          People behind IndGig
        </h2>
        <p className="text-base text-[#5A6675] leading-relaxed">
          We&apos;re two friends who started IndGig to make freelance projects easier to manage. We want clients and developers to agree on what needs to be done before work starts, then check in as each part is finished.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {FOUNDERS.map((founder) => (
          <article
            key={founder.name}
            className="bg-white rounded-2xl border border-[#DDE5ED] p-6 flex flex-col sm:flex-row gap-5 items-start"
          >
            <img
              src={founder.photo}
              alt={founder.alt}
              className="w-20 h-20 rounded-xl object-cover border border-[#DDE5ED] shrink-0"
            />
            <div className="space-y-2">
              <div>
                <h3 className="text-lg font-bold text-[#243040]">{founder.name}</h3>
                <p className="text-sm font-semibold text-[#2F6FAB]">{founder.role}</p>
              </div>
              <p className="text-base text-[#5A6675] leading-relaxed">{founder.bio}</p>
              <a
                href={founder.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#243040] hover:text-[#2F6FAB] transition-colors pt-1"
              >
                {founder.portfolioLabel} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-[#DDE5ED] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-[#243040]">Ready to try the workflow?</h3>
          <p className="text-base text-[#5A6675]">
            Post a project brief, browse open gigs, or reach out directly if you spot something we can improve.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/start/project"
            className="rounded-xl bg-[#F2A541] hover:bg-[#D9943A] px-5 py-2.5 text-sm font-bold text-[#243040] transition-colors"
          >
            Post a Project
          </Link>
          <Link
            to="/marketplace"
            className="rounded-xl border border-[#DDE5ED] hover:bg-[#EAF1F7] px-5 py-2.5 text-sm font-bold text-[#243040] transition-colors"
          >
            Explore Projects
          </Link>
          <Link
            to="/contact"
            className="rounded-xl border border-[#DDE5ED] hover:bg-[#EAF1F7] px-5 py-2.5 text-sm font-bold text-[#2F6FAB] transition-colors"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </section>
  );
}
