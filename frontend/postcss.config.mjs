const config = {
  plugins: {
    // Tailwind v4 CSS-first setup (assumption — confirm version when deps are installed;
    // if Tailwind v3 is chosen, switch to { tailwindcss: {}, autoprefixer: {} } and
    // add tailwind.config.ts instead).
    '@tailwindcss/postcss': {},
  },
};

export default config;
