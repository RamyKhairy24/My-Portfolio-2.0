'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Play, X } from 'lucide-react';
import type { BrandWork as Item } from '@/lib/schema';
import { BRAND_KINDS } from '@/lib/constants';
import { Reveal, SectionHeading, lockScroll } from './primitives';

const kindLabel = (k: Item['kind']) => BRAND_KINDS.find((x) => x.key === k)?.label ?? k;

/** Muted preview that only loads and plays while on screen. */
function Preview({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (poster && !v.poster) v.poster = poster;
          if (!v.src) v.src = src;
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: '150px' }
    );
    io.observe(v);
    return () => io.disconnect();
  }, [src, poster]);
  return <video ref={ref} muted loop playsInline preload="none" aria-label={alt} className="h-full w-full object-cover" />;
}

function Tile({ item, onPlay }: { item: Item; onPlay: (i: Item) => void }) {
  const isFilm = item.kind === 'film' && !!item.video;
  const portrait = item.orientation === 'portrait';
  const media = (
    <div className={`relative overflow-hidden rounded-2xl border border-cream/10 bg-deep ${portrait ? 'aspect-[9/16]' : 'aspect-[16/10]'}`}>
      {isFilm && item.preview ? (
        <Preview src={item.preview} poster={item.image} alt={item.title} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt={`${item.title} — ${kindLabel(item.kind)}`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]" />
      )}
      {isFilm && (
        <span className="absolute inset-0 flex items-center justify-center bg-void/10 transition-colors group-hover:bg-void/30">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-cream/40 bg-void/50 text-cream backdrop-blur-md transition-transform duration-500 group-hover:scale-110">
            <Play size={20} className="ml-0.5" fill="currentColor" />
          </span>
        </span>
      )}
    </div>
  );
  return (
    <figure className="group">
      {isFilm ? (
        <button onClick={() => onPlay(item)} className="block w-full text-left" aria-label={`Play ${item.title}`}>
          {media}
        </button>
      ) : (
        media
      )}
      <figcaption className="mt-4">
        <span className="eyebrow block text-gold/75">{kindLabel(item.kind)}</span>
        <h3 className="mt-2 font-serif text-[clamp(1.35rem,2.4vw,1.6rem)] leading-tight text-cream">{item.title}</h3>
        <p className="mt-1 text-[0.8125rem] text-cream/45">{item.client}</p>
        {item.description && <p className="mt-2 text-[0.875rem] leading-relaxed text-cream/55">{item.description}</p>}
      </figcaption>
    </figure>
  );
}

function Lightbox({ item, onClose }: { item: Item; onClose: () => void }) {
  useEffect(() => {
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  const portrait = item.orientation === 'portrait';
  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <button onClick={onClose} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-cream/20 text-cream hover:border-gold" aria-label="Close video">
        <X size={18} />
      </button>
      <motion.video
        key={item.id}
        src={item.video}
        poster={item.image}
        controls
        autoPlay
        playsInline
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={`rounded-xl bg-black shadow-2xl ${portrait ? 'max-h-[88svh] w-auto max-w-full' : 'max-h-[85svh] w-full max-w-5xl'}`}
      />
    </motion.div>
  );
}

export function BrandWork({ items }: { items: Item[] }) {
  const [playing, setPlaying] = useState<Item | null>(null);
  const close = useCallback(() => setPlaying(null), []);
  const identities = items.filter((i) => !(i.kind === 'film' && i.video));
  const films = items.filter((i) => i.kind === 'film' && i.video);
  const landscapeFilms = films.filter((f) => f.orientation === 'landscape');
  const portraitFilms = films.filter((f) => f.orientation === 'portrait');

  return (
    <section id="brand" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Brand & video"
          title="Brands and"
          accent="films I've made."
          intro="Logos, identities and promotional films, created for the same businesses whose websites I build, so everything looks and feels like one brand."
        />

        {identities.length > 0 && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-2">
            {identities.map((it, i) => (
              <Reveal key={it.id} delay={(i % 2) * 0.08}>
                <Tile item={it} onPlay={setPlaying} />
              </Reveal>
            ))}
          </div>
        )}

        {films.length > 0 && (
          <div className="mt-16 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-12">
            {landscapeFilms.map((it) => (
              <Reveal key={it.id} className="lg:col-span-6">
                <Tile item={it} onPlay={setPlaying} />
              </Reveal>
            ))}
            <div className="grid grid-cols-2 gap-5 sm:gap-8 lg:col-span-6">
              {portraitFilms.map((it, i) => (
                <Reveal key={it.id} delay={i * 0.08}>
                  <Tile item={it} onPlay={setPlaying} />
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
      <AnimatePresence>{playing && <Lightbox item={playing} onClose={close} />}</AnimatePresence>
    </section>
  );
}
