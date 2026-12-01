/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#24483d',
        mint: '#dcece3',
        cream: '#f5f7f4',
        ink: '#1f2d28'
      },
      boxShadow: {
        soft: '0 18px 50px rgba(35, 63, 52, .08)'
      }
    }
  },
  plugins: []
}