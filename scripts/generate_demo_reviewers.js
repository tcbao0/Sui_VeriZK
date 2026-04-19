#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const { Ed25519Keypair } = require('../frontend/node_modules/@mysten/sui/keypairs/ed25519');
const { decodeSuiPrivateKey } = require('../frontend/node_modules/@mysten/sui/cryptography');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const ROOT_ENV = path.join(PROJECT_ROOT, '.env');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'demo-wallets');
const OUTPUT_JSON = path.join(OUTPUT_DIR, 'reviewer-wallets.testnet.json');
const OUTPUT_ENV = path.join(OUTPUT_DIR, 'reviewer-addresses.env');
const DEFAULT_COUNT = 5;

function parseCount() {
  const countIndex = process.argv.indexOf('--count');
  if (countIndex === -1) {
    return DEFAULT_COUNT;
  }

  const raw = process.argv[countIndex + 1];
  const parsed = Number.parseInt(raw ?? '', 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid reviewer count: ${raw ?? '<missing>'}`);
  }

  return parsed;
}

function shouldWriteEnv() {
  return process.argv.includes('--write-env');
}

function upsertEnvLine(envContent, key, value) {
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  if (pattern.test(envContent)) {
    return envContent.replace(pattern, `${key}=${value}`);
  }

  const suffix = envContent.endsWith('\n') ? '' : '\n';
  return `${envContent}${suffix}${key}=${value}\n`;
}

function buildWalletRecord(index) {
  const keypair = Ed25519Keypair.generate();
  const suiPrivateKey = keypair.getSecretKey();
  const decoded = decodeSuiPrivateKey(suiPrivateKey);

  return {
    label: `Reviewer ${index + 1}`,
    address: keypair.toSuiAddress(),
    suiPrivateKey,
    rawPrivateKeyHex: `0x${Buffer.from(decoded.secretKey).toString('hex')}`,
  };
}

function writeOutputs(wallets) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const jsonPayload = {
    network: 'testnet',
    generatedAt: new Date().toISOString(),
    note: 'Demo reviewer wallets for DeSciHub judging flow. Keep private.',
    wallets,
  };
  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(jsonPayload, null, 2));

  const envLines = wallets
    .map((wallet, index) => `NEXT_PUBLIC_REVIEWER_${index + 1}=${wallet.address}`)
    .join('\n');
  fs.writeFileSync(OUTPUT_ENV, `${envLines}\n`);
}

function updateRootEnv(wallets) {
  let envContent = '';
  if (fs.existsSync(ROOT_ENV)) {
    envContent = fs.readFileSync(ROOT_ENV, 'utf8');
  }

  wallets.forEach((wallet, index) => {
    envContent = upsertEnvLine(
      envContent,
      `NEXT_PUBLIC_REVIEWER_${index + 1}`,
      wallet.address
    );
  });

  fs.writeFileSync(ROOT_ENV, envContent);
}

function main() {
  const count = parseCount();
  const wallets = Array.from({ length: count }, (_, index) => buildWalletRecord(index));

  writeOutputs(wallets);
  if (shouldWriteEnv()) {
    updateRootEnv(wallets);
  }

  console.log(`Generated ${wallets.length} demo reviewer wallets.`);
  console.log(`Wallet file: ${OUTPUT_JSON}`);
  console.log(`Address env file: ${OUTPUT_ENV}`);
  if (shouldWriteEnv()) {
    console.log(`Updated reviewer addresses in ${ROOT_ENV}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
