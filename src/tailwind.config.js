/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        heroes: {
          green: '#047050',
          light: '#E6F0EC',
          dark: '#02422F'
        }
      }
    },
  },
  plugins: [],
}