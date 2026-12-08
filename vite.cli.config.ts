import { defineConfig } from "vite";

export default defineConfig({
    publicDir: false,
    build: {
        outDir: "dist-cli",
        emptyOutDir: true,
        ssr: "src/cli/main.ts",
        target: "node22",
        rolldownOptions: {
            output: {
                format: "es",
                entryFileNames: "mesha.mjs",
                banner: "#!/usr/bin/env node",
            },
        },
    },
    ssr: {
        noExternal: true,
    },
});
