/** @type {import('tailwindcss').Config} */
import plugin from "tailwindcss/plugin";

/*
 * "Nebula" theme: electric violet primary, cyan and hot-pink accents on a deep-space background.
 *
 * Every colour scale is a CSS variable, so the whole app switches between dark (default) and light
 * by toggling the `dark` class on <html>. Neutral and tinted scales are mirrored in dark mode
 * (50 becomes the darkest tint, 900 the lightest), so a class such as `bg-brand-50 text-brand-700`
 * reads correctly in both themes without `dark:` variants everywhere.
 *
 * Legacy scale names (coral, sand, slate...) are aliases of the new ones so existing utility
 * classes pick up the theme.
 */

const SCALE_STEPS = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

const light = {
  // cool neutral with a hint of indigo: text, borders, quiet surfaces
  neutral: ["#F7F7FC", "#EFEFF8", "#E0E0F0", "#C8C8E0", "#9A9BBF", "#6E6F96", "#53547A", "#3D3E60", "#272844", "#17182D", "#0B0C1A"],
  // electric violet: the brand colour (actions, selection, highlights)
  brand: ["#F4F1FF", "#EAE4FF", "#D6CCFF", "#B8A6FF", "#9A7FFF", "#7C5CFF", "#6A3FF5", "#5A2FD9", "#4A27B0", "#3C228A", "#24134F"],
  cyan: ["#ECFEFF", "#CFFAFE", "#A5F3FC", "#67E8F9", "#22D3EE", "#06B6D4", "#0891B2", "#0E7490", "#155E75", "#164E63", "#083344"],
  pink: ["#FDF2F8", "#FCE7F3", "#FBCFE8", "#F9A8D4", "#F472B6", "#EC4899", "#DB2777", "#BE185D", "#9D174D", "#831843", "#500724"],
  success: ["#ECFDF5", "#D1FAE5", "#A7F3D0", "#6EE7B7", "#34D399", "#10B981", "#059669", "#047857", "#065F46", "#064E3B", "#022C22"],
  warning: ["#FFFBEB", "#FEF3C7", "#FDE68A", "#FCD34D", "#FBBF24", "#F59E0B", "#D97706", "#B45309", "#92400E", "#78350F", "#451A03"],
  danger: ["#FFF1F2", "#FFE4E6", "#FECDD3", "#FDA4AF", "#FB7185", "#F43F5E", "#E11D48", "#BE123C", "#9F1239", "#881337", "#4C0519"],
};

// Dark mode: mirrored tints that sit on a #06061A background. Mid steps stay vivid (neon).
const dark = {
  neutral: ["#0D0E22", "#14152E", "#1E2042", "#2B2D58", "#474A7C", "#7477A3", "#A2A4C8", "#C5C7E2", "#DFE0F2", "#EEEFFA", "#F8F8FE"],
  brand: ["#17123A", "#211955", "#2E2280", "#4835C2", "#7259F5", "#8B6DFF", "#A48BFF", "#BDA9FF", "#D4C7FF", "#E8E1FF", "#F5F1FF"],
  cyan: ["#06222B", "#0A3340", "#0E4C5E", "#13708A", "#1BA3C2", "#22D3EE", "#5EE3F5", "#8CEDF9", "#B6F5FC", "#DAFBFE", "#F0FEFF"],
  pink: ["#2A0B1F", "#3D1030", "#5E1A49", "#8F2770", "#D0459F", "#F472B6", "#F796C8", "#F9B5D8", "#FBD2E7", "#FDE8F3", "#FFF5FA"],
  success: ["#062019", "#0A2F25", "#0F4A39", "#166B52", "#22A57C", "#34D399", "#6EE7B7", "#9BF0CD", "#C2F7E1", "#E1FBF0", "#F2FEF8"],
  warning: ["#241804", "#352407", "#55390B", "#7E5511", "#C2861C", "#FBBF24", "#FCD34D", "#FDE08A", "#FEECB7", "#FFF6DB", "#FFFBEF"],
  danger: ["#2A0A12", "#3D0F1A", "#5E1728", "#8E2239", "#D23A59", "#FB7185", "#FD97A6", "#FEB7C2", "#FFD3DA", "#FFE9EC", "#FFF5F6"],
};

// "Night" stays dark in both themes: chips, code blocks and the dark button.
const night = ["#F1F0FA", "#E2E0F2", "#C4C1E2", "#9894C4", "#6C67A0", "#4A4580", "#332F63", "#26234D", "#1C1A3D", "#141230", "#0B0A1F"];

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  const number = parseInt(value, 16);
  return `${(number >> 16) & 255} ${(number >> 8) & 255} ${number & 255}`;
}

