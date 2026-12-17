# Functions and Usage Guide

This document details the functions available in **Freya42** (`F42`) and provides instructions for interacting with the contract using Sepolia Blockscout and Web3 wallets.

## Public ERC-20 Read Functions (State Inquiries)

These functions do not modify the blockchain state, require no gas, and can be queried instantly by anyone:

| Function | Return Type | Description |
|---|---|---|
| `name()` | `string` | Returns the full token name (`"Freya42"`). |
| `symbol()` | `string` | Returns the token symbol (`"F42"`). |
| `decimals()` | `uint8` | Returns the number of decimals (`18`). |
| `totalSupply()` | `uint256` | Returns the current circulating token supply in wei. |
| `cap()` | `uint256` | Returns the immutable maximum supply ceiling ($2,000,000 \times 10^{18}$). |
| `balanceOf(address account)` | `uint256` | Returns the token balance of `account`. |
| `allowance(address owner, address spender)` | `uint256` | Returns the remaining amount `spender` is authorized to withdraw from `owner`. |
| `owner()` | `address` | Returns the current administrative owner address. |
| `paused()` | `bool` | Returns `true` if transfers are currently paused, `false` otherwise. |

## Public ERC-20 Write Functions (State Modifications)

These functions require a signed transaction and gas payment (Sepolia ETH):

### `transfer(address to, uint256 amount) -> bool`
Transfers `amount` tokens from the caller's balance to `to`.
* **Reverts if:** Caller balance is lower than `amount`, `to` is zero address, or the contract is paused.
* **Emits:** `Transfer(address indexed from, address indexed to, uint256 value)`.

### `approve(address spender, uint256 amount) -> bool`
Authorizes `spender` to withdraw up to `amount` tokens from caller's account via `transferFrom`.
* **Reverts if:** `spender` is zero address.
* **Emits:** `Approval(address indexed owner, address indexed spender, uint256 value)`.

### `transferFrom(address from, address to, uint256 amount) -> bool`
Spends `amount` tokens from `from` account to `to`, deducting from the caller's authorized allowance.
* **Reverts if:** Exceeds allowance, `from` has insufficient balance, or contract is paused.

## Privileged Functions (Owner Only)

Restricted by the `onlyOwner` modifier:

### `mint(address to, uint256 amount)`
Creates new tokens and credits them to `to`.
* **Constraints:** Can only be called by `owner()`. Total supply after minting cannot exceed `cap()`. Contract must not be paused.
* **Emits:** `TokensMinted(address indexed to, uint256 amount)` and `Transfer(address(0), to, amount)`.

### `pause()`
Enters emergency stop state. Halts all token transfers and minting.

### `unpause()`
Restores normal token transfers and minting.

### `transferOwnership(address newOwner)`
Transfers administrative ownership to `newOwner` (e.g. to `MultiSig42`).

### `renounceOwnership()`
Inherited from OpenZeppelin `Ownable`. Permanently sets `owner()` to `address(0)`, irrevocably locking all `onlyOwner` functions.

> [!NOTE]
> Once ownership is transferred to `MultiSig42`, privileged functions must be proposed, confirmed, and executed through the multisig contract (see [`multisig.md`](multisig.md) for the workflow and `Makefile` shortcuts).

## Interacting via Sepolia Blockscout

Once verified on [Sepolia Blockscout](https://eth-sepolia.blockscout.com), you can interact directly via your browser:

1. Navigate to the contract address page on Sepolia Blockscout.
2. Click the **Contract** tab.
3. **Read Contract:** Query public getters (`balanceOf`, `totalSupply`, `paused`, `cap`).
4. **Write Contract:**
   - Click **Connect to Web3** (connect MetaMask).
   - Expand any write function (e.g., `transfer` or `approve`).
   - Fill in parameters, click **Write**, and approve the transaction in MetaMask.

## Adding the Token to MetaMask

1. Open MetaMask and ensure the active network is **Sepolia**.
2. Scroll to the bottom and click **Import tokens**.
3. Paste the deployed contract address into **Token contract address**.
4. The symbol (`F42`) and decimals (`18`) will populate automatically.
5. Click **Add custom token** -> **Import tokens**.
