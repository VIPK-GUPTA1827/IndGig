import React from 'react';
import Seo from '../components/Seo';
import PublicLayout from '../components/layout/PublicLayout';
import AboutHero from '../components/about/AboutHero';
import AboutPrinciples from '../components/about/AboutPrinciples';
import AboutDemoDisclosure from '../components/about/AboutDemoDisclosure';
import AboutFounders from '../components/about/AboutFounders';

export default function About() {
  return (
    <PublicLayout>
      <Seo
        title="About IndGig — Milestone-Based Tech Marketplace"
        description="Learn why IndGig is being built for startups and technical developers in India, how milestone scopes work, and what Preview Demo Mode covers."
        canonical="https://indgig.vercel.app/about"
      />
      <AboutHero />
      <AboutPrinciples />
      <AboutDemoDisclosure />
      <AboutFounders />
    </PublicLayout>
  );
}
