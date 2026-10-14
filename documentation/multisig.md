# MultiSig Governance (Bonus)

This document describes the design, architecture, and operation of **MultiSig42**, the multi-signature governance contract built in [`code/MultiSig42.sol`](../code/MultiSig42.sol).

---

## 1. Overview & Motivation

In decentralized systems, giving complete ownership of a token contract to a single Externally Owned Account (EOA) introduces a **Single Point of Failure (SPOF)**:
* If the owner's private key is lost, contract administration is lost permanently.
* If the owner's private key is leaked or compromised, an attacker can pause transfers or mint reserve tokens maliciously.

**MultiSig42** solves this by establishing an $M$-of-$N$ threshold consensus mechanism:
* $N$ authorized owner addresses are registered.
* Any transaction proposal requires at least $M$ distinct confirmations before it can be executed.

---

## 2. MultiSig Architecture & Data Structures

### Transaction Struct
```solidity
struct Transaction {
    address destination;      // Target smart contract or recipient
    uint256 value;            // Native cryptocurrency (BNB) attached
    bytes data;               // ABI-encoded calldata for the call
    bool executed;            // True once the transaction has executed
    uint256 numConfirmations; // Count of valid confirmations received
}
```

### Core Mappings & State Variables
* `address[] public owners`: Array of all authorized signer accounts.
* `mapping(address => bool) public isOwner`: Constant-time membership check.
* `uint256 public numConfirmationsRequired`: The quorum threshold ($M$).
* `mapping(uint256 => mapping(address => bool)) public isConfirmed`: Tracks which owners have confirmed which transaction proposals.

---

## 3. Transaction Lifecycle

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

---

## 4. Governing Tokenizer42 via MultiSig

When `Tokenizer42` ownership is assigned to `MultiSig42`:

### Example: Proposing a Mint
1. An owner encodes the call to `mint(recipient, amount)`:
   ```javascript
   const data = tokenizer.interface.encodeFunctionData("mint", [recipientAddress, mintAmount]);
   ```
2. The owner submits the proposal to MultiSig:
   ```javascript
   await multiSig.submitTransaction(tokenizerAddress, 0, data);
   ```
3. Co-owners review the transaction index on BscScan and confirm:
   ```javascript
   await multiSig.connect(owner2).confirmTransaction(txIndex);
   ```
4. Once quorum is satisfied, execution is triggered:
   ```javascript
   await multiSig.executeTransaction(txIndex);
   ```
   `MultiSig42` calls `Tokenizer42.mint(...)` as the authorized contract owner.
