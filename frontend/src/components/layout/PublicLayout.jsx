import React from 'react';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#243040] flex flex-col font-sans">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
