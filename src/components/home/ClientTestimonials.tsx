import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, CheckCircle2, FileCheck2, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface CovenantPillar {
  number: string;
  badge: string;
  icon: LucideIcon;
  title: string;
  description: string;
  proofPoint: string;
  linkTo: string;
  linkLabel: string;
}

const BUYER_COVENANT: CovenantPillar[] = [
  {
    number: '01',
    badge: 'Statutory Clarity',
    icon: ShieldCheck,
    title: 'Pre-Booking Legal & Title Inspection',
    description:
      'Inspect our RAJUK and Cantt. Board enlistments, registered land title chain, and approved architectural drawings with your independent legal counsel at our Uttara corporate office before making any financial commitment.',
    proofPoint: 'RAJUK & Cantt. Board Enlisted · Complete Title Dossier',
    linkTo: '/legal',
    linkLabel: 'Review Legal & Compliance',
  },
  {
    number: '02',
    badge: 'Zero Hidden Fees',
    icon: QrCode,
    title: 'QR-Verified Financial Ledger',
    description:
      'Every allotment summary, installment schedule, and payment receipt is digitally recorded in our portal and carries a cryptographic verification code so you can confirm document authenticity anytime online.',
    proofPoint: 'Public /verify Desk · Itemized Written Schedules',
    linkTo: '/verify',
    linkLabel: 'Open Verification Desk',
  },
  {
    number: '03',
    badge: 'Direct Oversight',
    icon: FileCheck2,
    title: 'Principal-Led Site Accountability',
    description:
      'Executive leadership personally oversees material specifications, BUET concrete testing, and site quality sign-offs from piling through handover—paired with scheduled physical or video inspections for local and NRB buyers.',
    proofPoint: 'Written Spec Sheets · Leadership-Monitored Handover',
    linkTo: '/leadership',
    linkLabel: 'Meet Executive Leadership',
  },
];

export default function ClientTestimonials() {
  return (
    <section className="py-24 bg-brand-neutral relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-brand-primary mb-3">
            <Sparkles size={14} className="text-brand-primary" />
            <span>The Viridian Standard</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-serif text-brand-dark tracking-tight mb-4">
            The Viridian Buyer Covenant
          </h2>
          <p className="text-sm sm:text-base text-brand-text/75 font-light leading-relaxed">
            In real estate, trust is earned through verifiable documents—never empty promises. Every
            Viridian Nexus allotment is backed by inspectable legal, financial, and engineering
            governance from day one.
          </p>
        </div>

        {/* 3 Covenant Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {BUYER_COVENANT.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-2xl hover:border-brand-primary/25 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                        <Icon size={22} />
                      </div>
                      <span className="font-serif text-xl font-bold text-brand-dark/35">
                        {item.number}
                      </span>
                    </div>

                    <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-primary/10 text-brand-primary px-2.5 py-1 rounded shrink-0">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="font-serif font-bold text-brand-dark text-xl mb-3">
                    {item.title}
                  </h3>

                  <p className="text-brand-text/80 text-sm leading-relaxed mb-6 font-light">
                    {item.description}
                  </p>
                </div>

                <div className="pt-5 border-t border-gray-100 space-y-3">
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-gray-500">
                    <CheckCircle2 size={14} className="text-brand-primary shrink-0" />
                    <span>{item.proofPoint}</span>
                  </div>
                  <Link
                    to={item.linkTo}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-primary hover:text-brand-dark transition-colors group"
                  >
                    <span>{item.linkLabel}</span>
                    <ArrowRight
                      size={14}
                      className="transform group-hover:translate-x-1 transition-transform"
                    />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Direct Dossier Inspection Strip */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm px-6 py-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-serif font-bold text-brand-dark text-base sm:text-lg">
              Verify Before You Commit
            </p>
            <p className="text-xs sm:text-sm text-brand-text/75 font-light mt-0.5">
              Visit our Uttara Sector #04 corporate office or arrange a video dossier review to
              inspect original enlistment certificates and approved plans firsthand.
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-dark text-brand-accent hover:bg-brand-primary hover:text-white text-xs font-bold uppercase tracking-widest transition-colors shrink-0 shadow-sm"
          >
            <span>Schedule a Private Dossier Review</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
