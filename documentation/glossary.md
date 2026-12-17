# Blockchain & Web3 Glossary

This glossary explains foundational blockchain, Web3, and smart contract terminology used throughout this project. It is written from first principles for developers exploring these technologies for the first time.

## Purpose of the Project

The primary goal of **Tokenizer** is to provide an end-to-end, practical introduction to decentralized Web3 development by engineering and deploying a production-grade digital asset:

1. **Understanding Token Standards:** Demystifying how digital assets exist on the blockchain by implementing a standard **ERC-20** token with standard interfaces, decimals, balance management, and transfer event logs.
2. **Mastering Smart Contract Lifecycle:** Taking a contract through every phase of real-world development:
   - Writing verifiable code in **Solidity** with mathematical bounds and access control.
   - Compiling, debugging, and running automated test suites locally using **Hardhat**.
   - Deploying deterministically to a live public network (**Ethereum Sepolia Testnet**) without financial risk.
3. **Security, Ownership & Governance:** Understanding access control in decentralized environments:
   - Implementing restricted privileges (`Ownable`, `Pausable`, and capped supply bounds).
   - Securing administrative powers behind a multi-signature consensus mechanism (**MultiSig**), eliminating single points of failure.
4. **Transparency & Explorer Verification:** Publishing and verifying source code on a public blockchain explorer (**Sepolia Blockscout**), allowing anyone to audit the bytecode, read state variables, and interact with the contract directly via a Web3 wallet.

## Core Blockchain Concepts

### Web3
The evolution of the World Wide Web from read-only static websites (**Web 1.0**) and centralized, platform-owned user interactions (**Web 2.0**) to a decentralized, user-owned internet (**Web3**). In Web3, applications (DApps) run on decentralized networks, state is preserved on public blockchains, and identities and assets are authenticated directly by cryptographic key pairs rather than centralized corporate servers.

### Blockchain
A decentralized, append-only distributed ledger replicated across a network of independent computers (nodes). Transactions are grouped into cryptographically linked "blocks", ensuring that once data is confirmed, it cannot be altered without rewriting all subsequent blocks.

### EVM (Ethereum Virtual Machine)
The distributed runtime environment that executes smart contract bytecode. Blockchains like Ethereum, BNB Smart Chain, Polygon, and Avalanche run the EVM, allowing the same Solidity code, tools, and libraries to function across all of them.

### Node & RPC (Remote Procedure Call)
* **Node:** A computer running the blockchain client software that stores a copy of the ledger and validates transactions.
* **RPC Endpoint:** An HTTP/WebSocket interface allowing external applications (such as Hardhat or MetaMask) to communicate with a node to read blockchain state or broadcast signed transactions.

### Gas, Gas Limit & Gas Price
* **Gas:** The internal unit measuring the computational effort required to execute an operation or smart contract transaction.
* **Gas Limit:** The maximum amount of gas a sender is willing to consume for a transaction.
* **Gas Price:** The amount of native cryptocurrency (e.g., BNB or ETH) paid per unit of gas.

## Accounts, Cryptography & Security

### Private Key vs. Public Key vs. Address
* **Private Key:** A secret 256-bit number that grants mathematical ownership and the ability to sign transactions. **Anyone with your private key has complete control of your funds.**
* **Public Key:** Mathematically derived from the private key via elliptic curve cryptography (secp256k1).
* **Address:** The last 20 bytes of the Keccak-256 hash of the public key, prefixed with `0x`. Acts as an account identifier on EVM chains.

### Nonce
An incrementing integer representing the total count of confirmed transactions sent from an account. The nonce prevents **replay attacks** (executing the exact same transaction twice) and guarantees transactions are processed in strict sequential order.

### Wallet
Software (e.g., MetaMask) or hardware that securely stores private keys, tracks account balances, and provides an interface to sign transactions and interact with decentralized applications.

## Smart Contracts & Standards

