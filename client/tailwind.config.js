/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        swiggy: {
          orange: '#FC8019',
          deep: '#E85D04',
          cream: '#FFF8F1',
          charcoal: '#202020',
          dark: '#101010',
          grey: '#737373',
          green: '#16845B',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
