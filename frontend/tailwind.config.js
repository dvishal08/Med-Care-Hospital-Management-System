/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Primary: Medical Blue ──
        primary: {
          50:  '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#172554',
          950: '#0f172a',
        },
        // ── Violet & Purple aliased to Blue for complete White & Blue Theme consistency ──
        violet: {
          50:  '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#172554',
          950: '#0f172a',
        },
        purple: {
          50:  '#f0f7ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0284c7',
          600: '#0369a1',
          700: '#075985',
          800: '#0c4a6e',
          900: '#082f49',
          950: '#041d30',
        },
        // ── Accent: Teal ──
        teal: {
          50:  '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
        // ── Danger: Rose ──
        rose: {
          50:  '#fff1f2',
          100: '#ffe4e6',
          400: '#fb7185',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
        },
        // ── Success: Emerald ──
        emerald: {
          50:  '#ecfdf5',
          100: '#d1fae5',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
        },
        // ── Warning: Amber ──
        amber: {
          50:  '#fffbeb',
          100: '#fef3c7',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      boxShadow: {
        'glass':       '0 8px 32px rgba(37, 99, 235, 0.08)',
        'card':        '0 4px 20px -2px rgba(15, 23, 42, 0.06)',
        'card-hover':  '0 14px 34px -4px rgba(37, 99, 235, 0.12)',
        'glow-violet': '0 0 32px rgba(37, 99, 235, 0.35)',
        'glow-blue':   '0 0 32px rgba(37, 99, 235, 0.35)',
        'glow-teal':   '0 0 32px rgba(20, 184, 166, 0.35)',
        'glow-rose':   '0 0 40px rgba(244, 63, 94, 0.40)',
        'btn-primary': '0 4px 14px rgba(37, 99, 235, 0.35)',
        'btn-teal':    '0 4px 14px rgba(13, 148, 136, 0.45)',
        'btn-rose':    '0 4px 14px rgba(225, 29, 72, 0.45)',
      },
      animation: {
        'fade-in':    'fadeIn 0.45s ease-out',
        'fade-up':    'fadeUp 0.45s ease-out',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'float':      'float 5s ease-in-out infinite',
        'shimmer':    'shimmer 2s linear infinite',
        'sos-ring':   'sosRing 2s ease-out infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        fadeUp:  { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        float:   { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        shimmer: { from: { backgroundPosition: '-200% center' }, to: { backgroundPosition: '200% center' } },
        sosRing: { from: { transform: 'scale(1)', opacity: '0.8' }, to: { transform: 'scale(2.4)', opacity: '0' } },
      },
    },
  },
  plugins: [],
}
