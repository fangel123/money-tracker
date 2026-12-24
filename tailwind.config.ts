/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        // Layar pendek (laptop kecil, jendela browser rendah)
        short: { raw: "(max-height: 760px)" },
      },
      colors: {
        border: "rgb(var(--border) / <alpha-value>)",
        input: "rgb(var(--input) / <alpha-value>)",
        ring: "rgb(var(--ring) / <alpha-value>)",
        background: "rgb(var(--background) / <alpha-value>)",
        foreground: "rgb(var(--foreground) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--primary) / <alpha-value>)",
          foreground: "rgb(var(--primary-foreground) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary) / <alpha-value>)",
          foreground: "rgb(var(--secondary-foreground) / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "rgb(var(--destructive) / <alpha-value>)",
          foreground: "rgb(var(--destructive-foreground) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "rgb(var(--muted) / <alpha-value>)",
          foreground: "rgb(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          foreground: "rgb(var(--accent-foreground) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "rgb(var(--popover) / <alpha-value>)",
          foreground: "rgb(var(--popover-foreground) / <alpha-value>)",
        },
        card: {
          DEFAULT: "rgb(var(--card) / <alpha-value>)",
          foreground: "rgb(var(--card-foreground) / <alpha-value>)",
        },
        line: "rgb(var(--line) / <alpha-value>)",
        divider: "rgb(var(--divider) / <alpha-value>)",
        income: "rgb(var(--income) / <alpha-value>)",
        expense: "rgb(var(--expense) / <alpha-value>)",
        ink: "#1e1b18",
        cream: "#fff4de",
        cartoon: {
          lime: "#c8f031",
          pink: "#ff9ebb",
          mint: "#9be7c4",
          sky: "#8fd3ff",
          yellow: "#ffd447",
          lilac: "#c9b6ff",
          orange: "#ffb86b",
          red: "#ff5c7a",
          sand: "#e4d6bc",
        },
      },
      borderWidth: {
        "2.5": "2.5px",
        "3": "3px",
      },
      boxShadow: {
        "cartoon-sm": "3px 3px 0 0 rgb(var(--line))",
        cartoon: "4px 4px 0 0 rgb(var(--line))",
        "cartoon-lg": "6px 6px 0 0 rgb(var(--line))",
      },
      borderRadius: {
        "4xl": "2rem",
        cartoon: "26px",
        "3xl": "1.5rem",
        "2xl": "1rem",
        xl: "0.75rem",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ["var(--font-nunito)", "system-ui", "sans-serif"],
        display: ["var(--font-fredoka)", "var(--font-nunito)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-out": {
          from: { opacity: "1" },
          to: { opacity: "0" },
        },
        "slide-in-from-top": {
          from: { transform: "translateY(-100%)" },
          to: { transform: "translateY(0)" },
        },
        "slide-in-from-bottom": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        "slide-in-from-left": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(0)" },
        },
        "slide-in-from-right": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        // Maskot Koin
        "koin-bob": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8%)" } },
        "koin-shake": { "0%, 100%": { transform: "translateX(0)" }, "25%": { transform: "translateX(-3%)" }, "75%": { transform: "translateX(3%)" } },
        "koin-breathe": { "0%, 100%": { transform: "scale(1, 1)" }, "50%": { transform: "scale(1.04, 0.97)" } },
        "koin-hop": {
          "0%, 100%": { transform: "translateY(0) scale(1, 1)" },
          "10%": { transform: "translateY(0) scale(1.12, 0.86)" },
          "40%": { transform: "translateY(-30%) scale(0.92, 1.1)" },
          "70%": { transform: "translateY(0) scale(1.1, 0.9)" },
        },
        "koin-jump": {
          "0%": { transform: "translateY(0) scale(1, 1)" },
          "15%": { transform: "translateY(0) scale(1.15, 0.82)" },
          "45%": { transform: "translateY(-30%) scale(0.9, 1.12)" },
          "80%": { transform: "translateY(0) scale(1.12, 0.88)" },
          "100%": { transform: "translateY(0) scale(1, 1)" },
        },
        "koin-blink": { "0%, 92%, 100%": { transform: "scaleY(1)" }, "95%": { transform: "scaleY(0.1)" } },
        "koin-drip": { from: { transform: "translateY(-4px)", opacity: "1" }, to: { transform: "translateY(10px)", opacity: "0" } },
        "koin-zzz": { from: { transform: "translate(0, 0)", opacity: "1" }, to: { transform: "translate(14px, -30px)", opacity: "0" } },
        "koin-pop": { from: { transform: "scale(0.6)", opacity: "0" }, to: { transform: "scale(1)", opacity: "1" } },
        "koin-fly": {
          "0%": { transform: "translate(0, 0) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translate(-90px, -50px) rotate(-540deg)", opacity: "0" },
        },
        "koin-rain": {
          "0%": { transform: "translateY(-140px)", opacity: "0" },
          "15%": { opacity: "1" },
          "85%": { opacity: "1" },
          "100%": { transform: "translateY(0)", opacity: "0" },
        },
        "koin-wobble": { "0%, 100%": { transform: "rotate(0deg)" }, "25%": { transform: "rotate(-5deg)" }, "75%": { transform: "rotate(5deg)" } },
        "koin-page": { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.2s ease-out",
        "fade-out": "fade-out 0.2s ease-out",
        "slide-in-from-top": "slide-in-from-top 0.3s ease-out",
        "slide-in-from-bottom": "slide-in-from-bottom 0.3s ease-out",
        "slide-in-from-left": "slide-in-from-left 0.3s ease-out",
        "slide-in-from-right": "slide-in-from-right 0.3s ease-out",
        "koin-bob": "koin-bob 2.4s ease-in-out infinite",
        "koin-shake": "koin-shake 0.5s ease-in-out infinite",
        "koin-breathe": "koin-breathe 3s ease-in-out infinite",
        "koin-hop": "koin-hop 1s ease-in-out infinite",
        "koin-jump": "koin-jump 0.8s ease-out both",
        "koin-blink": "koin-blink 4s infinite",
        "koin-drip": "koin-drip 1.4s ease-in infinite",
        "koin-zzz": "koin-zzz 2.4s ease-out infinite",
        "koin-pop": "koin-pop 0.35s cubic-bezier(0.2, 1.6, 0.4, 1) both",
        "koin-spin": "spin 14s linear infinite",
        "koin-fly": "koin-fly 0.9s cubic-bezier(0.2, 0.7, 0.4, 1) both",
        "koin-rain": "koin-rain 0.8s ease-in both",
        "koin-wobble": "koin-wobble 0.45s ease-in-out",
        // backwards (bukan both): setelah selesai tidak menyisakan transform, supaya elemen fixed di halaman tetap menempel ke layar
        "koin-page": "koin-page 0.35s ease-out backwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};