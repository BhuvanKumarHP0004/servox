import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect } from 'react';
import { PlateBillSheet } from '../../components/cart/PlateBillSheet';
import { PolaroidSlips } from '../../components/cart/PolaroidSlips';
import { DemoBar } from '../../components/demo/DemoBar';
import { CornerShowcaseCards } from '../../components/menu/CornerShowcaseCards';
import { MenuDrawer } from '../../components/menu/MenuDrawer';
import { BottomDock } from '../../components/ui/BottomDock';
import { CoffeeBranch } from '../../components/ui/CoffeeBranch';
import { GrainOverlay } from '../../components/ui/GrainOverlay';
import { TopPillBar } from '../../components/ui/TopPillBar';
import { FluidOrb } from '../../components/voice/FluidOrb';
import { LiveSubtitle } from '../../components/voice/LiveSubtitle';
import { PromptChips } from '../../components/voice/PromptChips';
import { useVoiceMic } from '../../components/voice/useVoiceMic';
import { useStore } from '../../store/useStore';

export function DinerAppV2() {
  const voiceState = useStore((s) => s.voiceState);
  const voiceAmplitude = useStore((s) => s.voiceAmplitude);
  const isMenuOpen = useStore((s) => s.isMenuOpen);
  const isBillOpen = useStore((s) => s.isBillOpen);
  const toastMessage = useStore((s) => s.toastMessage);
  const clearToast = useStore((s) => s.clearToast);
  const jitterSocialProof = useStore((s) => s.jitterSocialProof);
  const { toggleListening } = useVoiceMic();

  // Engine 2: Live social proof jitter every ~8s
  useEffect(() => {
    const id = window.setInterval(() => {
      jitterSocialProof();
    }, 8000);
    return () => window.clearInterval(id);
  }, [jitterSocialProof]);

  // Spacebar toggles listening when not focused on an interactive control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SELECT') {
        return;
      }
      e.preventDefault();
      toggleListening();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleListening]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex h-[100dvh] w-full justify-center overflow-hidden bg-linen text-ink">
        {/* Full-viewport tactile paper grain */}
        <GrainOverlay />

        {/* Collapsible DEMO simulator strip */}
        <DemoBar />

        {/* Wide-screen botanical coffee-branch line-art in outer linen margins */}
        <CoffeeBranch
          variant="a"
          className="fixed left-4 top-16 z-0 hidden h-[260px] w-[180px] md:block lg:left-12 lg:top-20"
        />
        <CoffeeBranch
          variant="b"
          className="fixed right-4 top-24 z-0 hidden h-[240px] w-[190px] md:block lg:right-12 lg:top-20"
        />
        <CoffeeBranch
          variant="c"
          className="fixed bottom-12 left-8 z-0 hidden h-[140px] w-[220px] lg:block"
        />

        {/* Mobile-proportioned Table Stage (max-w-480px, 100dvh, overflow-visible so Polaroids float in lg margins) */}
        <div
          className="relative flex h-[100dvh] w-full max-w-[480px] flex-col justify-between overflow-visible px-3.5 sm:px-4"
          style={{
            paddingTop: 'max(24px, env(safe-area-inset-top))',
            paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
          }}
        >
          {/* Subtle edge botanical leaves on narrow mobile margins */}
          <CoffeeBranch
            variant="c"
            className="absolute -left-16 bottom-24 z-0 h-[110px] w-[170px] opacity-65 md:hidden"
          />

          {/* 1. Top floating pill bar + 2. Tilted corner showcase cards */}
          <div className="relative z-20 shrink-0 space-y-2">
            <TopPillBar />
            <CornerShowcaseCards />
          </div>

          {/* 3. Centerpiece: Organic morphing Fluid Orb, Live Subtitles & Quick-tap Chips */}
          <main
            aria-hidden={isMenuOpen || isBillOpen}
            className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 pb-16 sm:pb-8"
          >
            <div className="flex flex-col items-center justify-center">
              {!isMenuOpen ? (
                <FluidOrb
                  voiceState={voiceState}
                  amplitude={voiceAmplitude}
                  size={126}
                  layoutId="voice-orb"
                  onClick={toggleListening}
                />
              ) : (
                <div className="h-[126px] w-[126px]" aria-hidden="true" />
              )}
            </div>

            <LiveSubtitle />
            <PromptChips />
          </main>

          {/* 4. Floating Polaroid order slips */}
          <PolaroidSlips />

          {/* 5. Bottom tactile dock */}
          <BottomDock />
        </div>

        {/* Toast notification slip */}
        <AnimatePresence>
          {toastMessage && (
            <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                onClick={clearToast}
                className="tactile-slip pointer-events-auto max-w-[360px] cursor-pointer rounded-full border border-brass bg-slip px-4 py-2 text-center text-[12px] font-semibold text-ink shadow-slip-lifted"
              >
                {toastMessage}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Screen 2: Browse Visual Menu Drawer */}
        <MenuDrawer />

        {/* Plate & Bill Ledger Sheet */}
        <PlateBillSheet />
      </div>
    </MotionConfig>
  );
}
