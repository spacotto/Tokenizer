// Hardhat configuration.
// Paths are remapped so the repository follows the layout required by the
// subject: smart contracts live in `code/`, deployment tooling in `deployment/`.
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Secrets are read from the environment (.env) and NEVER committed.
const { PRIVATE_KEY, BSC_TESTNET_RPC_URL, BSCSCAN_API_KEY } = process.env;

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  paths: {
    sources: "./code",
    tests: "./code/test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  networks: {
    bscTestnet: {
      url: BSC_TESTNET_RPC_URL || "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
      chainId: 97,
      accounts:
        PRIVATE_KEY && /^(0x)?[0-9a-fA-F]{64}$/.test(PRIVATE_KEY)
          ? [PRIVATE_KEY.startsWith("0x") ? PRIVATE_KEY : `0x${PRIVATE_KEY}`]
          : [],
    },
  },
  etherscan: {
    // BscScan uses the Etherscan-compatible verification API.
    apiKey: BSCSCAN_API_KEY || "",
  },
};
