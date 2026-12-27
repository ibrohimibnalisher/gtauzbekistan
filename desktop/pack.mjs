// npm run exe: puts the built game (dist/) and the Electron window into release/exe/Toshkent Kochalari/ as a Windows program. Runs on Linux too.
import { packager } from '@electron/packager';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const here = import.meta.dirname, root = join(here, '..'), [platform = 'win32'] = process.argv.slice(2);
if (!existsSync(join(root, 'dist/index.html'))) throw new Error('dist/ is missing: npm run build comes first');
const { name, productName, type, main, version } = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')), electronVersion = JSON.parse(readFileSync(join(here, 'node_modules/electron/package.json'), 'utf8')).version;
const stage = mkdtempSync(join(tmpdir(), 'exe-'));
try {
  writeFileSync(join(stage, 'package.json'), JSON.stringify({ name, productName, type, main, version })); cpSync(join(here, main), join(stage, main)); cpSync(join(root, 'dist'), join(stage, 'game'), { recursive: true });
  const [made] = await packager({ dir: stage, out: join(root, 'release/exe'), name: productName, platform, arch: 'x64', electronVersion, asar: true, prune: false, overwrite: true, icon: join(here, 'icon.ico'), win32metadata: { CompanyName: productName, FileDescription: 'Toshkent Koʻchalari', ProductName: 'Toshkent Koʻchalari' } });
  console.log(made);
} finally { rmSync(stage, { recursive: true, force: true }); }
