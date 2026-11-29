import React from 'react';
import { Code2, ShieldCheck, Compass } from 'lucide-react';

const PILLARS = [
  {
    icon: Code2,
    title: 'Real work over buzzwords',
    description:
      'Developers showcase GitHub repositories, architecture notes, and live deployments so hiring decisions rest on shipped software rather than keyword-stuffed CVs.'
  },
  {
    icon: ShieldCheck,
    title: 'Stage-by-stage milestone clarity',
    description:
      'Before coding begins, both sides agree on concrete deliverables, acceptance checks, and milestone budgets so neither scope nor expectations drift silently.'
  },
  {
    icon: Compass,
    title: 'Focused technical craft',
    description:
      'We focus strictly on software engineering, web and mobile builds, AI/Data pipelines, Cloud/DevOps, and product UI/UX rather than generic non-technical categories.'
  }
];

export default function AboutPrinciples() {
  return (
    <section className="bg-white border-y border-[#DDE5ED] py-12 sm:py-16">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#243040]">
            Why we&apos;re building IndGig
          </h2>
          <p className="text-base text-[#5A6675] leading-relaxed">
            Technical hiring breaks down when scope is ambiguous and proof of work is buried. We designed IndGig around three practical standards.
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
