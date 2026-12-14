// Constructor arguments for verifying MultiSig42 on Sepolia Etherscan via Hardhat:
//   npx hardhat verify --network sepolia --constructor-args deployment/scripts/multisig-args.js <ADDRESS>
require("dotenv").config();

const rawOwners = (process.env.MULTISIG_OWNERS || "").trim();
if (!rawOwners) {
  throw new Error(
    "MULTISIG_OWNERS must be set in .env (comma-separated addresses) to verify MultiSig42."
  );
}

const owners = rawOwners
  .split(",")
  .map((addr) => addr.trim())
  .filter(Boolean);

const rawThreshold = (process.env.MULTISIG_THRESHOLD || "").trim();
const threshold = rawThreshold
  ? Number.parseInt(rawThreshold, 10)
  : Math.min(2, owners.length);

if (!Number.isInteger(threshold) || threshold < 1 || threshold > owners.length) {
  throw new Error(
    `Invalid MULTISIG_THRESHOLD (${rawThreshold}): must be between 1 and ${owners.length}.`
  );
}

module.exports = [owners, threshold];
