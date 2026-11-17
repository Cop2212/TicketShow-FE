/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts,scss}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#070a12',
          card: '#0c1322',
          surface: '#111b2e',
          subtle: '#18243b',
        },
        brand: {
          cyan: '#00f0ff',
          blue: '#0284c7',
          indigo: '#3b82f6',
          emerald: '#10b981',
          coral: '#ff3366',
          amber: '#f59e0b',
        }
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.35)',
        'glow-blue': '0 0 20px rgba(2, 132, 199, 0.35)',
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
