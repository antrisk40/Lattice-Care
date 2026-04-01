/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary:  { DEFAULT: '#2447d6', light: '#e8eefc' },
        danger:   { DEFAULT: '#b00020', light: '#ffe7eb' },
        green:    { DEFAULT: '#15803d', light: '#dcfce7' },
        gray:     { DEFAULT: '#5a6478', light: '#f4f6fb' },
        surface:  '#ffffff',
        border:   '#dde3f0',
        bg:       '#f0f2f8',
        text:     '#1a2035',
        muted:    '#6b7280',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Arial', 'Helvetica Neue', 'sans-serif'],
      },
      borderRadius: { DEFAULT: '10px' },
      boxShadow:    { DEFAULT: '0 2px 8px rgba(0,0,0,0.06)' },
    },
  },
  plugins: [],
};
