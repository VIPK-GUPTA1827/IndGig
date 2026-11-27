import React from 'react';
import { Link } from 'react-router-dom';

const FOOTER_GROUPS = [
  {
    title: 'For Freelancers',
    links: [
      { label: 'Browse Projects', to: '/marketplace' },
      { label: 'Create Profile', to: '/start/profile' },
      { label: 'Saved Searches', to: '/saved-searches' },
      { label: 'How It Works', to: '/#how-it-works' }
    ]
  },
  {
    title: 'For Clients',
    links: [
      { label: 'Post a Project', to: '/start/project' },
      { label: 'Find Freelancers', to: '/freelancers' },
      { label: 'Milestone Workflow', to: '/how-it-works#milestones' }
    ]
  },
  {
    title: 'Help & Policies',
    links: [
      { label: 'FAQ', to: '/#faq' },
      { label: 'Contact Support', to: '/contact' },
      { label: 'Payment Information', to: '/payment-info' },
      { label: 'About IndGig', to: '/about' },
      { label: 'Terms of Service', to: '/terms' },
      { label: 'Privacy Policy', to: '/privacy' }
    ]
  }
];

const SOLUTION_LINKS = [
  { label: 'Web Development', to: '/marketplace?category=Web%20Development' },
  { label: 'AI & Data Science', to: '/marketplace?category=Data%20Science%20%26%20AI' },
  { label: 'UI/UX Design', to: '/marketplace?category=UI%2FUX%20Design' },
  { label: 'Cloud & DevOps', to: '/marketplace?category=DevOps%20%26%20Cloud' }
];

export default function SiteFooter() {
  return (
    <footer className="bg-[#EAF1F7] text-[#5A6675] py-12 border-t border-[#DDE5ED] text-xs">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-10">
          <div className="md:col-span-4 space-y-2.5">
            <Link to="/" className="inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#2F6FAB] rounded-md">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2F6FAB] text-white font-bold text-xs">
                IG
              </div>
              <span className="text-base font-bold text-[#243040] tracking-tight">IndGig</span>
              <span className="text-[9px] bg-white text-[#2F6FAB] font-bold px-1.5 py-0.5 rounded border border-[#DDE5ED]">
                IN
              </span>
            </Link>
            <p className="text-[#5A6675] max-w-sm text-xs leading-relaxed">
              India&apos;s milestone-based marketplace for technical talent.
            </p>
            <div className="pt-1 flex flex-wrap gap-2">
              {SOLUTION_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#DDE5ED] text-[11px] font-medium text-[#243040] hover:border-[#2F6FAB] hover:text-[#2F6FAB] transition-colors focus-visible:outline-2 focus-visible:outline-[#2F6FAB]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-6">
            {FOOTER_GROUPS.map((group) => (
              <section key={group.title} aria-label={group.title}>
                <h2 className="font-bold text-[#243040] mb-3 uppercase tracking-wider text-[11px]">
                  {group.title}
                </h2>
                <ul className="space-y-1.5 font-medium">
                  {group.links.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="inline-block py-1 hover:text-[#2F6FAB] transition-colors focus-visible:outline-2 focus-visible:outline-[#2F6FAB] rounded"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-[#DDE5ED] flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <p>© {new Date().getFullYear()} IndGig. All rights reserved.</p>
            <Link to="/terms" className="hover:text-[#2F6FAB] transition-colors">Terms</Link>
            <Link to="/privacy" className="hover:text-[#2F6FAB] transition-colors">Privacy</Link>
            <Link to="/contact" className="hover:text-[#2F6FAB] transition-colors">Support</Link>
          </div>
          <p className="font-medium text-[#243040]">Built for people who build software.</p>
        </div>
      </div>
    </footer>
  );
}