### Smart Contract
An immutable program deployed to a blockchain address containing state variables and functions. Once deployed, its code cannot be changed, and its logic executes deterministically on the EVM whenever called.

### Cryptocurrency
A digital or virtual currency secured by cryptography and tracked on a decentralized blockchain ledger rather than issued by a central bank. It is the umbrella term covering both **native coins** (like ETH or BTC) and **tokens** (like `F42`).

### Token (vs. Native Coin)
A digital asset created *on top of* an existing blockchain via a smart contract, rather than being built into the blockchain protocol itself.
* **Native Coin (e.g., ETH):** Native to the blockchain protocol and required to pay transaction gas fees.
* **Token (e.g., Freya42 / `F42`):** Implemented as a smart contract that maintains a tamper-proof ledger mapping wallet addresses to balances (`address => uint256`), along with rules governing transfers, supply limits, and permissions.

### ERC-20 & BEP-20 Standards
Technical specifications defining a common interface for **fungible tokens** on EVM chains:
* **ERC-20 (Ethereum Request for Comment 20):** The canonical fungible token standard on Ethereum (used by **Freya42**).
* **BEP-20 (BNB Evolution Proposal 20):** BNB Smart Chain's equivalent standard — extends ERC-20 and is fully compatible with it on the EVM.
* **Fungible:** Every unit is identical and interchangeable with any other unit (like 1 dollar or 1 euro).
* **Standard Interface:** Mandates common methods (`totalSupply`, `balanceOf`, `transfer`, `approve`, `transferFrom`, `allowance`) and events (`Transfer`, `Approval`), allowing any wallet, exchange, or smart contract to interact with any compliant token without custom integration.

### Wei & Decimals
* **Wei:** The smallest indivisible unit of Ether ($1\text{ ETH} = 10^{18}\text{ wei}$), analogous to cents for a dollar.
* **Decimals:** Because the EVM does not support floating-point arithmetic, all token balances are stored as `uint256` integers in base units. By convention, ERC-20 tokens (including **Freya42**) use `18` decimals, meaning `1 F42` is stored internally as $10^{18}$ base units and formatted back to human-readable form by wallets and explorers.

### Minting & Burning
* **Minting:** Creating new tokens and increasing `totalSupply`. In a capped token, minting is strictly constrained below a maximum limit.
* **Burning:** Permanently taking tokens out of circulation (usually by sending them to a zero or burn address), decreasing `totalSupply`.

### Allowance & Two-Step Transfer Pattern
Because smart contracts cannot automatically withdraw tokens from a user's wallet:
1. **`approve(spender, amount)`:** The token holder grants permission to a spender address (often another smart contract) to withdraw up to `amount` tokens.
2. **`transferFrom(owner, recipient, amount)`:** The authorized spender executes the withdrawal on behalf of the owner within the granted allowance.

## Networks & Tooling

### Mainnet vs. Testnet
* **Mainnet:** The production blockchain network where transactions carry real monetary value and state changes are permanent.
* **Testnet:** An identical parallel testing network (e.g., Ethereum Sepolia Testnet) intended for developers. It simulates real network conditions, block production, and gas, but uses free test tokens without real-world economic value.

### Faucet
A developer service that dispenses free testnet cryptocurrency (such as Sepolia ETH) used exclusively to pay gas fees during development and testing on testnets.

### Blockchain Explorer
A web-based interface (e.g., Blockscout, Etherscan, BscScan) that allows anyone to inspect blocks, transactions, wallet addresses, token transfers, and verified smart contract source code in real time.

### Hardhat
A development environment for EVM software. It provides a local Ethereum network for automated testing, compilation, deployment scripting, and automated contract source verification plugins.

### MultiSig (Multi-Signature)
A smart contract wallet or access controller requiring $M$ out of $N$ authorized owners to sign and approve a transaction before it can be executed. This prevents single-point-of-failure vulnerabilities for critical administrative operations (such as token minting or pausing).
