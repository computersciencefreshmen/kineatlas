/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'system-ui',
          'sans-serif',
        ],
        serif: ['"Newsreader"', '"Songti SC"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        crimson: {
          DEFAULT: '#BB4D4D',
          hover: '#A33D3D',
          soft: '#F9ECEC',
        },
        origin: {
          DEFAULT: '#2E66B8',
          soft: '#EAF1FB',
        },
        insertion: {
          DEFAULT: '#2E8B57',
          soft: '#EAF6EF',
        },
        tendon: {
          DEFAULT: '#C99A49',
          soft: '#FBF4E6',
        },
        ink: {
          primary: '#211D1B',
          secondary: '#5E5853',
          muted: '#8E8781',
        },
        paper: {
          DEFAULT: '#FFFFFF',
          header: '#F8F7F6',
          warm: '#F7F2EF',
          cool: '#EFF2F3',
          dark: '#1F1B18',
          hairline: '#E7E1DD',
        },
      },
    },
  },
  plugins: [],
};
