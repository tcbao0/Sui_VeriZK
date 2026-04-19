#!/usr/bin/env node
/**
 * Convert a snarkjs Groth16 proof + public inputs into Arkworks/Sui proof bytes.
 *
 * Usage:
 *   node scripts/convert_proof.js <proof.json> <public.json>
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
const [, , proofPath, publicPath] = process.argv;

if (!proofPath || !publicPath) {
  console.error('Usage: node scripts/convert_proof.js <proof.json> <public.json>');
  process.exit(1);
}

const command = fs.existsSync(binaryPath) ? binaryPath : 'cargo';
const args = fs.existsSync(binaryPath)
  ? ['proof-hex', proofPath, publicPath]
  : ['run', '--manifest-path', manifestPath, '--offline', '--', 'proof-hex', proofPath, publicPath];

const result = spawnSync(command, args, {
  cwd: repoRoot,
  encoding: 'utf8',
});

if (result.error) {
  console.error('Failed to run Rust proof converter:', result.error.message);
  process.exit(1);
}

if ((result.status ?? 1) !== 0) {
  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  process.exit(result.status ?? 1);
}

process.stdout.write((result.stdout ?? '').trim());
