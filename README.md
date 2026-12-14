# Tokenizer

> **Build your own token** — a 42 × BNB Chain Web3 project.

This repository contains **Freya42** (`F42`), a fungible token following the
**BEP-20** standard, deployed on the **BNB Smart Chain Testnet**. It includes the smart
contract source, the tooling to deploy and verify it, and comprehensive documentation.

## Purpose of the Project

The primary goal of **Tokenizer** is to provide an end-to-end, practical introduction to decentralized Web3 development by engineering and deploying a production-grade digital asset:

1. **Understanding Token Standards:** Demystifying how digital assets exist on the blockchain by implementing a standard **BEP-20 / ERC-20** token with standard interfaces, decimals, balance management, and transfer event logs.
2. **Mastering Smart Contract Lifecycle:** Taking a contract through every phase of real-world development:
   - Writing verifiable code in **Solidity** with mathematical bounds and access control.
   - Compiling, debugging, and running automated test suites locally using **Hardhat**.
   - Deploying deterministically to a live public network (**BNB Smart Chain Testnet**) without financial risk.
3. **Security, Ownership & Governance:** Understanding access control in decentralized environments:
   - Implementing restricted privileges (`Ownable`, `Pausable`, and capped supply bounds).
   - Securing administrative powers behind a multi-signature consensus mechanism (**MultiSig**), eliminating single points of failure.
4. **Transparency & Explorer Verification:** Publishing and verifying source code on a public blockchain explorer (**BscScan**), allowing anyone to audit the bytecode, read state variables, and interact with the contract directly via a Web3 wallet.

## Deployed contract

| Field            | Value                                                 |
|------------------|-------------------------------------------------------|
| Token name       | Freya42                                              |
| Ticker           | F42                                                   |
| Standard         | BEP-20 (ERC-20 compatible)                            |
| Network          | BNB Smart Chain **Testnet** (chainId `97`)            |
| Contract address | `TBD`                                                 |
| MultiSig address | `TBD`                                                 |
| Explorer         | `https://testnet.bscscan.com/token/TBD`               |

## Repository layout

```
.
├── README.md            # This file: choices and reasons
├── code/                # Solidity smart contract(s) and their tests
├── deployment/          # Deployment scripts and step-by-step guide
├── documentation/       # Whitepaper, usage guide, security model
├── hardhat.config.js    # Hardhat configuration (sources = code/)
├── package.json         # npm dependencies and scripts
├── Makefile             # Shortcuts: make help
└── .env.example         # Template for secrets (real .env is git-ignored)
```

## Choices and reasons

### 1. Blockchain platform — BNB Smart Chain (Testnet)

The subject requires a public blockchain that supports token creation. The main candidates
considered:

| Platform | Token standard | Language | Pros | Cons |
|---|---|---|---|---|
| **BNB Smart Chain** | BEP-20 | Solidity | EVM-compatible, low fees, fast blocks, official testnet faucet, subject partner | More centralized validator set than Ethereum |
| Ethereum (Sepolia) | ERC-20 | Solidity / Vyper | Reference EVM chain, largest ecosystem | Testnet faucets often rate-limited |
| Polygon (Amoy) | ERC-20 | Solidity | EVM-compatible, cheap | Testnets have changed several times (Mumbai → Amoy) |
| Solana (Devnet) | SPL Token | Rust (Anchor) | Very fast, cheap | Non-EVM: different account model and tooling, steeper learning curve |

**Choice: BNB Smart Chain Testnet**, because:
- The subject is a **partnership between 42 and BNB Chain**, and points to the BNB Chain faucet.
- It is **EVM-compatible**: the same Solidity code, tools (Hardhat, MetaMask) and OpenZeppelin
  libraries used on Ethereum work unchanged.
- **Test BNB (tBNB) is free**, so no real money is ever involved, as required by the subject.
- **BscScan Testnet** provides a public explorer with contract verification, where the token's
  name, ticker and supply are visible.

### 2. Token standard — BEP-20

BEP-20 is the fungible-token standard of BNB Smart Chain. It is **interface-identical to
ERC-20** (`totalSupply`, `balanceOf`, `transfer`, `approve`, `allowance`, `transferFrom` and the
`Transfer` / `Approval` events), which guarantees compatibility with wallets, explorers and
DApps.

### 3. Programming language — Solidity

- **Solidity** is the native smart-contract language of EVM chains and the most documented and
  audited one.
- Since version **0.8**, arithmetic overflow/underflow reverts automatically, removing a classic
  class of token bugs.
- Alternative considered: **Vyper** (Python-like, simpler, but a much smaller ecosystem and no
  OpenZeppelin library).

### 4. Development framework — Hardhat

| Tool | Why / why not |
|---|---|
| **Hardhat** ✅ | JavaScript-based compile/test/deploy workflow, local blockchain, built-in BscScan verification plugin, very well documented |
| Foundry | Very fast, tests in Solidity — but steeper learning curve and smaller plugin ecosystem |
| Remix IDE | Great for quick experiments in the browser, but not reproducible or versionable as a project |
| Truffle | Officially sunset by ConsenSys — not recommended for new projects |

### 5. Contract library — OpenZeppelin Contracts

Instead of writing the ERC-20 logic from scratch, the token **inherits audited, battle-tested
implementations** from OpenZeppelin (`ERC20`, `Ownable`). This reduces the attack surface and
keeps our code focused on the project-specific logic.

### 6. Wallet and explorer — MetaMask and BscScan Testnet

- **MetaMask**: standard browser wallet to hold tBNB, sign transactions and interact with the
  token. A **dedicated testnet-only account** is used for deployment.
- **BscScan Testnet**: displays the contract address, the network, the ticker and allows reading
  and writing contract functions directly from the browser once the source is verified.

### 7. Security choices

- **Ownership** via OpenZeppelin `Ownable`: privileged functions are restricted to the owner.
- **No secrets in the repository**: the private key and API key are read from a git-ignored
  `.env` file (see `.env.example`).
- Details are documented in [`documentation/`](documentation/README.md).

## Quick start

Requirements: **Node.js ≥ 18**, **npm**, **make**.

```bash
make all        # install dependencies, create .env, compile, run tests
make help       # list all available commands
```

Deployment to the testnet is described in [`documentation/deployment.md`](documentation/deployment.md):

```bash
make deploy                                   # needs PRIVATE_KEY & MULTISIG_OWNERS in .env and tBNB
make verify ADDRESS=0x... OWNER=0x...         # publish Freya42 source on BscScan
make verify-multisig ADDRESS=0x...            # publish MultiSig42 source on BscScan
```

## Documentation

Full documentation — what the token represents, available functions, ownership and
privileges, and how to use the token from the explorer — is in
[`documentation/README.md`](documentation/README.md).

## License

[CC0 1.0 Universal](LICENSE)
