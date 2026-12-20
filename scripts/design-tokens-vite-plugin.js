import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const generator = path.join(projectRoot, 'scripts/design-tokens.js');
const inputs = [
  'src/design/tokens.js',
  'src/design/colorMath.js',
  'src/design/principalColors.js',
  'src/design/surfaceColors.js',
  'src/design/textColors.js',
  'src/design/buttonColors.js',
].map(file => path.join(projectRoot, file));
const inputSet = new Set(inputs);

function regenerate() {
  execFileSync(process.execPath, [generator, 'generate'], { cwd: projectRoot, stdio: 'inherit' });
}

export function designTokensPlugin() {
  return {
    name: 'design-tokens-generator',
    buildStart() {
      regenerate();
    },
    configureServer(server) {
      server.watcher.add(inputs);
      server.watcher.on('change', file => {
        if (inputSet.has(path.resolve(file))) regenerate();
      });
    },
  };
}