function scaleVars(name, colours) {
  const vars = {};
  colours.forEach((colour, index) => {
    vars[`--c-${name}-${SCALE_STEPS[index]}`] = hexToRgb(colour);
  });
  return vars;
}

function themeVars(palette, surfaces) {
  let vars = { ...surfaces };
  for (const [name, colours] of Object.entries(palette)) {
    vars = { ...vars, ...scaleVars(name, colours) };
  }
  return vars;
}

function scale(name) {
  const result = {};
  for (const step of SCALE_STEPS) {
    result[step] = `rgb(var(--c-${name}-${step}) / <alpha-value>)`;
  }
  return result;
}

const nightScale = {};
night.forEach((colour, index) => {
  nightScale[SCALE_STEPS[index]] = colour;
});

const neutral = scale("neutral");
const brand = scale("brand");
const cyan = scale("cyan");
const pink = scale("pink");
const success = scale("success");
const warning = scale("warning");
const danger = scale("danger");

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // semantic names
        neutral,
        brand,
        cyan,
        pink,
        success,
        warning,
        danger,
        night: nightScale,
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        canvas: "rgb(var(--c-canvas) / <alpha-value>)",
        // aliases kept so existing class names follow the theme
        slate: neutral,
        sand: neutral,
        coral: brand,
        teal: cyan,
        sky: cyan,
        gold: warning,
        amber: warning,
        emerald: success,
        rose: danger,
        indigo: brand,
        ink: nightScale,
        snow: "rgb(var(--c-surface) / <alpha-value>)",
        mist: cyan[200],
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Space Grotesk", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 2px rgb(var(--c-shadow) / 0.06), 0 6px 20px -8px rgb(var(--c-shadow) / 0.18)",
        lift: "0 2px 6px rgb(var(--c-shadow) / 0.08), 0 24px 48px -18px rgb(var(--c-shadow) / 0.45)",
        glow: "0 0 0 1px rgb(var(--c-brand-500) / 0.35), 0 10px 32px -8px rgb(var(--c-brand-500) / 0.65)",
        "glow-cyan": "0 0 0 1px rgb(var(--c-cyan-500) / 0.35), 0 10px 32px -8px rgb(var(--c-cyan-500) / 0.6)",
        "glow-pink": "0 0 0 1px rgb(var(--c-pink-500) / 0.35), 0 10px 32px -8px rgb(var(--c-pink-500) / 0.6)",
      },
      backgroundImage: {
        "neon-gradient": "linear-gradient(110deg, #7C5CFF 0%, #22D3EE 50%, #F472B6 100%)",
        "brand-gradient": "linear-gradient(120deg, #7C5CFF 0%, #A855F7 45%, #EC4899 100%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        float: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        "needle-seek": {
          "0%": { transform: "rotate(-40deg)" },
          "30%": { transform: "rotate(65deg)" },
          "55%": { transform: "rotate(10deg)" },
          "75%": { transform: "rotate(38deg)" },
          "100%": { transform: "rotate(-40deg)" },
        },
        "spin-slow": { "0%": { transform: "rotate(0deg)" }, "100%": { transform: "rotate(360deg)" } },
        "pulse-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.7" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        "gradient-pan": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "dot-bounce": {
          "0%, 80%, 100%": { transform: "translateY(0)", opacity: "0.4" },
          "40%": { transform: "translateY(-5px)", opacity: "1" },
        },
        aurora: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "33%": { transform: "translate3d(6%, -4%, 0) scale(1.08)" },
          "66%": { transform: "translate3d(-5%, 5%, 0) scale(0.96)" },
        },
        scan: { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(100%)" } },
        blink: { "0%, 49%": { opacity: "1" }, "50%, 100%": { opacity: "0" } },
      },
      animation: {
        "fade-up": "fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) backwards",
        "fade-in": "fade-in 0.4s ease-out backwards",
        shimmer: "shimmer 1.6s linear infinite",
        float: "float 6s ease-in-out infinite",
        "needle-seek": "needle-seek 2.4s cubic-bezier(0.45, 0, 0.25, 1) infinite",
        "spin-slow": "spin-slow 18s linear infinite",
        "pulse-ring": "pulse-ring 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite",
        marquee: "marquee 38s linear infinite",
        "gradient-pan": "gradient-pan 8s ease infinite",
        "dot-bounce": "dot-bounce 1.2s ease-in-out infinite",
        aurora: "aurora 22s ease-in-out infinite",
        scan: "scan 3.5s linear infinite",
        blink: "blink 1s step-end infinite",
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": themeVars(light, { "--c-surface": "255 255 255", "--c-canvas": "247 247 252", "--c-shadow": "23 24 45" }),
        ":root.dark": themeVars(dark, { "--c-surface": "17 18 42", "--c-canvas": "6 6 26", "--c-shadow": "0 0 0" }),
      });
    }),
  ],
};
