# DeSciHub Demo Guide For Judges

This guide is written for the judging/demo flow on **Sui testnet**.

The project owner has already prepared:

- a deployed frontend URL
- a running relayer
- an on-chain contract package
- a fixed reviewer committee of 5 demo wallets

You do **not** need to run the code locally unless the team specifically asks you to.

## What You Need

- A Chromium-based browser or Firefox
- A Sui wallet extension that supports testnet
- The demo frontend URL from the team
- The demo reviewer wallet file or the 5 private keys provided by the team

## Demo Accounts

The team will provide reviewer demo wallets from:

- `demo-wallets/reviewer-wallets.testnet.json`

The reviewer addresses currently authorized for voting are:

```text
0x3a774aec1e24253860ac8a8d310723773ab69131869a9e44dc162c87af6dfbae
0xfb1dcc105b1f0717ff46885b31fbab4386e91639bb13c212adc2df399aa5e414
0x23714ab574f532d630ec1f7f415ec406e05f84fb7fcedc425ef2899485bea65d
0x6921800a2e908f6cb1c47f84460cae19529f8e61b6c5faf234704edc50c9aae7
0x7745f641b9c74e90d4d3fdbc64368f209e3190350d2d644d8d14465560027c0b
```

Only these 5 reviewer wallets can cast review votes in the current demo setup.

## Recommended Demo Flow

The easiest judging flow is:

1. Open the deployed frontend URL.
2. Connect an author wallet.
3. Submit a paper PDF.
4. Disconnect the author wallet.
5. Import one of the 5 reviewer wallets into the Sui wallet extension.
6. Connect that reviewer wallet.
7. Open the submitted paper.
8. Read the PDF inside the app.
9. Vote `Approve` or `Reject`.
10. Repeat with other reviewer wallets if you want to test multiple votes.
11. Finalize the paper after the voting window closes or when the demo team instructs you to test finalization.

## Importing A Reviewer Wallet

The team should give you either:

- the full `reviewer-wallets.testnet.json` file, or
- 5 separate `suiprivkey...` values labeled `Reviewer 1` to `Reviewer 5`

To import one reviewer wallet:

1. Open the Sui wallet extension.
2. Switch the wallet network to `testnet`.
3. Choose `Import Wallet`.
4. Paste the provided private key.
5. Confirm the imported address matches one of the 5 reviewer addresses above.

If the address does not match the committee list, that wallet will not be able to vote.

## Author Demo Steps

1. Connect the author wallet.
2. Open the paper submission page.
3. Fill in the title and metadata.
4. Upload a PDF file.
5. Submit the paper.
6. Wait for the success message and confirm the paper appears in the paper list.

Expected result:

- the PDF uploads successfully
- the paper appears on the homepage/list page
- the paper detail page opens and shows the embedded PDF viewer

## Reviewer Demo Steps

1. Disconnect the author wallet.
2. Import and connect one reviewer wallet from the approved list.
3. Open the paper detail page.
4. Confirm the app does **not** show `Your wallet address is not in the reviewer committee`.
5. Read the PDF in the embedded viewer.
6. Choose `Approve` or `Reject`.
7. Optionally enter a comment.
8. Click `Vote`.

Expected result:

- the vote request succeeds
- the UI shows the vote as submitted
- other approved reviewer wallets can also vote

## Finalization Demo Steps

1. After the voting period is closed, open the same paper.
2. Click `Finalize` if that action is available in the UI.

Expected result:

- the paper status changes to its final state
- the final outcome is visible on the paper page

## What To Check During Judging

- Authors can upload and submit a PDF successfully.
- Reviewers can read the uploaded paper inside the app.
- Only approved reviewer wallets can vote.
- Reviewer identity is hidden from the public voting interface.
- Multiple reviewers can vote on the same paper.
- The paper can be finalized after voting.

## Common Demo Issues

### Wallet cannot vote

Possible reasons:

- the wallet is not one of the 5 approved reviewer wallets
- the wallet is connected to the wrong network
- the app is not using the latest deployed env values

Check:

- wallet network is `testnet`
- wallet address matches one of the 5 approved reviewer addresses

### PDF upload works but the paper does not appear

Possible reasons:

- the frontend is still pointed at an old package ID
- the deployment has stale environment variables

The team should confirm:

- `NEXT_PUBLIC_PACKAGE_ID`
- `NEXT_PUBLIC_ORIGINAL_PACKAGE_ID`
- `NEXT_PUBLIC_MERKLE_ROOT`

### Vote button fails

Possible reasons:

- relayer is offline
- relayer has insufficient testnet SUI
- `VERIFIER_OBJECT_ID` is outdated

The team should confirm:

- relayer health endpoint is up
- relayer wallet has testnet balance
- relayer env matches the latest deployment

## Current Demo Deployment Values

These are the active values for the current prepared demo:

```text
PACKAGE_ID=0x4311acfa09adaa2b9541f7442ba0eabdcabee19db161c74c2a3d4341cd102de4
VERIFIER_OBJECT_ID=0xa468ed3186649de73162f90e2ea0ad72cd4fceb5cb73550b7faa711d4868aac7
NEXT_PUBLIC_MERKLE_ROOT=0x23722ca43a7a9ee6b5512439c1c4695f5e05931a01a214c8b81dae82d63a41d2
```

## If The Team Wants To Run The Demo Locally

Use two terminals:

```bash
cd relayer
npm run dev
```

```bash
cd frontend
npm run dev
```

Then open:

```text
http://localhost:3000
```

The relayer should be reachable at:

```text
http://localhost:3001
```

## Short Version For Judges

1. Open the demo URL.
2. Import one provided reviewer wallet into the Sui wallet extension on testnet.
3. Connect wallet.
4. Open a paper.
5. Read the PDF.
6. Vote.

If anything fails, send the team:

- the wallet address you used
- the exact page where it failed
- a screenshot of the error message
