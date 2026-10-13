// Deploys Token42 using the account configured via PRIVATE_KEY in .env.
// Usage: npm run deploy:testnet
const { ethers, network } = require("hardhat");

const INITIAL_SUPPLY = 1_000_000n; // whole tokens

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Network:  ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);

  const token = await ethers.deployContract("Token42", [deployer.address, INITIAL_SUPPLY]);
  await token.waitForDeployment();

  console.log(`Token42 deployed at: ${await token.getAddress()}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
