'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { Github } from './icons';
import type { Project } from '@/lib/schema';
import { Planet, Reveal, SplitWords } from './primitives';
import { usePortal } from './Portal';

const STATUS: Record<Project['status'], { label: string; cls: string }> = {
  live: { label: 'Live', cls: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' },
  'in-production': { label: 'In production', cls: 'border-amber-400/30 bg-amber-400/10 text-amber-300' },
  concept: { label: 'Concept', cls: 'border-sky-400/30 bg-sky-400/10 text-sky-300' },
};

const prettyUrl = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Plays only while visible, so a page full of videos stays light. */
function LazyVideo({ src, poster, className }: { src: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) v.src = src;
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: '200px' }
    );
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  if (failed && poster) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={poster} alt="" className={className} />;
  }
  return <video ref={ref} poster={poster} muted loop playsInline preload="none" onError={() => setFailed(true)} className={className} />;
}

export function WorldCard({ project, index }: { project: Project; index: number }) {
  const travel = usePortal();
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 140, damping: 18 });
  const sry = useSpring(ry, { stiffness: 140, damping: 18 });
  const glareX = useTransform(sry, [-8, 8], ['20%', '80%']);
  const glare = useTransform(glareX, (x) => `radial-gradient(600px circle at ${x} 30%, rgba(255,255,255,0.10), transparent 45%)`);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 12);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 10);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };
  const go = () => project.link && travel(project.link, project.accent);
  const poster = project.image || undefined;

  return (
    <div style={{ perspective: 1400 }}>
      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={reset}
        onClick={go}
        role="link"
        tabIndex={0}
        aria-label={`Visit ${project.title}`}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go())}
        data-cursor="Enter"
        style={{ rotateX: srx, rotateY: sry, transformStyle: 'preserve-3d' }}
        className="group/card relative cursor-pointer"
      >
        {/* accent halo */}
        <div
          className="absolute -inset-6 -z-10 rounded-[2rem] opacity-40 blur-3xl transition-opacity duration-700 group-hover/card:opacity-80"
          style={{ background: `radial-gradient(60% 60% at 50% 50%, ${project.accent}55, transparent 70%)` }}
        />
        {/* browser chrome */}
        <div className="flex items-center gap-3 rounded-t-2xl border border-b-0 border-cream/10 bg-[#111118]/95 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/70" />
          </div>
          <div className="mx-2 flex min-w-0 flex-1 items-center gap-2 rounded-md border border-cream/5 bg-void/70 px-3 py-1.5">
            <span className="h-1.5 w-1.5 flex-none rounded-full" style={{ background: project.accent }} />
            <span className="truncate font-mono text-[10px] text-cream/40">{prettyUrl(project.link) || project.title}</span>
          </div>
          <span className={`hidden rounded-full border px-2.5 py-1 font-wide text-[8px] font-semibold uppercase tracking-[0.25em] sm:inline-block ${STATUS[project.status].cls}`}>
            {STATUS[project.status].label}
          </span>
        </div>

        {/* preview */}
        <div className="relative aspect-[16/10] overflow-hidden rounded-b-2xl border border-cream/10 bg-deep shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]">
          {project.video ? (
            <LazyVideo src={project.video} poster={poster} className="h-full w-full object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-[1.04]" />
          ) : poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={poster}
              alt={`${project.title} preview`}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Planet base={project.planet} accent={project.accent} size={140} />
            </div>
          )}

          {/* floating phone with the mobile video */}
          {project.mobileVideo && (
            <div
              className="absolute bottom-[-6%] right-[5%] w-[24%] min-w-[92px] rounded-[1.4rem] border-[3px] border-[#1d1d24] bg-black p-[3px] shadow-[0_30px_60px_rgba(0,0,0,0.7)] transition-transform duration-700 group-hover/card:-translate-y-3"
              style={{ transform: 'translateZ(40px)' }}
            >
              <div className="relative aspect-[9/19] overflow-hidden rounded-[1.1rem]">
                <LazyVideo src={project.mobileVideo} className="h-full w-full object-cover" />
                <div className="absolute left-1/2 top-1.5 h-1.5 w-8 -translate-x-1/2 rounded-full bg-black" />
              </div>
            </div>
          )}

          <motion.div className="pointer-events-none absolute inset-0 hidden sm:block" style={{ background: glare }} />
          <div className="absolute inset-0 bg-gradient-to-t from-void/50 via-transparent to-transparent" />

          {/* hover / tap affordances */}
          <div className="hover-only absolute inset-0 flex items-center justify-center bg-void/30 opacity-0 backdrop-blur-[1px] transition-opacity duration-500 group-hover/card:opacity-100">
            <span className="flex items-center gap-2 rounded-full bg-cream px-6 py-3 font-wide text-[10px] font-semibold uppercase tracking-[0.3em] text-void">
              Enter this world <ArrowUpRight size={14} />
            </span>
          </div>
          <div className="touch-only absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-void/90 to-transparent pb-4 pt-10">
            <span className="eyebrow text-cream/80">Tap to enter</span>
          </div>
          <span className="absolute left-4 top-4 font-serif text-sm italic text-cream/70">World {String(index + 1).padStart(2, '0')}</span>
        </div>
      </motion.div>
    </div>
  );
}

