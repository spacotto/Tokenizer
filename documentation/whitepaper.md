# Freya42 Whitepaper

## 1. Abstract & Vision

**Freya42** (`F42`) is a decentralized, standard-compliant digital asset built as an exploration of the Web3 ecosystem on the **Ethereum Sepolia Testnet**. The project demonstrates the full smart contract lifecycle: engineering mathematical supply constraints, implementing strict ownership and privilege security, deploying to a public EVM network, and managing administrative operations through a decentralized multi-signature consensus mechanism.

---

## 2. Token Specification

| Parameter | Specification | Details |
|---|---|---|
| **Token Name** | `Freya42` | Contains "42" as required by the project specifications |
| **Ticker Symbol** | `F42` | 3-character identifier visible in wallets and explorers |
| **Standard** | ERC-20 | Canonical fungible token standard on Ethereum |
| **Decimals** | `18` | Standard EVM divisibility ($10^{18}$ wei units per token) |
| **Initial Supply** | `1,000,000 F42` | Minted to the initial deployer upon contract creation |
| **Maximum Hard Cap** | `2,000,000 F42` | Strictly enforced ceiling; no further tokens can ever be minted beyond this bound |
| **Blockchain** | Ethereum | Reference EVM layer 1 smart-contract network |
| **Network** | Sepolia Testnet (Chain ID `11155111`) | Public developer testing network using free Sepolia ETH |
| **Smart Contract Address** | `0x6D6B1BDa11c582aBD4097b3e74D5586a3EF4770f` | Deployed on Ethereum Sepolia (owned by `MultiSig42`: `0x53569570983cd064F77DC5D7A2E4C1a66157ed24`) |
| **Explorer** | `https://eth-sepolia.blockscout.com/token/0x6D6B1BDa11c582aBD4097b3e74D5586a3EF4770f` | Public open-source explorer for tracking balances, events, and verified code |

---

## 3. Architecture & Supply Mechanics

### 3.1 Mathematical Supply Cap (`ERC20Capped`)
To prevent unchecked dilution and arbitrary inflation, the token defines an immutable cap of **2,000,000 F42**:
* 1,000,000 tokens are minted at deployment.
* An additional 1,000,000 tokens remain reserve capacity that can only be minted by authorized administrative action.
* Any call attempting to exceed `cap()` triggers an `ERC20ExceededCap` revert at the EVM bytecode level.

### 3.2 Emergency Protection (`Pausable`)
In the event of critical external vulnerabilities, migration events, or security audits, the contract includes a state-level pause mechanism:
* While paused, standard token transfers (`transfer`, `transferFrom`), mints, and burns are reverted (`EnforcedPause`).
* The contract can be unpaused once standard operating conditions are restored.

### 3.3 Multi-Signature Governance (`MultiSig42`)
Rather than relying on a single private key (which represents a single point of failure), the token’s ownership can be transferred to `MultiSig42`. Privileged functions (e.g. minting from reserves or triggering emergency pause) require multi-party cryptographic sign-off.
