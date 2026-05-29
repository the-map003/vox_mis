import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      colors: {
        bg: 'var(--bg)',
        card: 'var(--card)',
        border: 'var(--border)',
        sidebar: {
          bg: 'var(--sidebar-bg)',
          text: 'var(--sidebar-text)',
        },
        primary: {
          950: 'var(--primary-950)',
          900: 'var(--primary-900)',
          800: 'var(--primary-800)',
          700: 'var(--primary-700)',
          600: 'var(--primary-600)',
          500: 'var(--primary-500)',
          400: 'var(--primary-400)',
          300: 'var(--primary-300)',
        },
        accent: {
          900: 'var(--accent-900)',
          700: 'var(--accent-700)',
          500: 'var(--accent-500)',
          400: 'var(--accent-400)',
          300: 'var(--accent-300)',
          100: 'var(--accent-100)',
          50: 'var(--accent-50)',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;

