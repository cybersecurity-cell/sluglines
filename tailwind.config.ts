import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
        hov: {
          green: '#16a34a',
          light: '#dcfce7',
        }
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      // One step up from Tailwind's own sizes (D-141). Most text on the site is
      // `text-sm` or `text-xs`, which at 14px and 12px read as squeezed.
      fontSize: {
        xs: ['0.9375rem', { lineHeight: '1.35rem' }],
        sm: ['1.0625rem', { lineHeight: '1.55rem' }],
        base: ['1.125rem', { lineHeight: '1.7rem' }],
        lg: ['1.25rem', { lineHeight: '1.85rem' }],
      },
    },
  },
  plugins: [],
}
export default config
