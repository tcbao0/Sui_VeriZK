$ErrorActionPreference = 'Stop'

$zkDir = Split-Path -Parent $PSScriptRoot
$circuitsDir = Join-Path $zkDir 'circuits'
$buildDir = Join-Path $zkDir 'build'
$circomBin = Join-Path $zkDir 'node_modules\.bin\circom2.cmd'

Push-Location $circuitsDir
try {
  & $circomBin reviewer_auth.circom --r1cs --wasm --sym -l ../node_modules -o .
} finally {
  Pop-Location
}

New-Item -ItemType Directory -Force $buildDir | Out-Null
Copy-Item (Join-Path $circuitsDir 'reviewer_auth.r1cs') (Join-Path $buildDir 'reviewer_auth.r1cs') -Force
Copy-Item (Join-Path $circuitsDir 'reviewer_auth.sym') (Join-Path $buildDir 'reviewer_auth.sym') -Force

$wasmSource = Join-Path $circuitsDir 'reviewer_auth_js'
$wasmTarget = Join-Path $buildDir 'reviewer_auth_js'
if (Test-Path $wasmTarget) {
  Remove-Item -Recurse -Force $wasmTarget
}
Copy-Item $wasmSource $wasmTarget -Recurse -Force

Write-Host 'Copied Circom artifacts to zk/build'
