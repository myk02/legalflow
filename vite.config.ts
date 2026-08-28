import fs from "node:fs";
import { defineConfig } from "vite";
import path from "path";
import react from "@vitejs/plugin-react-swc";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { execSync } from "node:child_process";

// Compute git SHA and app version at module scope to allow implicit return below
const gitSha = (() => {
  try {
    // Vercel provides VERCEL_GIT_COMMIT_SHA, fallback to git command
    if (process.env.VERCEL_GIT_COMMIT_SHA) {
      return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
    }
    const sha = execSync("git rev-parse HEAD", { stdio: "pipe" }).toString().trim();
    return sha.slice(0, 7);
  } catch {
    return "unknown";
  }
})();
const appVersion = process.env.VITE_APP_VERSION || process.env.npm_package_version || "0.0.0";

const projectRoot = __dirname;
const tmpDir = path.resolve(projectRoot, "tmp");

/** Keep Vite from watching tmp/ (Chrome debug profiles lock files → EBUSY on Windows). */
const ignoreTmp = (filePath: string) => {
  const normalized = filePath.replace(/\\/g, "/");
  return normalized.includes("/tmp/") || normalized.endsWith("/tmp");
};

function excludeTmpFromWatch(): import("vite").Plugin {
  return {
    name: "exclude-tmp-from-watch",
    enforce: "pre",
    configureServer(server) {
      const dropTmp = (file: string) => {
        if (ignoreTmp(file)) server.watcher.unwatch(file);
      };
      if (fs.existsSync(tmpDir)) server.watcher.unwatch(tmpDir);
      server.watcher.on("add", dropTmp);
      server.watcher.on("change", dropTmp);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const enableSentry =
    mode === "production" &&
    !!process.env.SENTRY_AUTH_TOKEN &&
    !!process.env.SENTRY_ORG &&
    !!process.env.SENTRY_PROJECT;

  return {
    watch: {
      ignored: [tmpDir, ignoreTmp],
    },
    server: {
      host: "::",
      port: Number(process.env.VITE_DEV_PORT) || 8080,
      strictPort: true,
      headers: { "Cache-Control": "no-store" },
      watch: {
        ignored: [tmpDir, ignoreTmp],
      },
    },
    define: {
      "import.meta.env.VITE_GIT_SHA": JSON.stringify(process.env.VITE_GIT_SHA || gitSha),
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(process.env.VITE_APP_VERSION || appVersion),
    },
    plugins: [
      excludeTmpFromWatch(),
      react(),
      mode === "development" && componentTagger(),
      enableSentry &&
      sentryVitePlugin({
        org: process.env.SENTRY_ORG || undefined,
        project: process.env.SENTRY_PROJECT || undefined,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        sourcemaps: { assets: "./dist/**" },
        disable: mode === "development",
        telemetry: false,
        autoUploadSourcemaps: true,
        reactComponentAnnotation: { enabled: false },
      }),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["favicon.svg", "favicon.png", "manifest.json"],
        manifest: {
          name: "LegalFlow - Legal Practice Management",
          short_name: "LegalFlow",
          description: "Complete legal practice management system with mobile-optimized interface",
          theme_color: "#3b82f6",
          background_color: "#0f172a",
          display: "standalone",
          orientation: "portrait-primary",
          start_url: "/",
          icons: [
            {
              src: "/favicon.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any maskable",
            },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/.*\.convex\.cloud\/.*/i,
              handler: "NetworkFirst",
              options: {
                cacheName: "convex-api-cache",
                expiration: { maxEntries: 50, maxAgeSeconds: 300 },
                networkTimeoutSeconds: 10,
              },
            },
            {
              urlPattern: /^https:\/\/.*\.clerk\.accounts\.com\/.*/i,
              handler: "NetworkFirst",
              options: {
                cacheName: "clerk-api-cache",
                expiration: { maxEntries: 20, maxAgeSeconds: 600 },
              },
            },
          ],
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
        },
        devOptions: { enabled: false },
      }),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        "@convex": path.resolve(__dirname, "./convex"),
      },
    },
    optimizeDeps: {
      // Only scan app sources — avoid tmp/chrome-debug-profile extension JS breaking pre-bundle
      entries: [
        path.resolve(__dirname, "index.html"),
        path.resolve(__dirname, "src/**/*.{ts,tsx,js,jsx}"),
      ],
      include: [
        "convex/react",
        "convex/react-clerk",
        "@clerk/clerk-react",
      ],
    },
    esbuild: {
      jsx: "automatic",
    },
    build: {
       sourcemap: false, // Disable sourcemaps to prevent antd CSS map requests
       rollupOptions: {
         external: [
           // Exclude Convex backend files from the build
           /^convex\/(?!react|server)/,
         ],
         output: {
           manualChunks: {
             "react-vendor": ["react", "react-dom"],
             "ui-vendor": ["@radix-ui/react-dialog", "@radix-ui/react-select", "@radix-ui/react-popover", "@radix-ui/react-dropdown-menu"],
             charts: ["recharts"],
             animations: ["framer-motion"],
             clerk: ["@clerk/clerk-react"],
             convex: ["convex/react", "convex/react-clerk"],
             date: ["date-fns"],
             calendar: ["@fullcalendar/daygrid", "@fullcalendar/timegrid", "@fullcalendar/interaction", "@fullcalendar/react"],
             pdf: ["jspdf", "jspdf-autotable", "@react-pdf/renderer"],
           },
         },
       },
       chunkSizeWarningLimit: 600,
     },
  };
});