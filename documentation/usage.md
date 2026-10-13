# Functions and usage

> TODO: complete once the contract is finalized.

## Public BEP-20 functions
| Function | Description |
|---|---|
| `name()`, `symbol()`, `decimals()` | Token metadata |
| `totalSupply()` | Total number of tokens in existence |
| `balanceOf(account)` | Balance of an address |
| `transfer(to, amount)` | Send tokens from the caller |
| `approve(spender, amount)` | Allow `spender` to spend the caller's tokens |
| `allowance(owner, spender)` | Remaining amount `spender` may spend |
| `transferFrom(from, to, amount)` | Spend an allowance |

## Owner-only functions
See [security.md](security.md).

## Using the token from BscScan
1. Open the contract page on BscScan Testnet → **Contract** tab.
2. **Read Contract**: query balances, supply, owner.
3. **Write Contract**: connect MetaMask, then call `transfer`, `approve`, …

## Adding the token to MetaMask
Import the token with the contract address; the ticker and decimals are filled automatically.
