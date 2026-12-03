import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1440px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Fraunces"', '"Playfair Display"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'Consolas', 'monospace'],
      },
      fontSize: {
        'hero': ['2.25rem', { lineHeight: '1.15', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display': ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.025em', fontWeight: '650' }],
        'title': ['1.375rem', { lineHeight: '1.3', letterSpacing: '-0.02em', fontWeight: '600' }],
        'subtitle': ['1.125rem', { lineHeight: '1.45', letterSpacing: '-0.015em', fontWeight: '600' }],
        'body-lg': ['1rem', { lineHeight: '1.7' }],
        'body': ['0.9375rem', { lineHeight: '1.6' }],
        'body-sm': ['0.8125rem', { lineHeight: '1.5' }],
        'stat-value': ['1.875rem', { lineHeight: '1.1', fontWeight: '700' }],
        'label': ['0.75rem', { lineHeight: '1', fontWeight: '600', letterSpacing: '0.06em' }],
      },
      colors: {
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        ring: "hsl(var(--ring) / <alpha-value>)",
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary) / <alpha-value>)",
          foreground: "hsl(var(--secondary-foreground) / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "hsl(var(--accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground) / <alpha-value>)",
          light: "var(--color-accent-light)",
          subtle: "var(--color-accent-subtle)",
        },
        brand: {
          DEFAULT: "hsl(var(--brand) / <alpha-value>)",
          light: "hsl(var(--brand-light) / <alpha-value>)",
          dark: "hsl(var(--brand-dark) / <alpha-value>)",
        },
        text: {
          primary: "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
        },
        surface: "var(--color-surface)",
        bg: "var(--color-bg)",
        popover: {
          DEFAULT: "hsl(var(--popover) / <alpha-value>)",
          foreground: "hsl(var(--popover-foreground) / <alpha-value>)",
        },
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground) / <alpha-value>)",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background, 0 0% 100%) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-foreground, 0 0% 9%) / <alpha-value>)",
          primary: "hsl(var(--sidebar-primary, 0 0% 9%) / <alpha-value>)",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground, 0 0% 100%) / <alpha-value>)",
          accent: "hsl(var(--sidebar-accent, 0 0% 95%) / <alpha-value>)",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground, 0 0% 9%) / <alpha-value>)",
          border: "hsl(var(--sidebar-border, 0 0% 90%) / <alpha-value>)",
          ring: "hsl(var(--sidebar-ring, 0 0% 9%) / <alpha-value>)",
          active: "var(--color-sidebar-active)",
        },
        success: {
          DEFAULT: "hsl(var(--success) / <alpha-value>)",
          foreground: "hsl(var(--success-foreground) / <alpha-value>)",
        },
        warning: {
          DEFAULT: "hsl(var(--warning) / <alpha-value>)",
          foreground: "hsl(var(--warning-foreground) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "hsl(var(--danger) / <alpha-value>)",
          foreground: "hsl(var(--danger-foreground) / <alpha-value>)",
        },
        info: {
          DEFAULT: "hsl(var(--info) / <alpha-value>)",
          foreground: "hsl(var(--info-foreground) / <alpha-value>)",
        },
      },
      borderRadius: {
        none: "0px",
        sm: "0.375rem",
        DEFAULT: "0.5rem",
        md: "0.625rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.5rem",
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
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.97)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "card-lift": {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-3px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "70%": { transform: "scale(1.35)", opacity: "0" },
          "100%": { opacity: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.25s ease-out",
        "fade-up": "fade-up 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
        "scale-in": "scale-in 0.2s ease-out",
        "card-lift": "card-lift 0.2s ease-out",
        shimmer: "shimmer 1.8s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2s ease-out infinite",
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)",
        "card-hover": "0 10px 30px rgba(16, 24, 40, 0.10), 0 3px 8px rgba(16, 24, 40, 0.06)",
        hover: "0 10px 30px rgba(16, 24, 40, 0.10)",
        gold: "0 4px 14px rgba(199, 154, 50, 0.20)",
        "gold-hover": "0 10px 26px rgba(199, 154, 50, 0.32)",
        soft: "0 2px 12px rgba(16, 24, 40, 0.06)",
        elevated: "0 20px 48px -12px rgba(16, 24, 40, 0.24)",
      },
      dropShadow: {
        icon: "0 1px 2px rgba(0, 0, 0, 0.1)",
        gold: "0 2px 6px rgba(199, 154, 50, 0.35)",
      },
      backgroundImage: {
        "grid-fade": "linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)",
        "gold-sheen": "linear-gradient(135deg, hsl(var(--accent)) 0%, hsl(45 70% 62%) 50%, hsl(var(--accent)) 100%)",
      },
      backgroundSize: {
        grid: "40px 40px",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
