import { defineConfig } from 'vite';

// Relative URLs, so that the build works from any folder.
export default defineConfig({
  base: './',
  // Components are outside this folder, but use the libraries installed in it.
  resolve: { dedupe: ['three'] },
  server: { fs: { allow: ['.', '../../components'] } },
  // Dependencies ask for their license to travel with the code.
  build: { license: { fileName: 'licenses.md' } },
});
