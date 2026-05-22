/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        soil: '#8a5a2b',
        clay: '#c9823a',
        leaf: '#2f7d4e',
        forest: '#173b2f',
        mint: '#dceee5',
        skysoft: '#e8f3f5',
        paper: '#faf8f1'
      }
    }
  },
  plugins: []
};
