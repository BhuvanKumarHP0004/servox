import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { MenuBookIcon } from '../common/Icons';

interface BrowseTabProps {
  onOpen: () => void;
}

export const BrowseTab = forwardRef<HTMLButtonElement, BrowseTabProps>(
  function BrowseTab({ onOpen }, ref) {
    return (
      <motion.button
        ref={ref}
        type="button"
        onClick={onOpen}
        whileHover={{ y: -2, rotate: -2.2 }}
        whileTap={{ scale: 0.96, rotate: -2.8 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="group relative min-h-[54px] w-[114px] px-3 py-2.5 bg-diner-paper-raised border border-brass/40 shadow-paper origami-tab -rotate-[1.5deg] text-left cursor-pointer"
      >
        {/* Folded triangular corner underside & crease */}
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 w-[18px] h-[18px] bg-sepia/85 border-l border-b border-brass/35 origami-fold transition-transform duration-200 group-hover:scale-110 origin-top-right"
        />
        <span
          aria-hidden="true"
          className="absolute top-[17px] right-[2px] w-4 h-[1px] bg-ink/15 -rotate-45 pointer-events-none"
        />

        <div className="flex items-start gap-1.5 pr-2">
          <MenuBookIcon className="w-4 h-4 text-diner-diner-saffron shrink-0 mt-0.5" />
          <span className="font-sans font-semibold text-[11px] leading-[1.18] text-ink">
            Browse Visual Menu
          </span>
        </div>
      </motion.button>
    );
  }
);
