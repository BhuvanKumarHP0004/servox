import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core Sunlit Terracotta & Tactile Roasting Ledger tokens
        linen: '#F6F1E9',
        slip: '#FFFDF9',
        ink: '#231712',
        clay: '#C85A32',
        sage: '#4A6B53',
        gold: '#F5A623',
        brass: '#B8893B',
        // Legacy compatibility keys for sibling files
        alabaster: '#F6F1E9',
        tamarind: '#231712',
        'brass-light': '#DFC07A',
        turmeric: '#F5A623',
        'turmeric-wash': '#FFF8E6',
        saffron: '#C85A32',
        'saffron-wash': '#FDECE8',
        'diner-saffron': '#C85A32',
        'diner-paper': '#F6F1E9',
        'diner-paper-raised': '#FFFDF9',
        'indigo-kot': '#3B52A2',
        'indigo-wash': '#EBF0FF',
        cardamom: '#4A6B53',
        'cardamom-deep': '#35503D',
        'cardamom-wash': '#EDF4EE',
        paper: '#FFFDF9',
        'paper-edge': '#E6DDD0',
        cream: '#FFFDF9',
        'cream-edge': '#E6DDD0',
        sepia: '#D9CBB4',
        chili: '#C85A32',
      },
      fontFamily: {
        serif: [
          'Fraunces',
          '"Noto Serif Kannada"',
          '"Noto Serif Tamil"',
          'Georgia',
          'serif',
        ],
        display: [
          'Fraunces',
          '"Noto Serif Kannada"',
          '"Noto Serif Tamil"',
          'Georgia',
          'serif',
        ],
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Kannada"',
          '"Noto Sans Tamil"',
          'sans-serif',
        ],
      },
      boxShadow: {
        slip:
          '0 1px 2px rgba(35,23,18,0.06), 0 6px 14px -4px rgba(35,23,18,0.11), 0 16px 32px -12px rgba(35,23,18,0.12)',
        'slip-lifted':
          '0 2px 4px rgba(35,23,18,0.07), 0 12px 24px -6px rgba(35,23,18,0.15), 0 24px 44px -14px rgba(35,23,18,0.16)',
        paper:
          '0 1px 2px rgba(35,23,18,0.06), 0 6px 14px -4px rgba(35,23,18,0.11)',
        'paper-lifted':
          '0 2px 4px rgba(35,23,18,0.07), 0 12px 24px -6px rgba(35,23,18,0.15)',
      },
      screens: {
        wide: '1700px',
      },
    },
  },
  plugins: [],
};

export default config;
