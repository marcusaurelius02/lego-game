import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained index.html, so it can be opened by
// double-clicking it, with no server and no internet connection.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
});
