/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        // Base background layers — deep space
        cp: {
          bg:      '#030712',
          surface: '#0A0F1E',
          card:    '#0D1424',
          cardHi:  '#111829',
          border:  'rgba(255,255,255,0.08)',
          borderHi:'rgba(255,255,255,0.14)',
          muted:   'rgba(255,255,255,0.35)',
          text:    'rgba(255,255,255,0.85)',
        },
        // Primary violet spectrum
        violet: {
          50:  '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
          950: '#2E1065',
        },
        // Cyan accent
        cyan: {
          400: '#22D3EE',
          500: '#06B6D4',
          600: '#0891B2',
        },
        // Status colors
        emerald: {
          400: '#34D399',
          500: '#10B981',
        },
        amber: {
          400: '#FBBF24',
          500: '#F59E0B',
        },
        rose: {
          400: '#FB7185',
          500: '#F43F5E',
        },
        // Keep backward compat aliases
        brand: {
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          950: '#2E1065',
        },
        surface: {
          DEFAULT: '#030712',
          50:  '#0A0F1E',
          100: '#0D1424',
          200: '#111829',
          card:   '#0D1424',
          border: 'rgba(255,255,255,0.08)',
          muted:  'rgba(255,255,255,0.35)',
        },
        accent: {
          cyan:    '#22D3EE',
          purple:  '#A78BFA',
          emerald: '#34D399',
          amber:   '#FBBF24',
          rose:    '#FB7185',
        },
      },
      backgroundImage: {
        // Brand gradients
        'gradient-brand':   'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
        'gradient-violet':  'linear-gradient(135deg, #7C3AED 0%, #8B5CF6 100%)',
        'gradient-card':    'linear-gradient(135deg, rgba(13,20,36,0.95) 0%, rgba(10,15,30,0.90) 100%)',
        'gradient-glow':    'radial-gradient(ellipse at 50% 0%, rgba(124,58,237,0.15) 0%, transparent 60%)',
        'gradient-aurora':  'radial-gradient(ellipse at 20% 50%, rgba(124,58,237,0.12) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(6,182,212,0.10) 0%, transparent 50%)',
        'gradient-mesh':    'radial-gradient(at 40% 20%, rgba(124,58,237,0.18) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(6,182,212,0.12) 0px, transparent 50%), radial-gradient(at 0% 50%, rgba(139,92,246,0.10) 0px, transparent 50%)',
        // Shimmer for loading states
        'shimmer': 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 50%, transparent 100%)',
      },
      animation: {
        'pulse-slow':      'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-glow':      'pulseGlow 2s ease-in-out infinite',
        'slide-up':        'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-in-left':   'slideInLeft 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in':         'fadeIn 0.5s ease-out',
        'spin-slow':       'spin 8s linear infinite',
        'float':           'float 6s ease-in-out infinite',
        'shimmer':         'shimmer 2.5s infinite',
        'orbit':           'orbit 12s linear infinite',
        'dot-bounce':      'dotBounce 1.4s ease-in-out infinite',
        'glow-pulse':      'glowPulse 2s ease-in-out infinite',
        'border-spin':     'borderSpin 4s linear infinite',
      },
      keyframes: {
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInLeft: {
          '0%':   { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.4' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-12px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        orbit: {
          '0%':   { transform: 'rotate(0deg) translateX(60px) rotate(0deg)' },
          '100%': { transform: 'rotate(360deg) translateX(60px) rotate(-360deg)' },
        },
        dotBounce: {
          '0%, 80%, 100%': { transform: 'scale(0)', opacity: '0.3' },
          '40%':           { transform: 'scale(1)', opacity: '1' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(124,58,237,0.3)' },
          '50%':      { boxShadow: '0 0 40px rgba(124,58,237,0.6), 0 0 80px rgba(124,58,237,0.2)' },
        },
        borderSpin: {
          '0%':   { '--gradient-angle': '0deg' },
          '100%': { '--gradient-angle': '360deg' },
        },
      },
      boxShadow: {
        // Glass depth shadows
        'glass':      '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        'glass-lg':   '0 8px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.07)',
        'glass-xl':   '0 20px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)',
        // Glow effects
        'glow-violet':'0 0 30px rgba(124,58,237,0.35), 0 0 60px rgba(124,58,237,0.15)',
        'glow-cyan':  '0 0 20px rgba(6,182,212,0.30), 0 0 40px rgba(6,182,212,0.10)',
        'glow-sm':    '0 0 12px rgba(124,58,237,0.25)',
        // Aliases for legacy compat
        'glow-brand': '0 0 30px rgba(124,58,237,0.35), 0 0 60px rgba(124,58,237,0.15)',
        'card':       '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        'card-hover': '0 8px 48px rgba(0,0,0,0.5), 0 0 20px rgba(124,58,237,0.15)',
      },
      backdropBlur: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '40px',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
    },
  },
  plugins: [],
}
