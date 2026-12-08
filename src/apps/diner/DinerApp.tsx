import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { LOCALIZED_COPY } from './data/demoScript';
import { useDemoVoice } from './hooks/useDemoVoice';
import { ServoxProvider, useServox } from './store/useServox';
import { GrainOverlay } from './components/common/GrainOverlay';
import { ContextPill } from './components/TopBar/ContextPill';
import { LanguagePill } from './components/TopBar/LanguagePill';
import { FluidOrb } from './components/VoiceOrb/FluidOrb';
import { LiveSubtitle } from './components/VoiceOrb/LiveSubtitle';
import { PromptChips } from './components/VoiceOrb/PromptChips';
import { ConfirmationLayer } from './components/Confirmations/ConfirmationLayer';
import { BrowseTab } from './components/Dock/BrowseTab';
import { MicButton } from './components/Dock/MicButton';
import { PlateStub } from './components/Dock/PlateStub';
import { PlateSheet } from './components/Dock/PlateSheet';
import { MenuDrawer } from './components/Menu/MenuDrawer';
import { VoiceMedallion } from './components/Medallion/VoiceMedallion';
import { ReceiptIcon } from './components/common/Icons';
import {
  formatNoiseProfileLabel,
  resolveKrispLevelForProfile,
} from '../../audio/proximityVoiceGate';

