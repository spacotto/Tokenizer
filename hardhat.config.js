// Hardhat configuration.
// Paths are remapped so the repository follows the layout required by the
// subject: smart contracts live in `code/`, deployment tooling in `deployment/`.
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Secrets are read from the environment (.env) and NEVER committed.
const { PRIVATE_KEY, SEPOLIA_RPC_URL } = process.env;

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
    sepolia: {
      url: SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
      chainId: 11155111,
      accounts:
        PRIVATE_KEY && /^(0x)?[0-9a-fA-F]{64}$/.test(PRIVATE_KEY)
          ? [PRIVATE_KEY.startsWith("0x") ? PRIVATE_KEY : `0x${PRIVATE_KEY}`]
          : [],
    },
  },
  etherscan: {
    // Blockscout is open-source and requires no API key (Hardhat expects a non-empty placeholder).
    apiKey: {
      sepolia: "empty",
    },
    customChains: [
      {
        network: "sepolia",
        chainId: 11155111,
        urls: {
          apiURL: "https://eth-sepolia.blockscout.com/api",
          browserURL: "https://eth-sepolia.blockscout.com",
        },
      },
    ],
  },
  sourcify: {
    enabled: false,
  },
};
