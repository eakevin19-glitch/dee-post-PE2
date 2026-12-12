/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070913',
          900: '#0B0F1F',
          850: '#10162B',
          800: '#151C38',
          700: '#1E274B',
        },
        violet: {
          550: '#7C3AED',
          650: '#6D28D9',
        }
      },
      boxShadow: {
        'glow-violet': '0 0 28px -6px rgba(139, 92, 246, 0.45)',
        'card': '0 10px 30px -10px rgba(3, 5, 16, 0.7)',
      }
    },
  },
  plugins: [],
};
