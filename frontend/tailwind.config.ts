/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        shizuku: {
          pink:       '#e879f9',
          'pink-light': '#f0abfc',
          'pink-pale':  '#fdf4ff',
          'pink-soft':  '#fae8ff',
          rose:       '#f43f5e',
          purple:     '#7c3aed',
          'purple-light': '#e9d5ff',
          lavender:   '#ede9fe',
          ink:        '#1e0a3c',
          'ink-mid':  '#6b5b7a',
          'ink-light':'#a895b8',
          bg:         '#fdf4ff',
          surface:    '#ffffff',
          border:     '#ede9fe',
          'border-strong': '#d8b4fe',
          glass:      'rgba(255,255,255,0.75)',
          dark:       '#0f0a1e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Nunito', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'page-gradient': 'linear-gradient(160deg, #fdf4ff 0%, #fae8ff 38%, #f5f3ff 100%)',
        'pink-gradient': 'linear-gradient(135deg, #e879f9 0%, #a855f7 100%)',
        'soft-gradient': 'linear-gradient(135deg, #fdf4ff 0%, #ede9fe 100%)',
      },
      boxShadow: {
        'card':   '0 2px 12px rgba(139,92,246,0.07)',
        'card-hover': '0 8px 28px rgba(232,121,249,0.12)',
        'pink':   '0 4px 16px rgba(232,121,249,0.28)',
        'pink-sm':'0 2px 8px rgba(232,121,249,0.2)',
        'glass':  '0 4px 20px rgba(139,92,246,0.08)',
      },
    },
  },
  plugins: [],
};
