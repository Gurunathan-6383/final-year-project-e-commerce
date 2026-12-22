/** @type {import('tailwindcss').Config} */
// Tailwind v4 resolves the design tokens in src/index.css (@theme).
// This config is kept in sync for tooling that still reads it.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f6f7f9',
          100: '#eceef2',
          200: '#d9dde4',
          300: '#b8c0cc',
          400: '#8794a5',
          500: '#5d6b7d',
          600: '#3d4a5c',
          700: '#2b3543',
          800: '#202935',
          900: '#161d27',
          950: '#0d121a',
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
          800: '#9a3412',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
