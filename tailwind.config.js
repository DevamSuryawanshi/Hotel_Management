/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#FAF9F6',
        surface: '#FFFFFF',
        hairline: '#E5E2DC',
        ink: '#18181B',
        slate: {
          muted: '#52525B',
        },
        forest: {
          DEFAULT: '#1E3A3A',
          light: '#294F4F',
          dark: '#142828',
        },
        terracotta: {
          DEFAULT: '#B45309',
          hover: '#92400E',
          soft: '#FEF3C7',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
