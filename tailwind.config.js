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
        bg: {
          primary: '#1B1B1B',
          secondary: '#242424',
          tertiary: '#2D2D2D',
          hover: '#333333',
          card: '#222222',
        },
        border: {
          subtle: '#2E2E2E',
          strong: '#404040',
          focus: '#555555',
        },
        fg: {
          primary: '#F3F3F3',
          secondary: '#A3A3A3',
          muted: '#737373',
          dim: '#525252',
        },
        accent: {
          DEFAULT: 'var(--color-accent, #F59E0B)',
          hover: 'var(--color-accent-hover, #D97706)',
          light: 'var(--color-accent-light, rgba(245, 158, 11, 0.15))',
        },
        commander: {
          green: '#10B981',
          amber: '#F59E0B',
          red: '#EF4444',
          blue: '#3B82F6',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Geist', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      screens: {
        'xs': '360px',
      }
    },
  },
  plugins: [],
}
