#!/usr/bin/env node
/**
 * DeSciHub — Convert snarkjs verification_key.json into Arkworks/Sui-compatible bytes.
 *
 * This wraps the local Rust converter because Sui's groth16 module expects
 * Arkworks canonical compressed bytes, not a base64-encoded JSON blob.
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const repoRoot = path.join(__dirname, '..');
const manifestPath = path.join(repoRoot, 'tools', 'groth16-vkey-converter', 'Cargo.toml');
const binaryPath = path.join(
  repoRoot,
  'tools',
  'groth16-vkey-converter',
  'target',
  'debug',
  process.platform === 'win32' ? 'groth16-vkey-converter.exe' : 'groth16-vkey-converter'
);

const command = fs.existsSync(binaryPath) ? binaryPath : 'cargo';
const args = fs.existsSync(binaryPath)
  ? []
  : ['run', '--manifest-path', manifestPath, '--offline'];

const result = spawnSync(command, args, {
  cwd: repoRoot,
  encoding: 'utf8',
});

if (result.error) {
  console.error('Failed to run Rust verification-key converter:', result.error.message);
  process.exit(1);
}

if ((result.status ?? 1) !== 0) {
  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  const isWindows = process.platform === 'win32';
  const missingMsvcLinker =
    isWindows &&
    /link\.exe|linker `link` not found/i.test(`${result.stdout ?? ''}\n${result.stderr ?? ''}`);

  if (missingMsvcLinker) {
    console.error('\nVerification-key conversion needs a working Rust linker on Windows.');
    console.error('Install Visual Studio Build Tools with the C++ toolchain,');
    console.error('or switch Rust to a GNU toolchain/target that has a linker available.');
  }

  process.exit(result.status ?? 1);
}

process.exit(0);
