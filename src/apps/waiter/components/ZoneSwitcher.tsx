import { motion } from 'framer-motion';
import { ZONES } from '../data/seedTables';
import { SPRING_SETTLE } from '../lib/motion';
import type { Zone } from '../types';

export function ZoneSwitcher({
  activeZone,
  zoneAlertCounts,
  onSelectZone,
}: {
  activeZone: Zone;
  zoneAlertCounts: Record<Zone, number>;
  onSelectZone: (zone: Zone) => void;
}) {
  return (
    <nav aria-label="Zone navigation" className="inline-flex items-center rounded-full border border-paper-edge bg-alabaster p-1 shadow-[inset_0_1px_2px_rgba(30,22,18,0.08)]">
      {ZONES.map((zone) => {
        const isActive = activeZone === zone.id;
        const alertTotal = zoneAlertCounts[zone.id];
        return (
          <button
            key={zone.id}
            type="button"
            onClick={() => onSelectZone(zone.id)}
            aria-current={isActive ? 'location' : undefined}
            className={`relative inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-tamarind focus-visible:ring-offset-1 ${
              isActive ? 'text-alabaster' : 'text-tamarind/70 hover:text-tamarind'
            }`}
          >
            {isActive && (
              <motion.span layoutId="zoneSwitcherPill" transition={SPRING_SETTLE} aria-hidden="true" className="absolute inset-0 rounded-full bg-tamarind shadow-[0_2px_6px_rgba(30,22,18,0.22)]" />
            )}
            <span className="relative z-10">{zone.title}</span>
            {alertTotal > 0 && (
              <span
                aria-label={`${alertTotal} needing action`}
                className={`relative z-10 inline-flex h-2.5 w-2.5 rounded-full ${isActive ? 'bg-turmeric ring-2 ring-tamarind' : 'bg-indigo-kot ring-2 ring-alabaster'}`}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
