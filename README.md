# Tokenizer
Build your own token — a BEP-20 token on BNB Smart Chain Testnet (42 × BNB Chain project).

## Repository layout
| Path              | Content                                              |
|-------------------|------------------------------------------------------|
| `code/`           | Solidity smart contract(s) and tests                 |
| `deployment/`     | Deployment scripts and instructions                  |
| `documentation/`  | Whitepaper, usage guide, security notes              |

## Choices and reasons
- **Blockchain: BNB Smart Chain Testnet** — EVM-compatible, low fees, free test BNB via the official faucet, and the subject is a partnership with BNB Chain.
- **Standard: BEP-20** — the token standard on BSC (interface-identical to ERC-20).
- **Language: Solidity** — the native smart-contract language of EVM chains.
- **Framework: Hardhat** — local compile/test/deploy workflow in JavaScript, plus built-in BscScan verification.
- **Library: OpenZeppelin Contracts** — audited, standard implementations of ERC-20 and `Ownable`.

## Deployed contract
- **Network:** BNB Smart Chain Testnet (chainId 97)
- **Contract address:** `TBD`
- **Explorer:** `TBD`

## Quick start
```bash
npm install
npm run compile
npm test
```
See [documentation/](documentation/README.md) and [deployment/](deployment/README.md) for more.
