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
        // Koin Quest: tinta = garis luar sprite, cream = teks terang di layar malam
        ink: "#0b0c1f",
        cream: "#f2f0ff",
        segment: "rgb(var(--segment) / <alpha-value>)",
        // Warna label & angka penting yang tetap terbaca di mode siang dan malam
        gold: "rgb(var(--gold) / <alpha-value>)",
        signal: "rgb(var(--signal) / <alpha-value>)",
        // Kotak dialog Koin: krem di mode malam, tinta di mode siang
        bubble: {
          DEFAULT: "rgb(var(--bubble) / <alpha-value>)",
          foreground: "rgb(var(--bubble-foreground) / <alpha-value>)",
        },
        cartoon: {
          lime: "#5ce07a",
          pink: "#ff6fa1",
          mint: "#7ef0c8",
          sky: "#5ad1ff",
          yellow: "#ffd23f",
          lilac: "#b49cff",
          orange: "#ff9f43",
          red: "#ff4f6d",
          sand: "#c9c3ef",
        },
      },
      // VT323 terlihat lebih kecil dari font biasa, jadi skala ukurannya digeser naik
      fontSize: {
        xs: ["18px", "1.15"],
        sm: ["20px", "1.15"],
        base: ["22px", "1.15"],
        lg: ["24px", "1.1"],
        xl: ["26px", "1.1"],
        "2xl": ["30px", "1"],
        "3xl": ["34px", "1"],
        "4xl": ["40px", "1"],
      },
      // Bingkai piksel: bayangan keras di empat sisi, jadi keempat pojoknya kosong (sudut bertangga).
      // Digambar di luar kotak: sisakan jarak 4px dan jangan taruh di dalam wadah overflow-hidden yang mepet.
      // Daftar nama ini juga didaftarkan di cn() (src/lib/utils.ts) supaya saling menimpa dengan benar.
      boxShadow: {
        frame: "4px 0 0 rgb(var(--line)), -4px 0 0 rgb(var(--line)), 0 4px 0 rgb(var(--line)), 0 -4px 0 rgb(var(--line))",
        "frame-sm": "3px 0 0 rgb(var(--line)), -3px 0 0 rgb(var(--line)), 0 3px 0 rgb(var(--line)), 0 -3px 0 rgb(var(--line))",
        hud: "4px 0 0 rgb(var(--line)), -4px 0 0 rgb(var(--line)), 0 4px 0 rgb(var(--line)), 0 -4px 0 rgb(var(--line)), 8px 8px 0 rgb(var(--drop))",
        // Kolom isian terminal: garis 2px di dalam kotak
        field: "inset 0 0 0 2px #5ad1ff",
        "field-focus": "inset 0 0 0 2px #ffd23f",
        "field-error": "inset 0 0 0 2px #ff6fa1",
        // Tombol: tebal 4px di bawah, hilang saat ditekan
        "press-green": "0 4px 0 #2f9a4a",
        "press-yellow": "0 4px 0 #b8901a",
        "press-pink": "0 4px 0 #a83a66",
        "press-dark": "0 4px 0 rgb(var(--press))",
      },
      borderRadius: { DEFAULT: "0px", "3xl": "0px", "2xl": "0px", xl: "0px", lg: "0px", md: "0px", sm: "0px" },
      fontFamily: {
        sans: ["var(--font-terminal)", "ui-monospace", "monospace"],
        mono: ["var(--font-terminal)", "ui-monospace", "monospace"],
        pixel: ["var(--font-pixel)", "var(--font-terminal)", "monospace"],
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
        // Koin Quest: gerak "patah-patah" seperti sprite 8-bit (lompat antar posisi, tanpa luncuran)
        "koin-bob": { "0%, 49%": { transform: "translateY(0)" }, "50%, 100%": { transform: "translateY(-8.5%)" } },
        "koin-shake": { "0%, 24%, 50%, 74%": { transform: "translateX(0)" }, "25%, 49%": { transform: "translateX(-6.25%)" }, "75%, 100%": { transform: "translateX(6.25%)" } },
        "koin-breathe": { "0%, 59%": { transform: "translateY(0)" }, "60%, 100%": { transform: "translateY(6.25%)" } },
        "koin-hop": {
          "0%, 19%, 80%, 100%": { transform: "translateY(0)" },
          "20%, 34%, 65%, 79%": { transform: "translateY(-12.5%)" },
          "35%, 64%": { transform: "translateY(-25%)" },
        },
        "koin-jump": {
          "0%, 14%, 86%, 100%": { transform: "translateY(0)" },
          "15%, 29%, 71%, 85%": { transform: "translateY(-12.5%)" },
          "30%, 70%": { transform: "translateY(-25%)" },
        },
        "koin-blink": { "0%, 91%, 97%, 100%": { opacity: "1" }, "92%, 96%": { opacity: "0" } },
        "koin-blink-shut": { "0%, 91%, 97%, 100%": { opacity: "0" }, "92%, 96%": { opacity: "1" } },
        "koin-drip": { from: { transform: "translateY(0)", opacity: "1" }, to: { transform: "translateY(4px)", opacity: "0" } },
        "koin-zzz": { from: { transform: "translate(0, 0)", opacity: "1" }, to: { transform: "translate(3px, -6px)", opacity: "0" } },
        "koin-sparkle": { "0%, 49%": { opacity: "1" }, "50%, 100%": { opacity: "0" } },
        "koin-pop": { from: { transform: "scale(0.6)", opacity: "0" }, to: { transform: "scale(1)", opacity: "1" } },
        "koin-page": { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "koin-cursor": { "0%, 49%": { opacity: "1" }, "50%, 100%": { opacity: "0" } },
        "koin-flash": { "0%, 49%": { opacity: "1" }, "50%, 100%": { opacity: "0.35" } },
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
        "koin-bob": "koin-bob 1s linear infinite",
        "koin-shake": "koin-shake 0.4s linear infinite",
        "koin-breathe": "koin-breathe 2.4s linear infinite",
        "koin-hop": "koin-hop 0.9s linear infinite",
        "koin-jump": "koin-jump 0.6s linear both",
        "koin-blink": "koin-blink 4s linear infinite",
        "koin-blink-shut": "koin-blink-shut 4s linear infinite",
        "koin-drip": "koin-drip 1.2s steps(4) infinite",
        "koin-zzz": "koin-zzz 2.4s steps(6) infinite",
        "koin-sparkle": "koin-sparkle 0.6s linear infinite",
        "koin-pop": "koin-pop 0.25s steps(3) both",
        "koin-cursor": "koin-cursor 1s linear infinite",
        "koin-flash": "koin-flash 1s linear infinite",
        // backwards (bukan both): setelah selesai tidak menyisakan transform, supaya elemen fixed di halaman tetap menempel ke layar
        "koin-page": "koin-page 0.3s steps(3) backwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};