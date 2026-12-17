# Deployment

How to deploy the token to the **Ethereum Sepolia Testnet** (chainId `11155111`).
The tooling lives in [`deployment/`](../deployment/) and is driven by Hardhat and the root `Makefile`.

## Prerequisites
- Node.js ≥ 18, npm, make
- [MetaMask](https://metamask.com/) browser extension ([Chrome Web Store](https://chromewebstore.google.com/detail/metamask/nkbihfbeogaeaoehlefnkodbefgpgknn), official ID `nkbihfbeogaeaoehlefnkodbefgpgknn`) with **dedicated testnet-only** accounts (never a wallet holding real funds)
- Free **Sepolia ETH** from a faucet (no mainnet balance required):
  - [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de) (browser-mined, no login required)
  - [Google Cloud Web3 Sepolia Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia)
- Source verification uses open-source **Sepolia Blockscout** (`https://eth-sepolia.blockscout.com`) — **no account or API key required**

## Wallet Setup (MetaMask & Ethereum Sepolia)
1. Install MetaMask from `https://metamask.com/` (verify the official publisher and extension ID `nkbihfbeogaeaoehlefnkodbefgpgknn` on Chrome/Brave) and create a fresh testnet-only wallet.
2. Create **3 accounts** inside MetaMask (Account 1 = Deployer / Signer 1, Account 2 = Signer 2, Account 3 = Signer 3) for a 2-of-3 MultiSig, and note their `0x...` addresses.
3. Enable **Sepolia** in MetaMask:
   - Open **Networks** → toggle **Show test networks** on → select **Sepolia** (built into MetaMask, Chain ID `11155111`, Explorer `https://sepolia.etherscan.io`).
4. Claim free **Sepolia ETH** for Account 1 using one of the faucets above.

>[!TIP]
>Send a small amount of Sepolia ETH to Account 2 as well so it can sign MultiSig confirmations during evaluation.

## Steps
1. Install and test:
   ```bash
   make all
   ```
2. Fill in `.env` (created from `.env.example`):
   ```
   PRIVATE_KEY=<testnet account private key>
   # PRIVATE_KEY_2=<optional second MultiSig signer private key for Makefile auto-confirmation>
   SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
   MULTISIG_OWNERS=0xOwner1,0xOwner2,0xOwner3
   MULTISIG_THRESHOLD=2
   ```
3. Deploy (re-runs compile + tests first, deploys `Freya42` and `MultiSig42`, and transfers `Freya42` ownership to `MultiSig42`):
   ```bash
   make deploy
   ```
4. Verify both contracts on Sepolia Blockscout using the printed addresses (no API key needed):
   ```bash
   make verify ADDRESS=<token address> OWNER=<deployer address>
   make verify-multisig ADDRESS=<multisig address>
   ```
5. Report the contract addresses and explorer links in the root [`README.md`](../README.md).

## Local rehearsal
```bash
make node           # terminal 1: local Hardhat blockchain
make deploy-local   # terminal 2: deploy to it
```

> [!CAUTION]
> No private key or secret may ever appear in clear text in the repository.
> `.env` is git-ignored; only `.env.example` (empty values) is committed.
