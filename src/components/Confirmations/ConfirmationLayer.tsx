import { AnimatePresence } from 'framer-motion';
import { useServox } from '../../store/useServox';
import { PolaroidTicket } from './PolaroidTicket';

// Explicit ring slots positioned cleanly in the dedicated bands above & below the orb
const SLOT_POSITIONS = [
  'top-[52px] left-0',
  'top-[52px] right-0',
  'bottom-[4px] left-0',
  'bottom-[4px] right-0',
];

export function ConfirmationLayer() {
  const { state, dispatch } = useServox();

  // Ensure every active cart dish is included (even if ordered manually or if older items remain)
  const cartDishIds = Object.keys(state.cart).filter((id) => (state.cart[id] ?? 0) > 0);
  const orderedIds = [
    ...state.recentlyAdded.filter((id) => (state.cart[id] ?? 0) > 0),
    ...cartDishIds.filter((id) => !state.recentlyAdded.includes(id)),
  ];

  const maxCartCards = state.suggestionDishId ? 3 : 4;
  const visibleRecentIds = orderedIds.slice(-maxCartCards);

  const cards: Array<{
    key: string;
    dishId: string;
    qty: number;
    isSuggestion: boolean;
    slotIdx: number;
  }> = visibleRecentIds.map((id, idx) => ({
    key: `cart-${id}`,
    dishId: id,
    qty: state.cart[id] ?? 0,
    isSuggestion: false,
    slotIdx: idx,
  }));

  if (state.suggestionDishId && cards.length < 4) {
    cards.push({
      key: `suggest-${state.suggestionDishId}`,
      dishId: state.suggestionDishId,
      qty: 1,
      isSuggestion: true,
      slotIdx: cards.length,
    });
  }

  return (
    <div
      aria-label="Confirmed items"
      className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-20"
    >
      <AnimatePresence>
        {cards.slice(0, 4).map((card, idx) => {
          const dish = state.menuItems.find((d) => d.id === card.dishId);
          if (!dish) return null;
          const rotation = idx % 2 === 0 ? -2 : 2;
          const slotClass = SLOT_POSITIONS[card.slotIdx % SLOT_POSITIONS.length];

          return (
            <div key={card.key} className={`absolute ${slotClass}`}>
              <PolaroidTicket
                dish={dish}
                qty={card.qty}
                note={state.dishNotes[dish.id]}
                rotationDeg={rotation}
                isSuggestion={card.isSuggestion}
                onIncrement={() =>
                  dispatch({ type: 'UPDATE_CART', dishId: dish.id, delta: 1 })
                }
                onDecrement={() =>
                  dispatch({ type: 'UPDATE_CART', dishId: dish.id, delta: -1 })
                }
                onAcceptSuggestion={() => {
                  dispatch({
                    type: 'APPLY_VOICE_RESULT',
                    result: {
                      addItems: [{ dishId: dish.id, qty: 1 }],
                      replyText: `Added ${dish.name} to your plate.`,
                    },
                  });
                  dispatch({ type: 'DISMISS_SUGGESTION' });
                }}
              />
            </div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
