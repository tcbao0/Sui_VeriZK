/**
 * Stable Circom 2 compile script for the reviewer auth circuit.
 *
 * Why this exists:
 * - We want deterministic Windows-friendly invocation.
 * - We compile into zk/build/ so source files in zk/circuits/ stay clean.
 * - We delete only the generated reviewer_auth artifacts before recompiling
 *   because circom2 refuses to overwrite an existing `<circuit>_js` directory.
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ZK_DIR = path.join(__dirname, '..');
const CIRCUITS_DIR = path.join(ZK_DIR, 'circuits');
const BUILD_DIR = path.join(ZK_DIR, 'build');
const CIRCUIT_NAME = 'reviewer_auth';

function resolveCircomBin() {
  const isWindows = process.platform === 'win32';
  const nodeModulesBin = path.join(ZK_DIR, 'node_modules', '.bin');

  const candidates = isWindows
    ? [path.join(nodeModulesBin, 'circom2.cmd'), path.join(nodeModulesBin, 'circom2')]
    : [path.join(nodeModulesBin, 'circom2'), path.join(nodeModulesBin, 'circom2.cmd')];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'circom2 not found in zk/node_modules/.bin. Run `npm install` inside zk first.'
  );
}

function execFile(file, args, options = {}) {
  return new Promise((resolve, reject) => {
    const isWindows = process.platform === 'win32';
    const usesShell = isWindows && (file.endsWith('.cmd') || file.endsWith('.bat'));

    const child = spawn(file, args, {
      ...options,
      stdio: 'inherit',
      shell: usesShell,
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Process exited with code ${code}`));
    });
  });
}

function cleanGeneratedOutputs(baseDir) {
  fs.mkdirSync(baseDir, { recursive: true });

  const generatedArtifacts = [
    path.join(baseDir, `${CIRCUIT_NAME}.r1cs`),
    path.join(baseDir, `${CIRCUIT_NAME}.sym`),
    path.join(baseDir, `${CIRCUIT_NAME}_js`),
  ];

  for (const artifactPath of generatedArtifacts) {
    fs.rmSync(artifactPath, { recursive: true, force: true });
  }
}

function copyArtifact(name) {
  const src = path.join(CIRCUITS_DIR, name);
  const dst = path.join(BUILD_DIR, name);

  if (!fs.existsSync(src)) {
    throw new Error(`Expected compile artifact is missing: ${src}`);
  }

  if (fs.statSync(src).isDirectory()) {
    fs.rmSync(dst, { recursive: true, force: true });
    copyDir(src, dst);
    return;
  }

  fs.copyFileSync(src, dst);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function prepareDirectories() {
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  cleanGeneratedOutputs(CIRCUITS_DIR);
  cleanGeneratedOutputs(BUILD_DIR);
}

async function main() {
  console.log('[compile] Resolving circom2 binary...');
  const circomBin = resolveCircomBin();
  console.log(`[compile] Found: ${circomBin}`);

  console.log('[compile] Preparing build directory...');
  prepareDirectories();

  console.log('[compile] Compiling reviewer_auth.circom...');
  await execFile(
    circomBin,
    [
      `${CIRCUIT_NAME}.circom`,
      '--r1cs',
      '--wasm',
      '--sym',
      '-l',
      '../node_modules',
      '-o',
      '.',
    ],
    { cwd: CIRCUITS_DIR }
  );

  console.log('[compile] Copying artifacts to build/...');
  copyArtifact(`${CIRCUIT_NAME}.r1cs`);
  copyArtifact(`${CIRCUIT_NAME}.sym`);
  copyArtifact(`${CIRCUIT_NAME}_js`);

  console.log('[compile] Done.');
}

main().catch((err) => {
  console.error('[compile] ERROR:', err.message);
  process.exit(1);
});