function WorldDetails({ project, index }: { project: Project; index: number }) {
  const travel = usePortal();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <div className="mb-6 flex items-center gap-5">
        <Planet base={project.planet} accent={project.accent} size={54} ring={index % 2 === 0} />
        <div>
          <div className="eyebrow" style={{ color: project.accent }}>
            World {String(index + 1).padStart(2, '0')}
          </div>
          <div className="mt-1 font-wide text-[10px] uppercase tracking-[0.25em] text-cream/40">{project.category}</div>
        </div>
      </div>

      <SplitWords as="h3" text={project.title} className="font-serif text-4xl leading-[0.95] text-cream sm:text-5xl lg:text-6xl" />
      <p className="mt-6 text-base leading-relaxed text-cream/60">{project.description}</p>

      <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-cream/[0.08] py-4">
        <div>
          <dt className="eyebrow text-cream/30">Role</dt>
          <dd className="mt-1 text-sm text-cream/80">{project.role || '—'}</dd>
        </div>
        <div>
          <dt className="eyebrow text-cream/30">Year</dt>
          <dd className="mt-1 text-sm text-cream/80">{project.year || '—'}</dd>
        </div>
      </dl>

      {project.highlights.length > 0 && (
        <div className="mt-4">
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex w-full items-center justify-between py-2 text-left font-wide text-[10px] uppercase tracking-[0.3em] text-cream/70 hover:text-gold-soft"
          >
            Mission log
            <Plus size={14} className={`transition-transform duration-500 ${open ? 'rotate-45' : ''}`} />
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.ul
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-3 overflow-hidden"
              >
                {project.highlights.map((h, i) => (
                  <li key={i} className="flex gap-3 pt-1 text-sm leading-relaxed text-cream/60">
                    <span className="mt-2 h-1 w-1 flex-none rounded-full" style={{ background: project.accent }} />
                    {h}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {project.tags.map((t) => (
          <span key={t} className="rounded-full border border-cream/10 bg-cream/[0.03] px-3 py-1.5 font-wide text-[9px] uppercase tracking-[0.18em] text-cream/55">
            {t}
          </span>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        {project.link && (
          <button
            onClick={() => travel(project.link, project.accent)}
            className="group flex items-center gap-2 font-wide text-[11px] font-semibold uppercase tracking-[0.28em] text-cream"
          >
            <span className="border-b border-cream/30 pb-1 transition-colors group-hover:border-gold group-hover:text-gold-soft">Visit live</span>
            <ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        )}
        {project.github && (
          <a
            href={project.github}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 font-wide text-[11px] uppercase tracking-[0.28em] text-cream/50 hover:text-cream"
          >
            <Github size={14} /> Source
          </a>
        )}
      </div>
    </div>
  );
}

export function Worlds({ projects }: { projects: Project[] }) {
  const featured = projects.filter((p) => p.featured);
  const earlier = projects.filter((p) => !p.featured);

  return (
    <section id="worlds" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-20 grid items-end gap-8 lg:mb-32 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Reveal>
              <div className="mb-8 flex items-center gap-4">
                <span className="h-px w-12 bg-gold/50" />
                <span className="eyebrow text-gold/80">02 — The worlds</span>
              </div>
            </Reveal>
            <h2 className="font-serif text-6xl leading-[0.9] sm:text-8xl lg:text-[8.5rem]">
              <SplitWords text="Worlds" className="block" />
              <SplitWords text="I've built." className="block italic text-gold-shine" delay={0.15} />
            </h2>
          </div>
          <Reveal className="lg:col-span-4" delay={0.2}>
            <p className="text-base leading-relaxed text-cream/55">
              Real products, shipped and running for real clients. Each one has its own atmosphere. Open any world and the portal
              takes you straight to the live site.
            </p>
          </Reveal>
        </div>

        <div className="space-y-32 sm:space-y-44">
          {featured.map((p, i) => (
            <article key={p.id} className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[120%] w-[90vw] -translate-x-1/2 -translate-y-1/2 opacity-30"
                style={{ background: `radial-gradient(40% 50% at ${i % 2 ? '70%' : '30%'} 50%, ${p.planet}cc, transparent 70%)` }}
              />
              <Reveal className={`lg:col-span-7 ${i % 2 ? 'lg:order-2' : ''}`} y={60}>
                <WorldCard project={p} index={i} />
              </Reveal>
              <Reveal className={`lg:col-span-5 ${i % 2 ? 'lg:order-1' : ''}`} delay={0.15}>
                <WorldDetails project={p} index={i} />
              </Reveal>
            </article>
          ))}
        </div>

        {earlier.length > 0 && (
          <div className="mt-40">
            <Reveal>
              <div className="mb-10 flex items-center gap-4">
                <span className="h-px w-12 bg-cream/20" />
                <span className="eyebrow text-cream/45">Earlier worlds</span>
              </div>
            </Reveal>
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {earlier.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.08}>
                  <WorldCard project={p} index={featured.length + i} />
                  <div className="mt-5">
                    <div className="eyebrow text-cream/35">{p.category}</div>
                    <h3 className="mt-2 font-serif text-3xl text-cream">{p.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-cream/50">{p.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
