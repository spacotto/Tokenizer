// Deploys Freya42 and MultiSig42 to the configured network, then transfers
// Freya42 ownership to MultiSig42 so privileged actions require quorum approval.
//
// Usage:
//   Local:   npm run deploy:local
//   Testnet: npm run deploy:testnet
const { ethers, network } = require("hardhat");

const INITIAL_SUPPLY = 1_000_000n; // 1,000,000 tokens
const MAX_CAP = 2_000_000n;        // 2,000,000 tokens hard cap

function resolveMultiSigConfig(deployerAddress) {
  const rawOwners = (process.env.MULTISIG_OWNERS || "").trim();

  if (!rawOwners) {
    console.warn(
      "\n[!] MULTISIG_OWNERS is not set in .env — falling back to 1-of-1 with deployer address."
    );
    console.warn(
      "    For testnet deployment, set MULTISIG_OWNERS (comma-separated) and MULTISIG_THRESHOLD in .env."
    );
    return { owners: [deployerAddress], threshold: 1 };
  }

  const owners = rawOwners
    .split(",")
    .map((addr) => addr.trim())
    .filter(Boolean);

  if (owners.length === 0) {
    throw new Error("MULTISIG_OWNERS is empty after parsing.");
  }

  const seen = new Set();
  for (const addr of owners) {
    if (!ethers.isAddress(addr)) {
      throw new Error(`Invalid address in MULTISIG_OWNERS: ${addr}`);
    }
    const normalized = addr.toLowerCase();
    if (seen.has(normalized)) {
      throw new Error(`Duplicate address in MULTISIG_OWNERS: ${addr}`);
    }
    seen.add(normalized);
  }

  const rawThreshold = (process.env.MULTISIG_THRESHOLD || "").trim();
  const threshold = rawThreshold
    ? Number.parseInt(rawThreshold, 10)
    : Math.min(2, owners.length);

  if (!Number.isInteger(threshold) || threshold < 1 || threshold > owners.length) {
    throw new Error(
      `Invalid MULTISIG_THRESHOLD (${rawThreshold}): must be an integer between 1 and ${owners.length}.`
    );
  }

  return { owners, threshold };
}

async function main() {
  const [deployer] = await ethers.getSigners();
  const { owners, threshold } = resolveMultiSigConfig(deployer.address);

  // Track nonce explicitly so load-balanced public RPCs cannot return a stale
  // nonce between back-to-back transactions (e.g. "nonce too low").
  let nonce = await ethers.provider.getTransactionCount(deployer.address, "pending");

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function sendWithRetry(sendFn, maxAttempts = 8, delayMs = 4000) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await sendFn();
      } catch (err) {
        const msg = [
          err.shortMessage,
          err.message,
          err.error && err.error.message,
          err.info && err.info.error && err.info.error.message,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const retryable = msg.includes("in-flight transaction limit");
        if (!retryable || attempt === maxAttempts) throw err;
        console.log(
          `    RPC still sees previous tx in-flight; retrying in ${delayMs / 1000}s (${attempt}/${maxAttempts - 1})...`
        );
        await sleep(delayMs);
      }
    }
  }

  console.log("==================================================");
  console.log(` Network:          ${network.name} (Chain ID: ${network.config.chainId || "local"})`);
  console.log(` Deployer address: ${deployer.address}`);
  console.log(` MultiSig owners:  ${owners.join(", ")}`);
  console.log(` MultiSig quorum:  ${threshold} of ${owners.length}`);
  console.log("==================================================");

  // 1. Deploy Freya42 (initial supply minted to deployer)
  console.log("\n>>> Deploying Freya42...");
  const Freya42 = await ethers.getContractFactory("Freya42");
  const tokenNonce = nonce++;
  const token = await sendWithRetry(() =>
    Freya42.deploy(deployer.address, INITIAL_SUPPLY, MAX_CAP, { nonce: tokenNonce })
  );
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`>>> Freya42 deployed to: ${tokenAddress}`);

  // 2. Deploy MultiSig42 (Bonus Governance)
  console.log("\n>>> Deploying MultiSig42 (Bonus)...");
  const MultiSig42 = await ethers.getContractFactory("MultiSig42");
  const multiSigNonce = nonce++;
  const multiSig = await sendWithRetry(() =>
    MultiSig42.deploy(owners, threshold, { nonce: multiSigNonce })
  );
  await multiSig.waitForDeployment();
  const multiSigAddress = await multiSig.getAddress();
  console.log(`>>> MultiSig42 deployed to: ${multiSigAddress}`);

  // 3. Transfer Freya42 ownership to MultiSig42
  console.log("\n>>> Transferring Freya42 ownership to MultiSig42...");
  const transferNonce = nonce++;
  const transferTx = await sendWithRetry(() =>
    token.transferOwnership(multiSigAddress, { nonce: transferNonce })
  );
  await transferTx.wait();
  const currentOwner = await token.owner();
  console.log(`>>> Freya42 owner is now: ${currentOwner}`);

  console.log("\n==================================================");
  console.log(" DEPLOYMENT SUMMARY");
  console.log("==================================================");
  console.log(` Freya42:        ${tokenAddress}`);
  console.log(` MultiSig42:     ${multiSigAddress}`);
  console.log(` Freya42 owner:  ${currentOwner}`);
  console.log(` Quorum:         ${threshold} of ${owners.length}`);
  if (network.name !== "localhost" && network.name !== "hardhat") {
    console.log("\nTo verify on Sepolia Blockscout (no API key needed):");
    console.log(
      `  make verify ADDRESS=${tokenAddress} OWNER=${deployer.address} SUPPLY=${INITIAL_SUPPLY} CAP=${MAX_CAP}`
    );
    console.log(`  make verify-multisig ADDRESS=${multiSigAddress}`);
  } else {
    console.log("\n(Local network deployment — explorer verification is skipped.)");
  }
  console.log("==================================================\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
