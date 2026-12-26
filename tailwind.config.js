/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts,scss}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: 'rgb(var(--ts-canvas) / <alpha-value>)',
          card: 'rgb(var(--ts-canvas-card) / <alpha-value>)',
          surface: 'rgb(var(--ts-canvas-surface) / <alpha-value>)',
          subtle: 'rgb(var(--ts-canvas-subtle) / <alpha-value>)',
        },
        brand: {
          cyan: 'rgb(var(--ts-accent) / <alpha-value>)',
          blue: 'rgb(var(--ts-accent-2) / <alpha-value>)',
          indigo: '#3b82f6',
          emerald: '#10b981',
          coral: '#ff3366',
          amber: '#f59e0b',
        }
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgb(var(--ts-accent) / var(--ts-glow-alpha, 0.35))',
        'glow-blue': '0 0 20px rgb(var(--ts-accent-2) / var(--ts-glow-alpha, 0.35))',
        'glow-emerald': '0 0 20px rgba(16, 185, 129, 0.35)',
        'glow-coral': '0 0 20px rgba(255, 51, 102, 0.35)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-subtle': 'pulseSubtle 2.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        }
      }
    },
  },
  plugins: [],
}
