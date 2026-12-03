import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Star } from 'lucide-react';
import BrandLogo from './BrandLogo';
import WaitlistModal from './WaitlistModal';

export default function SiteFooter({ onOpenWaitlist }) {
  const navigate = useNavigate();
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  return (<>
      <footer className="relative overflow-hidden bg-black px-6 py-16 text-white">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(82,111,245,0.24),transparent_38%,rgba(85,212,220,0.18))]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:54px_54px] opacity-25" />

        <div className="container relative mx-auto max-w-6xl">
          <div className="grid gap-10 rounded-[2rem] border border-white/10 bg-white/[0.055] p-6 shadow-[0_30px_90px_rgba(0,0,0,0.28)] backdrop-blur-xl md:grid-cols-[1.25fr_0.75fr_0.75fr] md:p-8">
            <div>
              <div className="flex items-center gap-3">
                <BrandLogo className="h-11 w-11" alt="Shazax" />
                <span className="font-heading text-2xl font-black tracking-tight">Shazaxx</span>
              </div>
              <p className="mt-5 max-w-md text-sm font-medium leading-6 text-white/55">
                Organized courses, TDs, exams, and academic resources built for Moroccan students who want to move faster.
              </p>
              <button
                type="button"
                onClick={() => onOpenWaitlist ? onOpenWaitlist() : setWaitlistOpen(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-black text-black shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:bg-primary hover:text-white"
              >
                Get early access
                <ArrowRight size={16} />
              </button>
            </div>

            <div>
              <h3 className="font-heading text-sm font-black uppercase tracking-[0.22em] text-white/35">Explore</h3>
              <div className="mt-5 grid gap-3 text-sm font-bold text-white/62">
                <a href="/#how-it-works" className="transition hover:text-white">How it works</a>
                <a href="/#demo" className="transition hover:text-white">Play Demo</a>
                <a href="/#reviews" className="transition hover:text-white">Reviews</a>
                <button
                  type="button"
                  onClick={() => navigate('/auth')}
                  className="w-fit text-left transition hover:text-white"
                >
                  Log In
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-heading text-sm font-black uppercase tracking-[0.22em] text-white/35">Legal</h3>
              <div className="mt-5 grid gap-3 text-sm font-bold text-white/62">
                <Link to="/privacy" className="transition hover:text-white">Privacy</Link>
                <Link to="/terms" className="transition hover:text-white">Terms</Link>
              </div>
            </div>
          </div>

          <div className="mt-8 grid items-center gap-3 border-t border-white/10 pt-6 text-center text-xs font-semibold text-white/38 md:grid-cols-3">
            <span className="md:justify-self-start">&copy; 2026 Shazaxx Inc. All rights reserved.</span>
            <span className="md:justify-self-center">
              Made with <span className="text-white/70">{'\u2764\uFE0F'}</span> by{' '}
              <motion.a
                href="https://www.instagram.com/med_shazaxx/"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -2, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="group relative ml-1 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-black text-white shadow-[0_10px_28px_rgba(0,0,0,0.22)] transition hover:border-accent/70 hover:bg-accent hover:text-black"
              >
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent shadow-[0_0_18px_rgba(85,212,220,0.85)] motion-safe:animate-ping" />
                <Star size={12} fill="currentColor" className="text-accent transition group-hover:text-black" />
                @med_shazaxx
              </motion.a>
            </span>
            <span className="md:justify-self-end">Made for focused students, one module at a time.</span>
          </div>
        </div>
      </footer>
<WaitlistModal isOpen={waitlistOpen} onClose={() => setWaitlistOpen(false)} />
</>);
}
