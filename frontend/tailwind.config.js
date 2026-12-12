export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    fontFamily: { sans: ['Manrope', 'Noto Sans Kannada', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'] },
    colors: { navy: '#0A1F44', royal: '#2150E8', gold: '#F2B01E', app: 'var(--bg)', card: 'var(--card)', ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)' },
  } },
};
