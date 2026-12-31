import { rolldown } from 'rolldown';
const build = await rolldown({
  input: 'client/main.tsx',
});
await build.write({ file: 'src/web/app.js', format: 'esm', minify: true });
await build.close();
