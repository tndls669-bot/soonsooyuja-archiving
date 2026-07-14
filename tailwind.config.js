/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          yellow: '#FCD34D', // 유자 옐로우
          gold: '#D97706',
          green: '#10B981', // 친환경 그린
          darkgreen: '#065F46',
          slate: '#0F172A',
        },
        toss: {
          bg: '#F2F4F6',
          blue: '#3182F6',
          'blue-light': '#E8F3FF',
          'text-main': '#191F28',
          'text-sub': '#4E5968',
          border: '#E5E8EB',
        }
      },
      fontFamily: {
        sans: ['var(--font-outfit)', 'var(--font-noto-sans-kr)', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
