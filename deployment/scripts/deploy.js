// Deploys Tokenizer42 and optionally MultiSig42 to the configured network.
// Usage:
//   Local:   npm run deploy:local
//   Testnet: npm run deploy:testnet
const { ethers, network } = require("hardhat");

const INITIAL_SUPPLY = 1_000_000n; // 1,000,000 tokens
const MAX_CAP = 2_000_000n;        // 2,000,000 tokens hard cap

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("==================================================");
  console.log(` Network:          ${network.name} (Chain ID: ${network.config.chainId || "local"})`);
  console.log(` Deployer address: ${deployer.address}`);
  console.log("==================================================");

  // 1. Deploy Tokenizer42
  console.log("\n>>> Deploying Tokenizer42...");
  const Tokenizer42 = await ethers.getContractFactory("Tokenizer42");
  const token = await Tokenizer42.deploy(deployer.address, INITIAL_SUPPLY, MAX_CAP);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`>>> Tokenizer42 deployed to: ${tokenAddress}`);

  // 2. Deploy MultiSig42 (Bonus Governance)
  // For initial demonstration, deployer is configured as the initial owner with threshold 1.
  // Additional signers can be added or initialized.
  console.log("\n>>> Deploying MultiSig42 (Bonus)...");
  const MultiSig42 = await ethers.getContractFactory("MultiSig42");
  const multiSig = await MultiSig42.deploy([deployer.address], 1);
  await multiSig.waitForDeployment();
  const multiSigAddress = await multiSig.getAddress();
  console.log(`>>> MultiSig42 deployed to:  ${multiSigAddress}`);

  console.log("\n==================================================");
  console.log(" DEPLOYMENT SUMMARY");
  console.log("==================================================");
  console.log(` Tokenizer42: ${tokenAddress}`);
  console.log(` MultiSig42:  ${multiSigAddress}`);
  console.log("\nTo verify on BscScan Testnet:");
  console.log(`  make verify ADDRESS=${tokenAddress} OWNER=${deployer.address} SUPPLY=${INITIAL_SUPPLY}`);
  console.log("==================================================\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
