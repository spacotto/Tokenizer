# Deployment

Tooling to deploy the token to BNB Smart Chain Testnet (chainId 97).

1. `npm install`
2. `cp .env.example .env` and fill in `PRIVATE_KEY` (testnet-only wallet!) and `BSCSCAN_API_KEY`.
3. Get test BNB from the [BNB Chain Faucet](https://www.bnbchain.org/en/testnet-faucet).
4. `npm run deploy:testnet`
5. `npm run verify:testnet -- <CONTRACT_ADDRESS> <OWNER_ADDRESS> 1000000`

> No API key or private key may ever appear in clear text in this repository.