function ServoxShell() {
  const { state, dispatch } = useServox();
  const voice = useDemoVoice();
  const browseTabRef = useRef<HTMLButtonElement | null>(null);
  const [greetingIdx, setGreetingIdx] = useState(0);

  // Cycle idle greeting across language variants every ~6s
  useEffect(() => {
    setGreetingIdx(0);
    if (state.voiceState !== 'idle') return;
    const id = window.setInterval(() => {
      setGreetingIdx((i) => i + 1);
    }, 6000);
    return () => window.clearInterval(id);
  }, [state.language, state.voiceState]);

  // Spacebar toggles voice when focus is not inside an input/button
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return;
      }
      e.preventDefault();
      voice.toggleVoice();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [voice]);

  const copy = LOCALIZED_COPY[state.language];
  const currentIdleGreeting = copy.greetings[greetingIdx % copy.greetings.length];

  const greetingText =
    state.voiceState === 'listening'
      ? copy.listeningText
      : state.voiceState === 'processing'
        ? copy.processingText
        : currentIdleGreeting;

  const orderedDishIds = Object.keys(state.cart).filter((id) => (state.cart[id] ?? 0) > 0);
  const hasConfirmations =
    orderedDishIds.length > 0 || Boolean(state.suggestionDishId);
  const hasLowerPolaroids =
    orderedDishIds.length > 2 ||
    (orderedDishIds.length === 2 && Boolean(state.suggestionDishId));
  const extraDishCount = Math.max(
    0,
    orderedDishIds.length - (state.suggestionDishId ? 3 : 4)
  );

  return (
    <div className="min-h-[100dvh] w-full bg-diner-paper text-ink flex justify-center relative overflow-hidden">
      <GrainOverlay />

      {/* Centered max-w-[480px] table device column with continuous edge-to-edge paper */}
      <div
        className="relative w-full max-w-[480px] h-[100dvh] overflow-hidden flex flex-col justify-between px-4"
        style={{
          paddingTop: 'max(14px, env(safe-area-inset-top))',
          paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
        }}
      >
        {/* Top Bar: two independent floating pills with slight offset */}
        <header className="relative z-30 flex items-start justify-between gap-2 shrink-0">
          <ContextPill />
          <LanguagePill />
        </header>

        {/* Main Voice-First Workspace (dimmed slightly behind drawer scrim when open) */}
        <main
          aria-hidden={state.drawerOpen}
          className={`relative z-10 flex-1 min-h-0 flex flex-col items-center transition-opacity duration-300 ${
            hasConfirmations ? 'justify-start pt-1' : 'justify-evenly py-1'
          } ${state.drawerOpen ? 'opacity-25 pointer-events-none' : 'opacity-100'}`}
        >
          {/* Asymmetric Floating Polaroid / Ticket Confirmations */}
          <ConfirmationLayer />

          {/* Fraunces Italic Greeting / Voice Prompt */}
          <div className="relative z-10 w-full max-w-[330px] min-h-[50px] flex items-center justify-center text-center px-2">
            <AnimatePresence mode="wait">
              <motion.h1
                key={greetingText}
                initial={{ opacity: 0, y: 6, filter: 'blur(1.5px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(1.5px)' }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="fraunces-display italic font-medium text-[clamp(21px,5.3vw,27px)] leading-[1.14] text-ink"
              >
                {greetingText}
              </motion.h1>
            </AnimatePresence>
          </div>

          {/* Organic Morphing Fluid Voice Orb */}
          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className={`relative z-10 flex items-center justify-center ${
              hasConfirmations ? 'mt-[132px]' : ''
            }`}
          >
            <FluidOrb
              voiceState={state.voiceState}
              audioLevel={voice.audioLevel}
              onTap={voice.toggleVoice}
            />
          </motion.div>

          {/* Live Streaming Subtitles */}
          <div className="relative z-10 w-full flex flex-col items-center gap-1 mt-1">
            {(state.isLiveCallActive || state.voiceState !== 'idle') && (
              <div
                aria-live="polite"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-diner-paper-raised/90 border border-brass/35 text-[10px] font-sans font-semibold text-ink/75 shadow-paper"
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    state.isLiveCallActive ? 'bg-cardamom' : 'bg-diner-saffron'
                  }`}
                />
                <span>
                  Krisp{' '}
                  {state.activeAudioConfig?.krisp_level ??
                    resolveKrispLevelForProfile(state.noiseProfile)}{' '}
                  • {formatNoiseProfileLabel(state.activeAudioConfig?.noise_profile ?? state.noiseProfile)}
                </span>
              </div>
            )}
            <LiveSubtitle
              language={state.language}
              voiceState={state.voiceState}
              transcript={state.liveTranscript}
              spokenReply={state.spokenReply}
            />
          </div>

          {/* Tap-to-Try Paper Slip Prompt Chips (hide when lower Polaroid slots occupy flanks) */}
          {!hasLowerPolaroids && (
            <div className="relative z-10 w-full mt-1">
              <PromptChips
                language={state.language}
                voiceState={state.voiceState}
                onSelectScenario={(id) => voice.start(id)}
              />
            </div>
          )}

          {/* Extra dish summary pill (when >4 distinct dishes ordered) + Get My Final Bill */}
          <div
            className={`relative z-10 flex flex-col items-center gap-1.5 ${
              hasLowerPolaroids ? 'mt-auto mb-4 max-w-[162px]' : 'mt-1'
            }`}
          >
            {extraDishCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'SET_PLATE_SHEET_OPEN',
                    open: true,
                    mode: 'plate',
                  })
                }
                className="px-3 py-1 rounded-full bg-turmeric/20 border border-brass/50 text-[11px] font-sans font-semibold text-ink hover:border-diner-diner-saffron active:scale-95 transition whitespace-nowrap"
              >
                +{extraDishCount} more on Your Plate
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                dispatch({
                  type: 'SET_PLATE_SHEET_OPEN',
                  open: true,
                  mode: 'final-bill',
                })
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-diner-paper-raised border border-brass/45 shadow-paper text-xs font-sans font-semibold text-ink hover:border-diner-diner-saffron active:scale-95 transition whitespace-nowrap"
            >
              <ReceiptIcon className="w-3.5 h-3.5 text-diner-diner-saffron shrink-0" />
              <span>Get my final bill</span>
            </button>
          </div>
        </main>

        {/* Uneven Three-Piece Bottom Dock */}
        <nav
          aria-label="Table actions"
          className="relative z-30 flex items-end justify-between gap-2 pt-2 shrink-0"
        >
          <BrowseTab
            ref={browseTabRef}
            onOpen={() => dispatch({ type: 'SET_DRAWER_OPEN', open: true })}
          />

          {!state.drawerOpen ? (
            <MicButton
              voiceState={state.voiceState}
              onToggle={voice.toggleVoice}
              noiseProfile={state.noiseProfile}
              onSelectNoiseProfile={(profile) =>
                dispatch({ type: 'SET_NOISE_PROFILE', profile })
              }
              isLiveCallActive={state.isLiveCallActive}
              onToggleLiveCall={() => {
                if (state.isLiveCallActive) {
                  voice.stop();
                } else {
                  void voice.startLiveCall({ noiseProfile: state.noiseProfile });
                }
              }}
            />
          ) : (
            <div className="w-[78px] shrink-0" aria-hidden="true" />
          )}

          <PlateStub />
        </nav>

        {/* Screen 2: Browse Visual Menu 92dvh Drawer */}
        <MenuDrawer
          onSimilarViaVoice={voice.triggerSimilarViaVoice}
          returnFocusRef={browseTabRef}
        />

        {/* Docked Brass Voice Medallion when Drawer is Open */}
        {state.drawerOpen && (
          <VoiceMedallion
            voiceState={state.voiceState}
            caption={state.medallionCaption}
            onToggle={voice.toggleVoice}
          />
        )}

        {/* Itemized Your Plate Bottom Sheet */}
        <PlateSheet />
      </div>
    </div>
  );
}

export function DinerApp() {
  return (
    <MotionConfig reducedMotion="user">
      <ServoxProvider>
        <ServoxShell />
      </ServoxProvider>
    </MotionConfig>
  );
}

export default DinerApp;
