# Deployment

How to deploy the token to the **BNB Smart Chain Testnet** (chainId `97`).
The tooling lives in [`deployment/`](../deployment/) and is driven by Hardhat and the root `Makefile`.

## Prerequisites
- Node.js ≥ 18, npm, make
- A **dedicated testnet-only** MetaMask account (never a wallet holding real funds)
- Test BNB from the [BNB Chain Faucet](https://www.bnbchain.org/en/testnet-faucet)
- A BscScan / Etherscan API key (for source verification)

## Steps
1. Install and test:
   ```bash
   make all
   ```
2. Fill in `.env` (created from `.env.example`):
   ```
   PRIVATE_KEY=<testnet account private key>
   BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545
   BSCSCAN_API_KEY=<api key>
   ```
3. Deploy (re-runs compile + tests first):
   ```bash
   make deploy
   ```
4. Verify the source code on BscScan using the printed address:
   ```bash
   make verify ADDRESS=<contract address> OWNER=<owner address>
   ```
5. Report the contract address and explorer link in the root [`README.md`](../README.md).

## Local rehearsal
```bash
make node           # terminal 1: local Hardhat blockchain
make deploy-local   # terminal 2: deploy to it
```

> [!CAUTION]
> No private key or API key may ever appear in clear text in the repository.
> `.env` is git-ignored; only `.env.example` (empty values) is committed.
