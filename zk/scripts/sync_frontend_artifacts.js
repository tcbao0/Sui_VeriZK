const fs = require('fs');
const path = require('path');

const filesToCopy = [
  ['reviewer_auth_js/reviewer_auth.wasm', '../../frontend/public/zk/reviewer_auth.wasm'],
  ['reviewer_auth_final.zkey', '../../frontend/public/zk/reviewer_auth_final.zkey'],
  ['verification_key.json', '../../frontend/public/zk/verification_key.json'],
];

function copyFile(fromRelative, toRelative) {
  const source = path.join(__dirname, '../build', fromRelative);
  const target = path.join(__dirname, toRelative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  console.log(`Copied ${source} -> ${target}`);
}

function main() {
  filesToCopy.forEach(([source, target]) => copyFile(source, target));
}

main();
