/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    // BMW-inspired: zero border-radius, extreme weight contrasts
    borderRadius: {
      none: '0px',
      DEFAULT: '0px',
      sm: '0px',
      md: '0px',
      lg: '0px',
      xl: '0px',
      '2xl': '0px',
      full: '9999px', // only for status dot pills
    },
    extend: {
      colors: {
        brand: '#FF5722',
        brandDark: '#E64A19',
        ink: '#262626',       // BMW near-black — primary dark surface
        inkLight: '#3a3a3a',  // slightly lighter dark
        steel: '#757575',     // BMW meta gray — secondary text
        silver: '#bbbbbb',    // BMW silver — muted
        border: '#e5e5e5',
        surface: '#ffffff',
        bg: '#f8f8f8',
      },
      fontFamily: {
        sans: ['Inter', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      fontWeight: {
        display: '300',
        nav: '900',
      },
      lineHeight: {
        tight: '1.15',
        display: '1.30',
      },
      letterSpacing: {
        display: '0.12em',
        wide: '0.08em',
        nav: '0.05em',
      },
      boxShadow: {
        // BMW uses virtually no shadows — depth from dark/light contrast
        none: 'none',
        subtle: '0 1px 3px rgba(0,0,0,0.06)',
        // Only used for floating elements like modals
        float: '0 8px 32px rgba(0,0,0,0.18)',
      },
      screens: {
        xs: '375px',
      },
    },
  },
  plugins: [],
}
