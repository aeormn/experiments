import { defineConfig } from 'vite';

// Relative URLs, so that the build works from any folder.
export default defineConfig({
  base: './',
  // Dependencies ask for their license to travel with the code.
  build: { license: { fileName: 'licenses.md' } },
});
