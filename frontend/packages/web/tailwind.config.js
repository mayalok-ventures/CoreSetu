/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Syne', 'Space Grotesk', 'system-ui', 'sans-serif'],
        body: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#f0fdfa',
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
        accent: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
        },
        surface: {
          DEFAULT: '#111827',
          50: '#fafaf9',
          100: '#f5f5f4',
          200: '#e7e5e4',
          raised: '#1C2333',
          dark: '#0A0F1E',
        },
        navy: {
          DEFAULT: '#0A0F1E',
          50: '#E8EAF0',
          100: '#C5C9D6',
          800: '#151B2E',
          900: '#0A0F1E',
        },
        electric: {
          DEFAULT: '#00C2FF',
          50: '#E6F9FF',
          100: '#B3EEFF',
          400: '#33CEFF',
          500: '#00C2FF',
          600: '#009ED4',
        },
        trustGold: {
          DEFAULT: '#F5A623',
          50: '#FEF5E6',
          400: '#F7B84D',
          500: '#F5A623',
        },
        text: {
          primary: '#F9FAFB',
          muted: '#6B7280',
        }
      },
      animation: {
        'shimmer': 'shimmer 1.5s ease-in-out infinite',
        'apex-pulse': 'apex-pulse 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-right': 'slideRight 0.3s ease-out',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'apex-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-100%)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
};
