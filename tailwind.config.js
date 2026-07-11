/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        whatsapp: {
          green: '#25D366',
          darkGreen: '#128C7E',
          teal: '#00A884',
          bgDark: '#111B21',
          cardDark: '#202C33',
          borderDark: '#2A3942',
          inputDark: '#2A3942',
          textSubtle: '#8696A0'
        },
        ai: {
          blue: '#007AFF',
          cyan: '#00E5FF',
          glow: 'rgba(0, 229, 255, 0.15)'
        }
      },
      animation: {
        'pulse-fast': 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
      },
      keyframes: {
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(0, 229, 255, 0.2)' },
          '50%': { boxShadow: '0 0 25px rgba(0, 229, 255, 0.45)' },
        }
      }
    },
  },
  plugins: [],
}
