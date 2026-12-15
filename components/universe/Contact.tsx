'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, ArrowUpRight, Check, CheckCircle2, Copy, Loader2, Mail, Send } from 'lucide-react';
import { Github, Linkedin } from './icons';
import type { Profile } from '@/lib/schema';
import { Reveal, SplitWords } from './primitives';

const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xykbpdlp';
const TYPES = ['Logo & brand identity', 'Promotional video', 'Website', 'Online store', 'Web app / ERP', 'The full package'];

function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.48-8.41Z" />
    </svg>
  );
}

function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [type, setType] = useState(TYPES[0]);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...form, projectType: type, _subject: `New ${type} enquiry from ${form.name}` }),
      });
      if (!res.ok) throw new Error();
      setStatus('sent');
      setForm({ name: '', email: '', message: '' });
    } catch {
      setStatus('error');
    }
  };

  const field =
    'peer w-full border-b border-cream/15 bg-transparent pb-3 pt-6 font-serif text-xl text-cream outline-none transition-colors placeholder:text-transparent focus:border-gold [font-size:max(16px,1.25rem)]';
  const label =
    'pointer-events-none absolute left-0 top-6 font-wide text-[0.625rem] uppercase tracking-[0.28em] text-cream/40 transition-all peer-focus:top-0 peer-focus:text-gold peer-[:not(:placeholder-shown)]:top-0';

  return (
    <form onSubmit={submit} className="glass rounded-3xl p-5 sm:p-10">
      <AnimatePresence mode="wait">
        {status === 'sent' ? (
          <motion.div key="sent" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex min-h-[380px] flex-col items-center justify-center text-center">
            <CheckCircle2 className="h-12 w-12 text-gold" strokeWidth={1.2} />
            <h3 className="mt-6 font-serif text-4xl italic text-cream">Message received.</h3>
            <p className="mt-3 max-w-sm text-cream/55">Thank you. I&apos;ll reply within 24 hours.</p>
            <button type="button" onClick={() => setStatus('idle')} className="eyebrow mt-8 text-cream/50 hover:text-gold">
              Send another
            </button>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <fieldset className="mb-8">
              <legend className="mb-4 text-[0.8125rem] text-cream/55">What do you need?</legend>
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
                {TYPES.map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-3 text-[0.875rem] text-cream/70 hover:text-cream">
                    <input type="radio" name="projectType" value={t} checked={type === t} onChange={() => setType(t)} className="peer sr-only" />
                    <span className="flex h-4 w-4 flex-none items-center justify-center rounded-full border border-cream/30 peer-checked:border-gold peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-gold">
                      <span className={`h-2 w-2 rounded-full bg-gold transition-transform ${type === t ? 'scale-100' : 'scale-0'}`} />
                    </span>
                    <span className={type === t ? 'text-cream' : ''}>{t}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-2">
              <div className="relative">
                <input id="c-name" required placeholder="Name" className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <label htmlFor="c-name" className={label}>Your name</label>
              </div>
              <div className="relative">
                <input id="c-email" type="email" required placeholder="Email" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <label htmlFor="c-email" className={label}>Email</label>
              </div>
            </div>
            <div className="relative mt-6">
              <textarea id="c-msg" required rows={4} placeholder="Message" className={`${field} resize-none`} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              <label htmlFor="c-msg" className={label}>Tell me about your project</label>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              {status === 'error' ? (
                <p className="text-sm text-red-300/80">Something went wrong. Please email me directly.</p>
              ) : (
                <p className="text-xs text-cream/35">I usually reply within 24 hours.</p>
              )}
              <button
                type="submit"
                disabled={status === 'sending'}
                className="group flex items-center gap-3 rounded-full bg-cream px-7 py-4 font-wide text-[0.6875rem] font-semibold uppercase tracking-[0.25em] text-void transition-colors hover:bg-gold-soft disabled:opacity-60"
              >
                {status === 'sending' ? 'Sending…' : 'Send message'}
                {status === 'sending' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} className="transition-transform group-hover:translate-x-1" />}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}

/** Email row: copy the address or open Gmail compose, so it works without a desktop mail app. */
function EmailRow({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // older browsers: fall back to a temporary text field
      const t = document.createElement('textarea');
      t.value = email;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent('Project enquiry')}`;
  const btn =
    'flex items-center gap-1.5 rounded-full border border-cream/15 px-3.5 py-2 text-[0.75rem] font-medium text-cream/80 transition-colors hover:border-gold/60 hover:text-gold-soft';
  return (
    <li className="py-4">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex-none text-cream/55">
          <Mail size={18} />
        </span>
        <span className="hidden w-20 flex-none text-[0.8125rem] text-cream/45 sm:block">Email</span>
        <a href={`mailto:${email}`} className="block min-w-0 break-all py-2 text-[0.9375rem] text-cream/90 hover:text-gold-soft">
          {email}
        </a>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 pl-[2.375rem] sm:pl-[8.375rem]">
        <button type="button" onClick={copy} className={btn} aria-live="polite">
          {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy address'}
        </button>
        <a href={gmail} target="_blank" rel="noopener noreferrer" className={btn}>
          <ArrowUpRight size={14} /> Open in Gmail
        </a>
      </div>
    </li>
  );
}

export function Contact({ profile }: { profile: Profile }) {
  const channels = [
    { label: 'WhatsApp', value: profile.phone, href: `https://wa.me/${profile.whatsapp}`, icon: <WhatsAppIcon /> },
    { label: 'LinkedIn', value: 'in/ramykhairy', href: profile.linkedin, icon: <Linkedin size={18} /> },
    { label: 'GitHub', value: profile.github.replace('https://github.com/', '@'), href: profile.github, icon: <Github size={18} /> },
  ];
  return (
    <section id="contact" className="relative pb-10 pt-28 sm:pt-40">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="mb-8 flex items-center gap-4">
            <span className="h-px w-10 bg-gold/50" />
            <span className="eyebrow text-gold/85">Contact</span>
          </div>
        </Reveal>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif text-[clamp(2.8rem,7vw,6rem)] leading-[0.95]">
              <SplitWords text="Let's build" className="block" />
              <SplitWords text="your universe." className="block italic text-gold-shine" delay={0.12} />
            </h2>
            <Reveal delay={0.2}>
              <p className="mt-8 max-w-md text-base leading-relaxed text-cream/55">
                Need a logo, a launch film, a website or a complete system? Tell me about your business and I&apos;ll reply within
                24 hours with next steps.
              </p>
            </Reveal>
            <ul className="mt-10 divide-y divide-cream/10 border-y border-cream/10">
              <EmailRow email={profile.email} />
              {channels.map((c) => (
                <li key={c.label}>
                  <a
                    href={c.href}
                    target={c.href.startsWith('http') ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-4 py-4"
                  >
                    <span className="flex min-w-0 items-center gap-4">
                      <span className="flex-none text-cream/55 transition-colors group-hover:text-gold">{c.icon}</span>
                      <span className="w-20 flex-none text-[0.8125rem] text-cream/45">{c.label}</span>
                      <span className="break-all text-[0.9375rem] text-cream/90">{c.value}</span>
                    </span>
                    <ArrowUpRight size={16} className="flex-none text-cream/30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <Reveal className="lg:col-span-7" delay={0.15}>
            <ContactForm />
          </Reveal>
        </div>
      </div>

      {/* footer */}
      <footer className="mx-auto mt-32 max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col items-center border-t border-cream/[0.08] pt-16 text-center">
          <span className="rk-logo rk-gold block h-[150px] w-[210px] sm:h-[190px] sm:w-[265px]" role="img" aria-label="Ramy Khairy" />
          <p className="eyebrow mt-8 text-cream/35">{profile.title} · {profile.location}</p>
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:flex-row">
          <p className="font-wide text-[0.625rem] uppercase tracking-[0.25em] text-cream/30">© {new Date().getFullYear()} {profile.name} · Ramy&apos;s Universe</p>
          <a href="#top" className="group flex items-center gap-2 py-3 font-wide text-[0.625rem] uppercase tracking-[0.25em] text-cream/40 hover:text-gold">
            Back to top <ArrowUp size={13} className="transition-transform group-hover:-translate-y-0.5" />
          </a>
        </div>
      </footer>
    </section>
  );
}
