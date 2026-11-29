import React from 'react';
import { Code2, ShieldCheck, Compass } from 'lucide-react';

const PILLARS = [
  {
    icon: Code2,
    title: 'See what developers have built',
    description:
      'Explore GitHub projects and live demos to see how a developer works.'
  },
  {
    icon: ShieldCheck,
    title: 'Agree on each milestone',
    description:
      'Decide what each stage includes, when it is due, and how you will review the work.'
  },
  {
    icon: Compass,
    title: 'Find the right technical skills',
    description:
      'Find people who work on websites, mobile apps, AI, cloud systems, and product design.'
  }
];

export default function AboutPrinciples() {
  return (
    <section className="bg-white border-y border-[#DDE5ED] py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-8">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#243040]">
            Why we&apos;re building IndGig
          </h2>
          <p className="text-base sm:text-lg text-[#5A6675] leading-relaxed">
            It&apos;s hard to choose a developer from a resume alone. Even after you find someone, you both need a clear idea of what&apos;s expected. We built IndGig to make those conversations easier.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="rounded-2xl bg-[#FAF8F5] border border-[#DDE5ED] p-6 space-y-3"
              >
                <div className="h-10 w-10 rounded-xl bg-white border border-[#DDE5ED] text-[#2F6FAB] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#243040]">{pillar.title}</h3>
                <p className="text-base text-[#5A6675] leading-relaxed">
                  {pillar.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
