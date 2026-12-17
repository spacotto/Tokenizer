# Security Architecture: Ownership & Privileges

This document outlines the security model, access control patterns, and operational boundaries implemented in **Freya42**.

## Access Control & Ownership Pattern

### OpenZeppelin `Ownable`
The token uses OpenZeppelin's standard `Ownable` pattern:
* A single administrative address (`owner`) is granted authority over sensitive functions.
* The deployer address is assigned as the initial owner in the constructor.
* Every privileged function is decorated with the `onlyOwner` modifier, which validates:
  ```solidity
  if (msg.sender != owner()) {
      revert OwnableUnauthorizedAccount(msg.sender);
  }
  ```

### Modifying Ownership
* `transferOwnership(address newOwner)`: Safely reassigns administrative privileges to a new address. This is utilized to transfer control from a single deployer EOA (Externally Owned Account) to the multi-signature contract (`MultiSig42`).
* `renounceOwnership()`: Permanently removes the owner, locking privileged functions forever.

## Privileged Function Matrix

| Function | Access Level | Bounds & Protections | Risk Mitigation |
|---|---|---|---|
| `mint(to, amount)` | `onlyOwner` | Cannot mint to `address(0)`; cannot exceed `cap()`; reverted if paused | Hard cap prevents infinite dilution or runaway inflation. |
| `pause()` | `onlyOwner` | Reverts if already paused | Freezes transfers in case an exploit or upstream incident occurs. |
| `unpause()` | `onlyOwner` | Reverts if not paused | Restores network liquidity once security verified. |
| `transferOwnership(newOwner)` | `onlyOwner` | Cannot transfer to `address(0)` | Allows transitioning to multisig governance. |
| `renounceOwnership()` | `onlyOwner` | Irreversible; sets `owner()` to `address(0)` | Permanently disables all `onlyOwner` functions if ever needed. |

## Defense-in-Depth Supply Constraints

In traditional naive ERC-20 implementations, an owner might have an unrestricted `mint()` function allowing infinite token creation. In **Freya42**, mathematical guardrails exist at the contract level:
* **Immutable Cap:** The maximum cap is set at contract creation (`2,000,000 F42`) and cannot be altered.
* **No Public or Admin `burn()`:** `Freya42` intentionally omits `ERC20Burnable` and exposes no `burn()` function. This minimizes attack surface, prevents accidental permanent loss by holders, guarantees the owner can never confiscate or destroy user balances, and ensures supply cannot be burned and re-minted under the cap.
* **Underflow/Overflow Protection:** Handled natively by Solidity `^0.8.24` and OpenZeppelin's checked arithmetic.

## Multi-Signature Privilege Delegation (MultiSig42)

To eliminate the risk of a compromised private key:
* Control can be transferred to `MultiSig42`.
* Once transferred, no single individual can unilaterally call `mint()`, `pause()`, `unpause()`, or `transferOwnership()`.
* Every privileged action must be submitted as a proposal, confirmed by $M$ independent signer keys, and executed only when quorum is satisfied.

## Secrets Management & Environment Security

* **No Hardcoded Keys:** No private keys or secrets are committed to the codebase.
* **Environment Isolation:** Hardhat reads credentials dynamically from `.env`, which is strictly ignored via `.gitignore`.
* **Disposable Wallets:** Deployments use a dedicated, isolated testnet account containing only faucet-funded Sepolia ETH.
