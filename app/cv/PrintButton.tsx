'use client';

export function PrintButton() {
  return (
    <div className="fixed right-6 top-6 z-10 flex gap-2 print:hidden">
      <a href="/" className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-xs font-medium uppercase tracking-widest text-black/70 shadow">
        ← Universe
      </a>
      <button
        onClick={() => window.print()}
        className="rounded-full bg-[#0b0b12] px-5 py-2.5 text-xs font-medium uppercase tracking-widest text-[#f5f2ed] shadow"
      >
        Save as PDF
      </button>
    </div>
  );
}
