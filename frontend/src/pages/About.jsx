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
        title="About IndGig"
        description="A place for teams and developers in India to explore past work, agree on project milestones, and review each part together."
        canonical="https://indgig.vercel.app/about"
      />
      <AboutHero />
      <AboutPrinciples />
      <AboutDemoDisclosure />
      <AboutFounders />
    </PublicLayout>
  );
}
