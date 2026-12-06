import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#FAF6F0',
        linen: '#F3ECE1',
        tamarind: '#1E1612',
        ink: '#1E1612',
        brass: '#B8893B',
        'brass-light': '#DFC07A',
        turmeric: '#F5A623',
        'turmeric-wash': '#FFF8E6',
        saffron: '#D9381E',
        'saffron-wash': '#FDECE8',
        'diner-saffron': '#E85D24',
        'diner-paper': '#FAF6F0',
        'diner-paper-raised': '#FFFDF9',
        'indigo-kot': '#3B52A2',
        'indigo-wash': '#EBF0FF',
        cardamom: '#2A7B4F',
        'cardamom-deep': '#1D5838',
        'cardamom-wash': '#EDF7ED',
        paper: '#FFFDF9',
        'paper-edge': '#E6DDD0',
        cream: '#FFFDF9',
        'cream-edge': '#E6DDD0',
        sepia: '#D9CBB4',
        chili: '#C23B1E',
      },
      fontFamily: {
        serif: [
          'Fraunces',
          '"Noto Sans Kannada"',
          '"Noto Sans Tamil"',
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
        paper:
          '0 2px 6px rgba(30,22,18,0.10), 0 12px 28px -8px rgba(30,22,18,0.14), inset 0 1px 0 rgba(255,253,249,0.9)',
        'paper-lifted':
          '0 4px 10px rgba(30,22,18,0.10), 0 22px 42px -12px rgba(30,22,18,0.20), inset 0 1px 0 rgba(255,253,249,0.95)',
        orb: '0 10px 28px -4px rgba(232,93,36,0.42), 0 4px 12px rgba(30,22,18,0.16), inset 0 2px 4px rgba(255,253,249,0.65)',
        brass:
          '0 8px 20px -4px rgba(184,137,59,0.42), 0 2px 6px rgba(30,22,18,0.14), inset 0 1px 2px rgba(255,253,249,0.75)',
      },
      screens: {
        wide: '1700px',
      },
    },
  },
  plugins: [],
};

export default config;
