# Tokenizer

This repository contains **Freya42** (`F42`), a fungible token following the **ERC-20** standard, deployed on the **Ethereum Sepolia Testnet**. It includes the smart contract source, the tooling to deploy and verify it, and comprehensive documentation.

## Description

The primary goal of **Tokenizer** is to provide an end-to-end, practical introduction to decentralised Web3 development by engineering and deploying a production-grade digital asset:

1. **Understanding Token Standards:** Demystifying how digital assets exist on the blockchain by implementing a standard **ERC-20** token with standard interfaces, decimals, balance management, and transfer event logs.
2. **Mastering Smart Contract Lifecycle:** Taking a contract through every phase of real-world development:
   - Writing verifiable code in **Solidity** with mathematical bounds and access control.
   - Compiling, debugging, and running automated test suites locally using **Hardhat**.
   - Deploying deterministically to a live public network (**Ethereum Sepolia Testnet**) without financial risk.
3. **Security, Ownership & Governance:** Understanding access control in decentralized environments:
   - Implementing restricted privileges (`Ownable`, `Pausable`, and capped supply bounds).
   - Securing administrative powers behind a multi-signature consensus mechanism (**MultiSig**), eliminating single points of failure.
4. **Transparency & Explorer Verification:** Publishing and verifying source code on a public blockchain explorer (**Sepolia Blockscout**), allowing anyone to audit the bytecode, read state variables, and interact with the contract directly via a Web3 wallet.

>[!TIP]
>In summary, **Tokenizer** is about **building, testing, deploying, and documenting our own cryptocurrency token** on a public blockchain **without spending real money**.

## Deployed contract

| Field            | Value                                                 |
|------------------|-------------------------------------------------------|
| Token name       | Freya42                                               |
| Ticker           | F42                                                   |
| Standard         | ERC-20                                                |
| Network          | Ethereum **Sepolia Testnet** (chainId `11155111`)     |
| Contract address | `0x6D6B1BDa11c582aBD4097b3e74D5586a3EF4770f`          |
| MultiSig address | `0x53569570983cd064F77DC5D7A2E4C1a66157ed24`          |
| Explorer         | https://eth-sepolia.blockscout.com/token/0x6D6B1BDa11c582aBD4097b3e74D5586a3EF4770f |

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

## Technical Stack & Design Choices

### Blockchain platform: Ethereum Sepolia (Testnet)

The subject requires a public blockchain that supports token creation. The main candidates
considered:

| | Platform | Token standard | Language | Pros | Cons |
|:---|:---|:---|:---|:---|:---|
| :o: | **Ethereum (Sepolia)** | ERC-20 | Solidity / Vyper | Reference EVM chain, largest ecosystem, built-in MetaMask testnet, free faucets with no mainnet balance needed | Slightly slower block times than L2s/BSC |
| ❌ | BNB Smart Chain (Testnet) | BEP-20 | Solidity | EVM-compatible, low fees, fast blocks | Official web faucet requires holding real mainnet BNB |
| ❌ | Polygon (Amoy) | ERC-20 | Solidity | EVM-compatible, cheap | Testnets have changed several times (Mumbai → Amoy) |
| ❌ | Solana (Devnet) | SPL Token | Rust (Anchor) | Very fast, cheap | Non-EVM: different account model and tooling, steeper learning curve |

**Choice: Ethereum Sepolia Testnet**, because:
- It is the **reference EVM testnet**: the exact Solidity code, Hardhat tooling, MetaMask wallet,
  and OpenZeppelin libraries used in production Ethereum work natively out of the box.
- **Sepolia ETH is free** via PoW / developer faucets with **no mainnet balance required**, so no
  real money is ever involved, as required by the subject.
- **Sepolia Etherscan** provides a public explorer with full contract verification, where the
  token's name, ticker, supply, and MultiSig ownership are publicly visible and interactive.

### Token standard: ERC-20

ERC-20 is the canonical fungible-token standard on Ethereum (`totalSupply`, `balanceOf`, `transfer`,
`approve`, `allowance`, `transferFrom`, and the `Transfer` / `Approval` events), guaranteeing full
compatibility with wallets, explorers, and DApps.

### Programming language: Solidity

- **Solidity** is the native smart-contract language of EVM chains and the most documented and
  audited one.
- Since version **0.8**, arithmetic overflow/underflow reverts automatically, removing a classic
  class of token bugs.
- Alternative considered: **Vyper** (Python-like, simpler, but a much smaller ecosystem and no
  OpenZeppelin library).

### Development framework: Hardhat

| | Tool | Why / why not |
|:---|:---|:---|
| :o: | **Hardhat** | JavaScript-based compile/test/deploy workflow, local blockchain, built-in Etherscan verification plugin, very well documented |
| ❌ | Foundry | Very fast, tests in Solidity — but steeper learning curve and smaller plugin ecosystem |
| ❌ | Remix IDE | Great for quick experiments in the browser, but not reproducible or versionable as a project |
| ❌ | Truffle | Officially sunset by ConsenSys — not recommended for new projects |

### Contract library: OpenZeppelin Contracts

Instead of writing the ERC-20 logic from scratch, the token **inherits audited, battle-tested
implementations** from OpenZeppelin (`ERC20`, `Ownable`). This reduces the attack surface and
keeps our code focused on the project-specific logic.

### Wallet and explorer: MetaMask and Sepolia Blockscout

- **MetaMask**: standard browser wallet to hold Sepolia ETH, sign transactions and interact with the
  token. Dedicated **testnet-only accounts** are used for deployment and MultiSig signing.
- **Sepolia Blockscout**: open-source public explorer that displays the contract address, network,
  and ticker, and supports source verification and Read/Write interaction without requiring an API key.

### Security choices

- **Ownership** via OpenZeppelin `Ownable`: privileged functions are restricted to the owner.
- **No secrets in the repository**: the private key and API key are read from a git-ignored
  `.env` file (see `.env.example`).
- Details are documented in [`documentation/`](documentation/README.md).

## Instructions

Requirements: **Node.js ≥ 18**, **npm**, **make**.

```bash
make all        # install dependencies, create .env, compile, run tests
make help       # list all available commands
```

Deployment to the testnet is described in [`documentation/deployment.md`](documentation/deployment.md):

```bash
make deploy                                   # needs PRIVATE_KEY & MULTISIG_OWNERS in .env and Sepolia ETH
make verify ADDRESS=0x... OWNER=0x...         # publish Freya42 source on Sepolia Blockscout
make verify-multisig ADDRESS=0x...            # publish MultiSig42 source on Sepolia Blockscout
```

## Resources

- A
- B
- C

### AI Usage

Artificial Intelligence assistance tools were utilised throughout the project lifecycle in the following capacities:

- Project research
- Writing documentation and this README

> [!NOTE]
> All code, architecture designs, documentation, and configurations generated or refined with AI assistance were comprehensively audited, reviewed, verified, and tested by humans to guarantee correctness, maintainability, and full adherence to project guidelines and academic integrity standards.
