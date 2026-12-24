import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-plus-jakarta)",
          "var(--font-noto-myanmar)",
          "system-ui",
          "sans-serif",
        ],
        myanmar: [
          "var(--font-noto-myanmar)",
          "var(--font-plus-jakarta)",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          primary: "var(--brand-primary)",
          accent: "var(--brand-accent)",
          highlight: "var(--brand-highlight)",
          slate: "var(--brand-slate)",
          cream: "var(--brand-cream)",
        },
        surface: {
          DEFAULT: "var(--surface)",
          elevated: "var(--surface-elevated)",
          muted: "var(--surface-muted)",
        },
        border: "var(--border-subtle)",
        foreground: {
          DEFAULT: "var(--foreground)",
          muted: "var(--foreground-muted)",
        },
        skill: {
          foundation: "var(--skill-foundation)",
          listening: "var(--skill-listening)",
          speaking: "var(--skill-speaking)",
          reading: "var(--skill-reading)",
          writing: "var(--skill-writing)",
          "boss-quiz": "var(--skill-boss-quiz)",
        },
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        glass: "0 8px 32px -8px rgba(26, 46, 53, 0.08)",
        "glass-dark": "0 8px 32px -8px rgba(0, 0, 0, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
