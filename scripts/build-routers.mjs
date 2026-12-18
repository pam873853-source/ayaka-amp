// Ayaka Motion Rest Api — compile router/*.ts -> api/_lib/routers.js
// Jalankan setelah mengubah file di folder router:  npm run build:routers
import { build } from 'esbuild';

await build({
    entryPoints: ['router/index.ts'],
    outfile: 'api/_lib/routers.js',
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node18',
    packages: 'external',
    banner: { js: '// FILE HASIL BUILD dari folder /router (Ayaka Motion Rest Api | ayakasync-am.my.id ©Ayaka). Jangan diedit langsung, edit file .ts lalu jalankan: npm run build:routers' },
    logLevel: 'info'
});
