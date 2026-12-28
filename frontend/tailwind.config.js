const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // Values live in src/index.css, once for light and once for dark
      colors: {
        page: token('page'), surface: token('surface'), sunken: token('sunken'), line: token('line'),
        ink: token('ink'), muted: token('muted'), accent: token('accent'), 'accent-soft': token('accent-soft'),
        'on-accent': token('on-accent'), series: token('series'),
        flag: token('flag'), 'flag-soft': token('flag-soft'), warn: token('warn'), 'warn-soft': token('warn-soft'),
        hero: token('hero'), 'hero-ink': token('hero-ink'), 'hero-muted': token('hero-muted'), 'hero-line': token('hero-line'),
        good: token('good'), 'good-soft': token('good-soft'),
      },
      fontFamily: { sans: ['Public Sans', 'system-ui', 'Segoe UI', 'sans-serif'] },
    },
  },
  plugins: [],
};
