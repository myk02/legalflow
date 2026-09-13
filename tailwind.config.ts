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
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'Consolas', 'monospace'],
      },
      fontSize: {
        'hero': ['2rem', { lineHeight: '1.2', letterSpacing: '-0.025em', fontWeight: '700' }],
        'display': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.025em', fontWeight: '600' }],
        'title': ['1.25rem', { lineHeight: '1.4', letterSpacing: '-0.025em', fontWeight: '600' }],
        'subtitle': ['1.125rem', { lineHeight: '1.5', letterSpacing: '-0.025em', fontWeight: '600' }],
        'body-lg': ['1rem', { lineHeight: '1.7' }],
        'body': ['0.875rem', { lineHeight: '1.6' }],
        'body-sm': ['0.75rem', { lineHeight: '1.5' }],
        'stat-value': ['1.8rem', { lineHeight: '1.2', fontWeight: '700' }],
        'label': ['0.75rem', { lineHeight: '1', fontWeight: '500', letterSpacing: '0.05em' }],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
          light: "var(--color-accent-light)",
          subtle: "var(--color-accent-subtle)",
        },
        brand: {
          DEFAULT: "hsl(var(--brand))",
          light: "hsl(var(--brand-light))",
          dark: "hsl(var(--brand-dark))",
        },
        text: {
          primary: "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
        },
        surface: "var(--color-surface)",
        bg: "var(--color-bg)",
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background, 0 0% 4%))",
          foreground: "hsl(var(--sidebar-foreground, 0 0% 93%))",
          primary: "hsl(var(--sidebar-primary, 0 0% 93%))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground, 0 0% 4%))",
          accent: "hsl(var(--sidebar-accent, 0 0% 12%))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground, 0 0% 93%))",
          border: "hsl(var(--sidebar-border, 0 0% 15%))",
          ring: "hsl(var(--sidebar-ring, 0 0% 93%))",
          active: "var(--color-sidebar-active)",
        },
        success: {
          DEFAULT: "#22c55e",
          foreground: "#ffffff",
        },
        warning: {
          DEFAULT: "#f59e0b",
          foreground: "#ffffff",
        },
        danger: {
          DEFAULT: "#ef4444",
          foreground: "#ffffff",
        },
        info: {
          DEFAULT: "#3b82f6",
          foreground: "#ffffff",
        },
      },
      borderRadius: {
        // Square-corner system (see src/index.css base layer):
        // radius utilities are neutralized globally; tokens stay 0.
        lg: "0px",
        md: "0px",
        sm: "0px",
        none: "0px",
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
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.98)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "card-lift": {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-2px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.2s ease-out",
        "fade-up": "fade-up 0.3s ease-out",
        "scale-in": "scale-in 0.2s ease-out",
        "card-lift": "card-lift 0.2s ease-out",
        shimmer: "shimmer 1.5s ease-in-out infinite",
      },
      boxShadow: {
        card: "0 1px 3px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)",
        "card-hover": "0 4px 12px rgba(0, 0, 0, 0.4), 0 2px 4px rgba(0, 0, 0, 0.3)",
        hover: "0 4px 12px rgba(0, 0, 0, 0.4)",
        gold: "0 1px 3px rgba(200, 169, 81, 0.15)",
        "gold-hover": "0 4px 12px rgba(200, 169, 81, 0.25)",
      },
      dropShadow: {
        icon: "0 1px 2px rgba(0, 0, 0, 0.1)",
        gold: "0 1px 3px rgba(200, 169, 81, 0.3)",
      }
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;
