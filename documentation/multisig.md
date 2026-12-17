# MultiSig Governance (Bonus)

This document describes the design, architecture, and operation of **MultiSig42**, the multi-signature governance contract built in [`code/MultiSig42.sol`](../code/MultiSig42.sol).

## Overview

In decentralized systems, giving complete ownership of a token contract to a single Externally Owned Account (EOA) introduces a **Single Point of Failure (SPOF)**:
* If the owner's private key is lost, contract administration is lost permanently.
* If the owner's private key is leaked or compromised, an attacker can pause transfers or mint reserve tokens maliciously.

**MultiSig42** solves this by establishing an $M$-of-$N$ threshold consensus mechanism:
* $N$ authorized owner addresses are registered.
* Any transaction proposal requires at least $M$ distinct confirmations before it can be executed.

## MultiSig Architecture & Data Structures

### Transaction Struct
```solidity
struct Transaction {
    address destination;      // Target smart contract or recipient
    uint256 value;            // Native cryptocurrency (ETH) attached
    bytes data;               // ABI-encoded calldata for the call
    bool executed;            // True once the transaction has executed
    uint256 numConfirmations; // Count of valid confirmations received
}
```

### Core Mappings & State Variables
* `address[] public owners`: Array of all authorized signer accounts.
* `mapping(address => bool) public isOwner`: Constant-time membership check.
* `uint256 public numConfirmationsRequired`: The quorum threshold ($M$).
* `Transaction[] public transactions`: Array of all submitted transaction proposals.
* `mapping(uint256 => mapping(address => bool)) public isConfirmed`: Tracks which owners have confirmed which transaction proposals.

## Transaction Lifecycle

A MultiSig transaction goes through four distinct phases:

```mermaid
stateDiagram-v2
    [*] --> Proposed: submitTransaction()
    Proposed --> PendingConfirmations: Initial Submission
    PendingConfirmations --> PendingConfirmations: confirmTransaction() / revokeConfirmation()
    PendingConfirmations --> QuorumReached: Confirmations >= Threshold (M)
    QuorumReached --> Executed: executeTransaction()
    Executed --> [*]
```

1. **Submission (`submitTransaction`)**:
   An owner proposes a new transaction by specifying the target contract, value, and calldata payload.
2. **Confirmation (`confirmTransaction`)**:
   Other registered owners inspect the proposed call and confirm it. Each owner can confirm at most once per transaction.
3. **Revocation (`revokeConfirmation`)**:
   Before a transaction is executed, an owner who previously confirmed can retract their confirmation if desired.
4. **Execution (`executeTransaction`)**:
   Once `numConfirmations >= numConfirmationsRequired`, any authorized owner can trigger execution. The contract marks `executed = true` before dispatching the low-level `.call` to protect against reentrancy attacks.

## Governing Freya42 via MultiSig

When `Freya42` ownership is assigned to `MultiSig42`:

### Example: Proposing a Mint
1. An owner encodes the call to `mint(recipient, amount)`:
   ```javascript
   const data = freya42.interface.encodeFunctionData("mint", [recipientAddress, mintAmount]);
   ```
2. The owner submits the proposal to MultiSig (note: `submitTransaction` starts with `0` confirmations and does **not** auto-confirm):
   ```javascript
   await multiSig.submitTransaction(freya42Address, 0, data);
   ```
3. Owners review the transaction index and confirm until the quorum threshold $M$ is met (for example, `owner1` and `owner2` on a 2-of-3 multisig):
   ```javascript
   await multiSig.connect(owner1).confirmTransaction(txIndex);
   await multiSig.connect(owner2).confirmTransaction(txIndex);
   ```
4. Once quorum is satisfied, execution is triggered:
   ```javascript
   await multiSig.executeTransaction(txIndex);
   ```
   `MultiSig42` calls `Freya42.mint(...)` as the authorized contract owner.

### CLI Shortcuts via `Makefile`

The root `Makefile` wraps [`deployment/multisig.js`](../deployment/multisig.js) for common owner-only actions on Sepolia (defaults to the deployed contract addresses; pass `NETWORK=localhost TOKEN=0x...` for local testing):

```bash
make ms-status                                  # inspect Freya42 & MultiSig42 state and queued transactions
make mint TO=0x... AMOUNT=100                   # submit, auto-confirm with configured keys, execute if quorum met
make pause                                      # pause token transfers and minting
make unpause                                    # unpause token transfers and minting
make transfer NEW_OWNER=0x...                   # propose transferOwnership(newOwner)

# Add STEP=1 to any command above to submit without auto-confirming/executing, then run step-by-step:
make ms-confirm TX=0 [SIGNER=2]                 # confirm pending transaction
make ms-revoke TX=0 [SIGNER=1]                  # revoke your confirmation
make ms-execute TX=0 [SIGNER=1]                 # execute once quorum is reached
```

Additional signer keys can be configured in `.env` via `PRIVATE_KEY_2` (or passed inline, e.g. `PRIVATE_KEY_2=0x...`).

## Viewing MultiSig42 on the Explorer

`Freya42` and `MultiSig42` are **two separate smart contracts deployed at two different addresses**. Opening `Freya42` on Sepolia Blockscout only shows `Freya42.sol` in its **Code** tab because `Freya42` does not embed `MultiSig42` — it simply assigns `MultiSig42` as its `owner`.

To inspect `MultiSig42` on [Sepolia Blockscout](https://eth-sepolia.blockscout.com):

1. **Find the MultiSig address** (two ways):
   - Directly from the deployment summary or the root [`README.md`](../README.md).
   - Or from the `Freya42` contract page: open **Contract** → **Read Contract** → call **`owner`** and click/copy the returned address.
2. **Open the MultiSig contract page:**
   ```
   https://eth-sepolia.blockscout.com/address/<MultiSig42_address>
   ```
3. **Inspect the contract:**
   - **Contract → Code**: view the verified `MultiSig42.sol` source code.
   - **Contract → Read Contract**: inspect `getOwners` (authorized signers), `numConfirmationsRequired` (quorum threshold), `getTransactionCount`, and `getTransaction`.
   - **Contract → Write Contract**: connect a signer wallet in MetaMask to call `submitTransaction`, `confirmTransaction`, `revokeConfirmation`, or `executeTransaction`.
4. **Verify the ownership transfer history (optional):**
   On Blockscout, `Freya42`'s `/token/` page only displays token-specific tabs (`Token transfers`, `Holders`, `Contract`). To view its transaction and event history, open the **address** page instead (click the contract address in the header or replace `/token/` with `/address/`):
   ```
   https://eth-sepolia.blockscout.com/address/<Freya42_address>
   ```
   - **Transactions**: locate the `transferOwnership` call immediately after contract creation (you can also open it to inspect its logs).
   - **Logs**: find the `OwnershipTransferred` event where `previousOwner` is the deployer address and `newOwner` is `<MultiSig42_address>` (the first `OwnershipTransferred` event is from `0x000…000` at deployment).

> [!NOTE]
> Each contract must be verified separately on the explorer. If `MultiSig42.sol` does not appear under **Contract → Code**, run:
> ```bash
> make verify-multisig ADDRESS=<MultiSig42_address>
> ```
