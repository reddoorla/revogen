import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { imagetools } from "@zerodevx/svelte-img/vite";
import tailwindcss from "@tailwindcss/vite";
import { prismicBarrel } from "./scripts/prismic-barrel";
import kitConfig from "./sveltekit.config.js";

export default defineConfig({
  // SvelteKit 3 takes its configuration here, not from svelte.config.js
  // (which it refuses to start beside).
  plugins: [sveltekit(kitConfig), imagetools(), tailwindcss(), prismicBarrel()],
  assetsInclude: "**/*.riv",
  // Kit 3 maps the server build by default, and adapter-netlify ships the maps
  // in the function (43 files, 1.3 MB). Nothing in it turns source maps on, so
  // they were only weight (#109).
  environments: { ssr: { build: { sourcemap: false } } },
  server: {
    fs: {
      // Allow access to files from the project root.
      allow: [".."],
    },
  },
});
