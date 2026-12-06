import { useState } from 'react';

export type ServoxRoute = '/' | '/diner' | '/kitchen' | '/waiter' | '/billing';

interface InterfaceCardInfo {
  route: Exclude<ServoxRoute, '/'>;
  title: string;
  subtitle: string;
  audience: string;
  accentBg: string;
  accentBorder: string;
  dotColor: string;
  highlights: string[];
}

const INTERFACES: readonly InterfaceCardInfo[] = [
  {
    route: '/diner',
    title: 'Diner Voice Menu',
    subtitle: 'Table-side Multilingual Ordering',
    audience: 'Guest Table Device • EN / ಕನ್ನಡ / தமிழ்',
    accentBg: 'bg-turmeric-wash',
    accentBorder: 'border-turmeric',
    dotColor: 'bg-diner-saffron',
    highlights: [
      'Fluid voice orb & live multilingual subtitles',
      'Hand-cut dish cards, sold-out stamps & spice tags',
      'Slide-up plate sheet & instant order confirmation',
    ],
  },
  {
    route: '/kitchen',
    title: 'Kitchen Dashboard (KDS)',
    subtitle: 'Artisanal Brass-Rail KOT Pass',
    audience: 'Kitchen Pass Laptop & Wall Monitor',
    accentBg: 'bg-saffron-wash',
    accentBorder: 'border-saffron',
    dotColor: 'bg-saffron',
    highlights: [
      '8 tables hanging on brushed-brass & teak rails',
      'Live streaming voice orders & 15m+ red flicker alert',
      'Tactile Cardamom Green "Mark Finished" completion',
    ],
  },
  {
    route: '/waiter',
    title: 'Waiter Hub',
    subtitle: 'Tactile Brass Clipboard Floor Console',
    audience: 'Floor Captain & Waiter Terminal',
    accentBg: 'bg-indigo-wash',
    accentBorder: 'border-indigo-kot',
    dotColor: 'bg-indigo-kot',
    highlights: [
      'All 12 tables across Indoor A, Out & Terrace zones',
      'Collect KOT (Indigo) & Bill Generated green flicker',
      'Drag-to-Settle slider + built-in live Demo Simulator',
    ],
  },
  {
    route: '/billing',
    title: 'Cashier Desk (Billing)',
    subtitle: 'Brass-Spike POS Ledger & Thermal Printer',
    audience: 'Cashier & Host Stand Desktop',
    accentBg: 'bg-cardamom-wash',
    accentBorder: 'border-cardamom',
    dotColor: 'bg-cardamom',
    highlights: [
      'Running vs Final Bill table grid with GST & split calc',
      'Sticky Receipt Inspector with discount & split controls',
      'Serrated thermal receipt print animation & brass spike',
    ],
  },
];

export function PortalApp({ onNavigate }: { onNavigate: (route: ServoxRoute) => void }) {
  const [showLivePreviews, setShowLivePreviews] = useState(false);

  return (
    <div className="relative min-h-screen bg-alabaster text-tamarind">
      <div className="waiter-canvas-grain" aria-hidden="true" />
      <div className="waiter-canvas-vignette" aria-hidden="true" />

      <header className="sticky top-0 z-30 bg-paper shadow-[0_6px_16px_-6px_rgba(30,22,18,0.12)]">
        <div className="brass-clip-strip h-[8px] w-full" aria-hidden="true" />
        <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-4 px-8 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="fraunces-optical text-[30px] font-bold leading-none tracking-tight text-tamarind">
              Servox • Hospitality Suite
            </h1>
            <span className="rounded-full border border-brass/50 bg-alabaster px-3 py-1 text-[14px] font-bold text-tamarind">
              4 Live Interfaces
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowLivePreviews((v) => !v)}
              className="min-h-[44px] cursor-pointer rounded-full border border-brass bg-turmeric-wash px-4 py-2 text-[14px] font-extrabold text-tamarind transition hover:bg-turmeric/30"
            >
              {showLivePreviews ? 'Hide Live Multi-View' : 'Preview All 4 Side-by-Side'}
            </button>
          </div>
        </div>
        <div className="brass-double-rule w-full" aria-hidden="true" />
      </header>

      <main className="relative z-10 mx-auto max-w-[1640px] px-8 py-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {INTERFACES.map((item) => (
            <article
              key={item.route}
              className={`box-paper-grain box-paper-shadow flex flex-col justify-between rounded-[20px] border-2 p-5 transition-transform hover:-translate-y-1 ${item.accentBg} ${item.accentBorder}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-tamarind/15 bg-paper px-3 py-1 text-[13px] font-extrabold uppercase tracking-[0.06em] text-tamarind">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.dotColor}`} />
                    {item.route}
                  </span>
                </div>

                <h2 className="fraunces-optical mt-4 text-[26px] font-bold leading-tight text-tamarind">
                  {item.title}
                </h2>
                <p className="mt-1 text-[15px] font-bold text-tamarind/80">
                  {item.subtitle}
                </p>
                <p className="mt-1 text-[14px] font-semibold text-tamarind/70">
                  {item.audience}
                </p>

                <ul className="mt-4 space-y-2 border-t border-dashed border-tamarind/20 pt-3 text-[14px] font-semibold text-tamarind/85">
                  {item.highlights.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="min-h-[48px] w-full cursor-pointer rounded-[12px] bg-tamarind px-4 py-2.5 text-[15px] font-extrabold text-alabaster shadow-[0_3px_0_#6D4B19] transition hover:bg-[#2C211B] active:translate-y-[2px]"
                >
                  Open Fullscreen
                </button>
                <a
                  href={item.route}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[12px] border border-tamarind/25 bg-paper px-4 py-2 text-[14px] font-bold text-tamarind transition hover:border-tamarind hover:bg-alabaster"
                >
                  Open in New Tab ↗
                </a>
              </div>
            </article>
          ))}
        </div>

        {showLivePreviews && (
          <section aria-label="Live Multi-View Previews" className="mt-10 space-y-8">
            <div className="border-b border-brass pb-2">
              <h2 className="fraunces-optical text-[24px] font-bold text-tamarind">
                Live Interactive Multi-View
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {INTERFACES.map((item) => (
                <div
                  key={`preview-${item.route}`}
                  className="overflow-hidden rounded-[20px] border-2 border-brass bg-paper shadow-paper"
                >
                  <div className="flex items-center justify-between border-b border-brass/50 bg-linen px-4 py-2.5">
                    <span className="fraunces-optical text-[18px] font-bold text-tamarind">
                      {item.title} ({item.route})
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.route)}
                      className="min-h-[36px] cursor-pointer rounded-full border border-tamarind/25 bg-paper px-3 py-1 text-[14px] font-bold text-tamarind hover:bg-turmeric-wash"
                    >
                      Expand ↗
                    </button>
                  </div>
                  <div className="relative h-[520px] w-full overflow-hidden bg-alabaster">
                    {item.route === '/diner' ? (
                      <iframe
                        title={item.title}
                        src={`${item.route}?embed=1`}
                        className="h-full w-full border-0 bg-alabaster"
                      />
                    ) : (
                      <div className="h-[520px] w-full overflow-hidden">
                        <iframe
                          title={item.title}
                          src={`${item.route}?embed=1`}
                          style={{
                            width: '1366px',
                            height: '960px',
                            transform: 'scale(0.54)',
                            transformOrigin: 'top left',
                          }}
                          className="border-0 bg-alabaster"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
