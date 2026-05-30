/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: '#0a0f1a', 2: '#111827', 3: '#1a2235' },
        card: { DEFAULT: '#1e2d42', 2: '#243352' },
        border: '#2a3f5a',
        accent: { DEFAULT: '#00d4aa', 2: '#0099ff' },
        danger: '#ff4757',
        warn: '#ffa502',
        success: '#2ed573',
        'text-muted': '#8fafc7',
        'text-dim': '#5a7a9a',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2: '1rem', xl3: '1.25rem' },
    },
  },
  plugins: [],
};
