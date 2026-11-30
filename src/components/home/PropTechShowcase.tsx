import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  /* PlayCircle, */
  QrCode,
  Sparkles,
  /* Video, */
} from 'lucide-react';
import { Link } from 'react-router-dom';

const STAGE_GATES = [
  '01 · Piling',
  '02 · Structure',
  '03 · MEP & Finish',
  '04 · Handover',
] as const;

const TRANSPARENCY_PILLARS = [
  {
    icon: CheckCircle2,
    title: 'Audited Engineering Sign-Offs',
    desc: 'Photographic site updates and structural sign-offs logged at each construction milestone.',
  },
  {
    icon: QrCode,
    title: 'Live QR Document Verification',
    desc: 'Cryptographic QR verification for official booking summaries, payment receipts, and schedules.',
  },
  {
    icon: FileCheck2,
    title: '24/7 Client Ownership Portal',
    desc: 'Real-time installment schedules, balance tracking, and verified statements for local and NRB owners.',
  },
] as const;

export default function PropTechShowcase() {
  return (
    <section className="py-24 bg-brand-dark text-brand-neutral relative overflow-hidden">
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-brand-primary/10 rounded-full blur-3xl -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-brand-accent/5 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-brand-accent mb-3">
            <Sparkles size={14} className="text-brand-accent" />
            <span>Digital Innovation &amp; Remote Transparency</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-serif text-white tracking-tight mb-4 leading-tight">
            Transparent Engineering, Verified At Every Milestone
          </h2>
          <p className="text-sm sm:text-base text-brand-neutral/80 font-light leading-relaxed">
            Whether residing in Dhaka, London, or New York, our digital ownership suite delivers
            audited stage-by-stage visibility into your architectural investment.
          </p>
        </div>

        {/* Full-Width Split Architectural Showcase */}
        <div className="rounded-3xl overflow-hidden bg-white/[0.04] border border-white/10 hover:border-brand-accent/30 transition-colors shadow-2xl grid grid-cols-1 lg:grid-cols-12">
          {/* Left Visual Column */}
          <div className="lg:col-span-6 relative min-h-[320px] sm:min-h-[380px] lg:min-h-full overflow-hidden group bg-brand-neutral/10">
            <img
              src="https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=85"
              alt="Milestone Progress Tracker"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/40 to-brand-dark/20" />

            <div className="absolute top-5 left-5 inline-flex items-center gap-2 bg-brand-primary/95 text-white text-[10px] font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full shadow-lg border border-white/15">
              <Layers size={13} className="text-brand-accent" />
              <span>Real-Time Audits</span>
            </div>

            <div className="absolute inset-x-4 sm:inset-x-6 bottom-4 sm:bottom-6 bg-brand-dark/85 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest font-bold">
                <span className="text-brand-accent">Stage-Gate Sequence</span>
                <span className="text-white/60">BUET &amp; RAJUK Compliant</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                {STAGE_GATES.map((stage) => (
                  <div
                    key={stage}
                    className="rounded-lg bg-white/5 border border-white/10 px-2.5 py-2 text-[11px] font-semibold text-white/90 text-center"
                  >
                    {stage}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Narrative & Controls Column */}
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] text-brand-accent font-bold block mb-2">
                Engineering Governance
              </span>
              <h3 className="text-2xl sm:text-4xl font-serif font-bold text-white mb-4">
                Milestone Progress Logs
              </h3>
              <p className="text-sm sm:text-base text-white/75 leading-relaxed font-light mb-8">
                Audited stage gates from foundation piling to electrical installations and final
                handover—backed by official engineering quality sign-offs and verifiable ownership
                documentation.
              </p>

              <div className="space-y-5">
                {TRANSPARENCY_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div key={pillar.title} className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-brand-primary/25 border border-brand-accent/30 flex items-center justify-center shrink-0 text-brand-accent">
                        <Icon size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white tracking-wide">
                          {pillar.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-white/70 font-light leading-relaxed mt-0.5">
                          {pillar.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-6 mt-8 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                to="/progress"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-brand-accent text-brand-dark hover:bg-white font-bold text-xs uppercase tracking-widest transition-colors shadow-lg group"
              >
                <span>Inspect Construction Logs</span>
                <ArrowRight
                  size={16}
                  className="transform group-hover:translate-x-1 transition-transform"
                />
              </Link>
              <Link
                to="/verify"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/15 hover:border-brand-accent/50 font-bold text-xs uppercase tracking-widest transition-colors"
              >
                <span>Verify Official Document</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Preserved future 3-card PropTech suite (360° VR Tour & Live Construction Cameras)
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          Card 1: 360 VR Tour
          <Link
            to="/virtual-tour"
            className="group relative rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-brand-accent/40 transition-all duration-500 flex flex-col justify-between p-6 sm:p-8 hover:-translate-y-1.5 shadow-xl hover:shadow-2xl"
          >
            <div className="relative h-48 rounded-xl overflow-hidden mb-6 bg-brand-neutral/10">
              <img
                src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80"
                alt="360 Virtual Tour"
                className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-brand-dark/50 group-hover:bg-brand-dark/30 transition-colors flex items-center justify-center">
                <PlayCircle
                  size={56}
                  className="text-brand-accent opacity-90 group-hover:scale-110 transition-all drop-shadow-lg"
                />
              </div>
              <div className="absolute top-3 right-3 bg-brand-accent text-brand-dark text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded">
                Interactive 3D
              </div>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-widest text-brand-accent font-bold block mb-1">
                Virtual Spatial Immersion
              </span>
              <h3 className="text-2xl font-serif font-bold text-white mb-2 group-hover:text-brand-accent transition-colors">
                360° Virtual Walkthroughs
              </h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed font-light mb-6">
                Tour our signature duplexes and penthouses room-by-room. Inspect material finishes,
                natural lighting, and spatial layouts with full VR headset compatibility.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brand-accent">
              <span>Launch Virtual Tour</span>
              <ArrowRight
                size={16}
                className="transform group-hover:translate-x-1 transition-transform"
              />
            </div>
          </Link>

          Card 2: Live Construction Cameras
          <Link
            to="/live-cameras"
            className="group relative rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-brand-accent/40 transition-all duration-500 flex flex-col justify-between p-6 sm:p-8 hover:-translate-y-1.5 shadow-xl hover:shadow-2xl"
          >
            <div className="relative h-48 rounded-xl overflow-hidden mb-6 bg-brand-neutral/10">
              <img
                src="https://images.unsplash.com/photo-1541888087525-cebfd64c2924?auto=format&fit=crop&w=800&q=80"
                alt="Live Construction Telemetry"
                className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-brand-dark/40 group-hover:bg-brand-dark/20 transition-colors" />

              <div className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span>24/7 Site Telemetry</span>
              </div>

              <div className="absolute inset-0 flex items-center justify-center">
                <Video
                  size={56}
                  className="text-brand-accent opacity-90 group-hover:scale-110 transition-all drop-shadow-lg"
                />
              </div>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-widest text-brand-accent font-bold block mb-1">
                Zero-Hassle Overseeing
              </span>
              <h3 className="text-2xl font-serif font-bold text-white mb-2 group-hover:text-brand-accent transition-colors">
                Live Construction Feeds
              </h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed font-light mb-6">
                Watch your investment take shape floor-by-floor. High-definition site camera feeds
                accessible anytime for total peace of mind for local and NRB owners.
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brand-accent">
              <span>View Live Cameras</span>
              <ArrowRight
                size={16}
                className="transform group-hover:translate-x-1 transition-transform"
              />
            </div>
          </Link>
        </div>
        */}
      </div>
    </section>
  );
}
