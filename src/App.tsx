import { useCallback, useEffect, useState } from 'react';
import { BillingDeskApp } from './apps/billing/BillingDeskApp';
import { DinerAppV2 } from './apps/diner/DinerAppV2';
import { KitchenApp } from './apps/kitchen/KitchenApp';
import { PortalApp, type ServoxRoute } from './apps/PortalApp';
import { WaiterApp } from './apps/waiter/WaiterApp';

function normalizePath(pathname: string): ServoxRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/diner') return '/diner';
  if (clean === '/kitchen') return '/kitchen';
  if (clean === '/waiter') return '/waiter';
  if (clean === '/billing' || clean === '/cashier') return '/billing';
  return '/';
}

const SWITCH_LINKS: ReadonlyArray<{ route: ServoxRoute; label: string }> = [
  { route: '/', label: 'All' },
  { route: '/diner', label: 'Diner' },
  { route: '/kitchen', label: 'Kitchen' },
  { route: '/waiter', label: 'Waiter' },
  { route: '/billing', label: 'Cashier' },
];

export default function App() {
  const [route, setRoute] = useState<ServoxRoute>(() =>
    normalizePath(window.location.pathname)
  );
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const isEmbedded = new URLSearchParams(window.location.search).get('embed') === '1';

  useEffect(() => {
    const onPopState = () => setRoute(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (route === '/') {
      document.title = 'Servox • All Interfaces';
    } else if (route === '/diner') {
      document.title = 'Servox Café • Table 04';
    } else if (route === '/billing') {
      document.title = 'Servox • Cashier & Billing Ledger';
    }
  }, [route]);

  const navigate = useCallback((nextRoute: ServoxRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
    setSwitcherOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <>
      {route === '/' && <PortalApp onNavigate={navigate} />}
      {route === '/diner' && <DinerAppV2 />}
      {route === '/kitchen' && <KitchenApp />}
      {route === '/waiter' && <WaiterApp />}
      {route === '/billing' && <BillingDeskApp />}

      {route !== '/' && !isEmbedded && (
        <nav
          aria-label="Switch Servox interface"
          className="fixed bottom-4 left-4 z-50 hidden items-center gap-1 rounded-full border border-brass bg-paper/95 p-1 shadow-[0_8px_20px_-4px_rgba(30,22,18,0.22)] lg:inline-flex"
        >
          <button
            type="button"
            onClick={() => setSwitcherOpen((o) => !o)}
            aria-expanded={switcherOpen}
            className="min-h-[34px] cursor-pointer rounded-full bg-tamarind px-3 py-1 text-[13px] font-bold text-alabaster transition-colors hover:bg-[#2C211B]"
          >
            {switcherOpen ? '× Close' : 'Switch App'}
          </button>

          {switcherOpen &&
            SWITCH_LINKS.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3 py-1 text-[13px] font-bold transition-colors ${
                    active
                      ? 'bg-turmeric-wash text-tamarind ring-1 ring-brass'
                      : 'text-tamarind/75 hover:bg-alabaster hover:text-tamarind'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
        </nav>
      )}
    </>
  );
}
