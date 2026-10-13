# Security: ownership and privileges

> TODO: complete once the contract is finalized.

## Ownership
The contract uses OpenZeppelin `Ownable`. The deployer is set as the initial owner.

## Privileged functions
| Function | Who can call | Effect |
|---|---|---|
| `transferOwnership(newOwner)` | owner | Hands control to a new address |
| `renounceOwnership()` | owner | Removes the owner forever (privileged functions become unusable) |

## Secrets management
Private keys and API keys are only read from a git-ignored `.env` file.
