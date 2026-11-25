import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
import {
  vitePlugin as remix,
  cloudflareDevProxyVitePlugin as remixCloudflareDevProxy,
} from "@remix-run/dev";
import { createLogger, defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

declare module "@remix-run/cloudflare" {
  interface Future {
    v3_singleFetch: true;
  }
}

const logger = createLogger();
const originalWarn = logger.warn.bind(logger);
logger.warn = (msg, options) => {
  if (msg.includes("Source maps are enabled in production")) return;
  originalWarn(msg, options);
};

export default defineConfig({
  customLogger: logger,
  plugins: [
    remixCloudflareDevProxy(),
    remix({
      future: {
        v3_fetcherPersist: true,
        v3_relativeSplatPath: true,
        v3_throwAbortReason: true,
        v3_singleFetch: true,
        v3_lazyRouteDiscovery: true,
      },
    }),
    tsconfigPaths(),
    sentryVitePlugin({
      org: "bangladesh-qte",
      project: "javascript-remix",
      sourcemaps: {
        filesToDeleteAfterUpload: ["./build/client/**/*.map"],
      },
      errorHandler: (err) => {
        console.warn("Sentry Vite plugin warning:", err.message);
      },
    }),
  ],

  build: {
    sourcemap: "hidden",
  },
});
