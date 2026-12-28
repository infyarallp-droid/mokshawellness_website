import type { Config } from 'tailwindcss';

// Colours are CSS variables (see globals.css) so the palette can be re-tuned to
// the final logo in one place.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: 'rgb(var(--cream) / <alpha-value>)',
        sand: 'rgb(var(--sand) / <alpha-value>)',
        sage: 'rgb(var(--sage) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        forest: 'rgb(var(--forest) / <alpha-value>)',
        brand: 'rgb(var(--brand) / <alpha-value>)',
        clay: 'rgb(var(--clay) / <alpha-value>)',
        bindu: 'rgb(var(--bindu) / <alpha-value>)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      maxWidth: { content: '72rem' },
      keyframes: {
        breathe: { '0%, 100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.06)' } },
        drift: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        pop: { '0%': { opacity: '0', transform: 'scale(0.96) translateY(4px)' }, '100%': { opacity: '1', transform: 'none' } },
        // A light sweeping across the offer strip, then a pause.
        shine: { '0%': { transform: 'translateX(0) skewX(-20deg)' }, '35%, 100%': { transform: 'translateX(450%) skewX(-20deg)' } },
      },
      animation: {
        breathe: 'breathe 9s ease-in-out infinite',
        drift: 'drift 12s ease-in-out infinite',
        pop: 'pop 0.35s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        shine: 'shine 7s ease-in-out infinite',
        'spin-slow': 'spin 40s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
