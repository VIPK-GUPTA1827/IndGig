import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../Logo';

const NAV_ITEMS = [
  { label: 'Find Developers', to: '/freelancers' },
  { label: 'Find Projects', to: '/marketplace' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' }
];

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DDE5ED]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Logo size="md" to="/" />

        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#5A6675]">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `py-1 transition-colors ${isActive ? 'text-[#2F6FAB]' : 'hover:text-[#2F6FAB]'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/login"
            className="text-xs sm:text-sm font-bold text-[#243040] hover:text-[#2F6FAB] px-3 py-1.5 transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/start/project"
            className="rounded-full bg-[#F2A541] hover:bg-[#D9943A] px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-[#243040] shadow-xs transition-colors whitespace-nowrap"
          >
            Post a Project
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 rounded-lg text-[#243040] hover:bg-[#EAF1F7] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#DDE5ED] bg-white px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#243040] hover:bg-[#EAF1F7] hover:text-[#2F6FAB]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
