// Helper script to inspect and invoke owner-only Freya42 functions via MultiSig42.
// Intended to be called from the Makefile (e.g. `make mint`, `make pause`, `make ms-status`).
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

require("dotenv").config();
const { ethers, network } = require("hardhat");

const DEFAULT_SEPOLIA_FREYA = "0x6D6B1BDa11c582aBD4097b3e74D5586a3EF4770f";
const DEFAULT_SEPOLIA_MULTISIG = "0x53569570983cd064F77DC5D7A2E4C1a66157ed24";

function isLocalNetwork() {
  return network.name === "localhost" || network.name === "hardhat";
}

function normalizePrivateKey(raw) {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^(0x)?[0-9a-fA-F]{64}$/.test(trimmed)) return null;
  return trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;
}

async function resolveContracts() {
  const freyaAddr =
    (process.env.MS_TOKEN || "").trim() ||
    (process.env.FREYA_ADDRESS || "").trim() ||
    (network.name === "sepolia" ? DEFAULT_SEPOLIA_FREYA : "");

  if (!freyaAddr || !ethers.isAddress(freyaAddr)) {
    throw new Error(
      "Freya42 address is missing or invalid. Pass TOKEN=0x... or set FREYA_ADDRESS in .env."
    );
  }

  const freya = await ethers.getContractAt("Freya42", freyaAddr);

  let multiSigAddr =
    (process.env.MS_MULTISIG || "").trim() ||
    (process.env.MULTISIG_ADDRESS || "").trim();

  if (!multiSigAddr) {
    const onChainOwner = await freya.owner();
    const code = await ethers.provider.getCode(onChainOwner);
    if (code && code !== "0x") {
      multiSigAddr = onChainOwner;
    } else if (network.name === "sepolia") {
      multiSigAddr = DEFAULT_SEPOLIA_MULTISIG;
    }
  }

  if (!multiSigAddr || !ethers.isAddress(multiSigAddr)) {
    throw new Error(
      "MultiSig42 address is missing or invalid. Pass MULTISIG=0x... or set MULTISIG_ADDRESS in .env."
    );
  }

  const multiSig = await ethers.getContractAt("MultiSig42", multiSigAddr);
  return { freya, multiSig, freyaAddr, multiSigAddr };
}

async function loadOwnerSigners(multiSig) {
  let candidates = [];

  if (isLocalNetwork()) {
    candidates = await ethers.getSigners();
  } else {
    const rawKeys = [
      process.env.PRIVATE_KEY,
      process.env.PRIVATE_KEY_2,
      process.env.PRIVATE_KEY_3,
      ...(process.env.MULTISIG_PRIVATE_KEYS || "").split(","),
    ];
    const seen = new Set();
    for (const raw of rawKeys) {
      const key = normalizePrivateKey(raw);
      if (!key) continue;
      const wallet = new ethers.Wallet(key, ethers.provider);
      const lower = wallet.address.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        candidates.push(wallet);
      }
    }
  }

  const owners = [];
  for (const signer of candidates) {
    if (await multiSig.isOwner(signer.address)) {
      owners.push(signer);
    } else if (!isLocalNetwork()) {
      console.warn(
        `[!] Skipping ${signer.address}: not a registered owner of MultiSig42.`
      );
    }
  }
  return { allSigners: candidates, ownerSigners: owners };
}

function pickSigner(ownerSigners, selector) {
  if (!selector) return ownerSigners[0];
  const trimmed = selector.trim();
  if (/^\d+$/.test(trimmed)) {
    const idx = Number.parseInt(trimmed, 10) - 1;
    if (idx < 0 || idx >= ownerSigners.length) {
      throw new Error(
        `SIGNER=${trimmed} is out of range (have ${ownerSigners.length} configured owner signer(s)).`
      );
    }
    return ownerSigners[idx];
  }
  if (ethers.isAddress(trimmed)) {
    const found = ownerSigners.find(
      (s) => s.address.toLowerCase() === trimmed.toLowerCase()
    );
    if (!found) {
      throw new Error(`SIGNER=${trimmed} is not among the configured owner signers.`);
    }
    return found;
  }
  throw new Error(`Invalid SIGNER value: ${trimmed} (use 1-based index or 0x address).`);
}

function parseTxIndex() {
  const raw = (process.env.MS_TX || "").trim();
  if (!/^\d+$/.test(raw)) {
    throw new Error("Transaction index required: pass TX=<number> (e.g. TX=0).");
  }
  return BigInt(raw);
}

function decodeCall(freya, destination, freyaAddr, data) {
  if (destination.toLowerCase() !== freyaAddr.toLowerCase()) {
    return `${data.slice(0, 10)}... (to ${destination})`;
  }
  try {
    const parsed = freya.interface.parseTransaction({ data });
    if (!parsed) return data;
    if (parsed.name === "mint") {
      return `mint(to=${parsed.args[0]}, amount=${ethers.formatUnits(parsed.args[1], 18)} F42)`;
    }
    if (parsed.name === "transferOwnership") {
      return `transferOwnership(newOwner=${parsed.args[0]})`;
    }
    return `${parsed.name}()`;
  } catch {
    return data;
  }
}

function requireAtLeastOneOwner(ownerSigners, allSigners) {
  if (ownerSigners.length > 0) return;
  if (allSigners.length === 0) {
    throw new Error(
      "No valid private keys found. Set PRIVATE_KEY (and optionally PRIVATE_KEY_2, PRIVATE_KEY_3) in .env."
    );
  }
  const addrs = allSigners.map((s) => s.address).join(", ");
  throw new Error(
    `None of the configured signer(s) [${addrs}] is an owner of MultiSig42.`
  );
}

function blockscoutAddressUrl(addr) {
  return `https://eth-sepolia.blockscout.com/address/${addr}?tab=write_contract`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// EIP-7702 delegated EOAs (e.g. MetaMask Smart Accounts) only allow 1 in-flight tx at a time.
// Behind load-balanced public RPCs, the next node can lag briefly after tx.wait() returns.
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
      const isInFlight = msg.includes("in-flight transaction limit");
      if (!isInFlight || attempt === maxAttempts) throw err;
      console.log(`>>> RPC still sees previous tx in-flight; retrying in ${delayMs / 1000}s (${attempt}/${maxAttempts - 1})...`);
      await sleep(delayMs);
    }
  }
}

async function handleStatus(freya, multiSig, freyaAddr, multiSigAddr, ownerSigners) {
  const [name, symbol, decimals, supply, cap, paused, tokenOwner] = await Promise.all([
    freya.name(),
    freya.symbol(),
    freya.decimals(),
    freya.totalSupply(),
    freya.cap(),
    freya.paused(),
    freya.owner(),
  ]);
  const [owners, required, txCount] = await Promise.all([
    multiSig.getOwners(),
    multiSig.numConfirmationsRequired(),
    multiSig.getTransactionCount(),
  ]);

  console.log("==================================================");
  console.log(` Network:         ${network.name}`);
  console.log(` Freya42:         ${freyaAddr} (${name} / ${symbol})`);
  console.log(`   Owner:         ${tokenOwner}${tokenOwner.toLowerCase() === multiSigAddr.toLowerCase() ? " (MultiSig42)" : " (NOT MultiSig42!)"}`);
  console.log(`   Total supply:  ${ethers.formatUnits(supply, decimals)} / ${ethers.formatUnits(cap, decimals)} ${symbol}`);
  console.log(`   Paused:        ${paused}`);
  console.log(` MultiSig42:      ${multiSigAddr}`);
  console.log(`   Quorum:        ${required} of ${owners.length}`);
  console.log("   Owners:");
  for (const addr of owners) {
    const idx = ownerSigners.findIndex((s) => s.address.toLowerCase() === addr.toLowerCase());
    const tag = idx >= 0 ? ` [SIGNER=${idx + 1} configured]` : "";
    console.log(`     - ${addr}${tag}`);
  }
  console.log(`   Transactions:  ${txCount}`);

  for (let i = 0n; i < txCount; i++) {
    const [dest, value, data, executed, numConf] = await multiSig.getTransaction(i);
    const state = executed ? "EXECUTED" : numConf >= required ? "READY" : "PENDING";
    const summary = decodeCall(freya, dest, freyaAddr, data);
    const valStr = value > 0n ? ` value=${ethers.formatEther(value)} ETH` : "";
    console.log(`     [${i}] ${state.padEnd(8)} (${numConf}/${required}) ${summary}${valStr}`);
  }
  console.log("==================================================");
}

async function handlePropose(action, freya, multiSig, freyaAddr, multiSigAddr, ownerSigners, allSigners) {
  requireAtLeastOneOwner(ownerSigners, allSigners);

  const tokenOwner = await freya.owner();
  if (tokenOwner.toLowerCase() !== multiSigAddr.toLowerCase()) {
    throw new Error(
      `Freya42 owner is ${tokenOwner}, not MultiSig42 (${multiSigAddr}).`
    );
  }

  let data;
  let description;

  if (action === "mint") {
    const to = (process.env.MS_TO || "").trim();
    const amountStr = (process.env.MS_AMOUNT || "").trim();
    if (!ethers.isAddress(to) || to === ethers.ZeroAddress) {
      throw new Error("Valid recipient required: pass TO=0x...");
    }
    if (!amountStr) {
      throw new Error("Amount required (in whole/decimal F42 tokens): pass AMOUNT=100");
    }
    const decimals = await freya.decimals();
    const amount = ethers.parseUnits(amountStr, decimals);
    if (amount <= 0n) {
      throw new Error("AMOUNT must be greater than 0.");
    }
    const [supply, cap, paused] = await Promise.all([
      freya.totalSupply(),
      freya.cap(),
      freya.paused(),
    ]);
    if (paused) throw new Error("Freya42 is currently paused. Run `make unpause` first.");
    if (supply + amount > cap) {
      throw new Error(
        `Minting ${amountStr} F42 would exceed cap (${ethers.formatUnits(supply, decimals)} / ${ethers.formatUnits(cap, decimals)}).`
      );
    }
    data = freya.interface.encodeFunctionData("mint", [to, amount]);
    description = `mint(${to}, ${amountStr} F42)`;
  } else if (action === "pause") {
    if (await freya.paused()) {
      throw new Error("Freya42 is already paused.");
    }
    data = freya.interface.encodeFunctionData("pause");
    description = "pause()";
  } else if (action === "unpause") {
    if (!(await freya.paused())) {
      throw new Error("Freya42 is not paused.");
    }
    data = freya.interface.encodeFunctionData("unpause");
    description = "unpause()";
  } else if (action === "transfer-ownership") {
    const newOwner = (process.env.MS_NEW_OWNER || "").trim();
    if (!ethers.isAddress(newOwner) || newOwner === ethers.ZeroAddress) {
      throw new Error("Valid new owner required: pass NEW_OWNER=0x...");
    }
    data = freya.interface.encodeFunctionData("transferOwnership", [newOwner]);
    description = `transferOwnership(${newOwner})`;
  } else {
    throw new Error(`Unknown action: ${action}`);
  }

  const proposer = pickSigner(ownerSigners, process.env.MS_SIGNER);
  const stepOnly = (process.env.MS_STEP || "0").trim() === "1";
  const required = await multiSig.numConfirmationsRequired();

  console.log(`>>> Action:   ${description}`);
  console.log(`>>> Calldata: ${data}`);
  console.log(`>>> Submitting via ${proposer.address}...`);

  const submitTx = await sendWithRetry(() =>
    multiSig.connect(proposer).submitTransaction(freyaAddr, 0, data)
  );
  const receipt = await submitTx.wait();

  let txIndex = null;
  for (const log of receipt.logs) {
    try {
      const parsed = multiSig.interface.parseLog(log);
      if (parsed && parsed.name === "SubmitTransaction") {
        txIndex = parsed.args.txIndex;
        break;
      }
    } catch {
      // ignore logs from other contracts
    }
  }
  if (txIndex === null) {
    txIndex = (await multiSig.getTransactionCount()) - 1n;
  }
  console.log(`>>> Submitted txIndex=${txIndex} (tx: ${submitTx.hash})`);

  if (stepOnly) {
    console.log(`>>> STEP=1: stopping before confirmations.`);
    console.log(`>>> Next: make ms-confirm TX=${txIndex}`);
    return;
  }

  // Confirm with other owner signers before the proposer so a delegated (EIP-7702)
  // account does not send two transactions back-to-back on a lagging public RPC.
  let confirmed = 0n;
  let lastSigner = proposer;
  const otherSigners = ownerSigners.filter(
    (s) => s.address.toLowerCase() !== proposer.address.toLowerCase()
  );
  const orderedSigners = [...otherSigners, proposer];

  for (const signer of orderedSigners) {
    if (confirmed >= required) break;
    console.log(`>>> Confirming txIndex=${txIndex} as ${signer.address}...`);
    const confTx = await sendWithRetry(() =>
      multiSig.connect(signer).confirmTransaction(txIndex)
    );
    await confTx.wait();
    confirmed += 1n;
    lastSigner = signer;
    console.log(`>>> Confirmed (${confirmed}/${required}) (tx: ${confTx.hash})`);
  }

  if (confirmed >= required) {
    const executor =
      ownerSigners.find((s) => s.address.toLowerCase() !== lastSigner.address.toLowerCase()) ||
      proposer;
    console.log(`>>> Quorum reached (${confirmed}/${required}). Executing txIndex=${txIndex} as ${executor.address}...`);
    const execTx = await sendWithRetry(() =>
      multiSig.connect(executor).executeTransaction(txIndex)
    );
    await execTx.wait();
    console.log(`>>> Executed ${description}! (tx: ${execTx.hash})`);
  } else {
    const remaining = required - confirmed;
    console.log(
      `\n>>> Waiting for ${remaining} more confirmation(s) (${confirmed}/${required}).`
    );
    console.log(
      `>>> Set PRIVATE_KEY_2 in .env (or pass inline): make ms-confirm TX=${txIndex} PRIVATE_KEY_2=0x... && make ms-execute TX=${txIndex}`
    );
    if (network.name === "sepolia") {
      console.log(`>>> Or confirm on Blockscout: ${blockscoutAddressUrl(multiSigAddr)}`);
    }
  }
}

async function handleConfirm(multiSig, ownerSigners, allSigners) {
  requireAtLeastOneOwner(ownerSigners, allSigners);
  const txIndex = parseTxIndex();
  const required = await multiSig.numConfirmationsRequired();
  const [, , , executed, numConf] = await multiSig.getTransaction(txIndex);
  if (executed) throw new Error(`txIndex=${txIndex} is already executed.`);

  let signer;
  if ((process.env.MS_SIGNER || "").trim()) {
    signer = pickSigner(ownerSigners, process.env.MS_SIGNER);
    if (await multiSig.isConfirmed(txIndex, signer.address)) {
      throw new Error(`txIndex=${txIndex} is already confirmed by ${signer.address}.`);
    }
  } else {
    for (const candidate of ownerSigners) {
      if (!(await multiSig.isConfirmed(txIndex, candidate.address))) {
        signer = candidate;
        break;
      }
    }
    if (!signer) {
      throw new Error(
        `All ${ownerSigners.length} configured owner signer(s) have already confirmed txIndex=${txIndex} (${numConf}/${required}).`
      );
    }
  }

  console.log(`>>> Confirming txIndex=${txIndex} as ${signer.address}...`);
  const tx = await sendWithRetry(() =>
    multiSig.connect(signer).confirmTransaction(txIndex)
  );
  await tx.wait();
  const newConf = numConf + 1n;
  console.log(`>>> Confirmed (${newConf}/${required}) (tx: ${tx.hash})`);
  if (newConf >= required) {
    console.log(`>>> Quorum reached! Run: make ms-execute TX=${txIndex}`);
  }
}

async function handleRevoke(multiSig, ownerSigners, allSigners) {
  requireAtLeastOneOwner(ownerSigners, allSigners);
  const txIndex = parseTxIndex();
  const [, , , executed] = await multiSig.getTransaction(txIndex);
  if (executed) throw new Error(`txIndex=${txIndex} is already executed.`);

  let signer;
  if ((process.env.MS_SIGNER || "").trim()) {
    signer = pickSigner(ownerSigners, process.env.MS_SIGNER);
    if (!(await multiSig.isConfirmed(txIndex, signer.address))) {
      throw new Error(`txIndex=${txIndex} is not confirmed by ${signer.address}.`);
    }
  } else {
    for (const candidate of ownerSigners) {
      if (await multiSig.isConfirmed(txIndex, candidate.address)) {
        signer = candidate;
        break;
      }
    }
    if (!signer) {
      throw new Error(`None of the configured owner signer(s) have confirmed txIndex=${txIndex}.`);
    }
  }

  console.log(`>>> Revoking confirmation on txIndex=${txIndex} as ${signer.address}...`);
  const tx = await sendWithRetry(() =>
    multiSig.connect(signer).revokeConfirmation(txIndex)
  );
  await tx.wait();
  console.log(`>>> Confirmation revoked (tx: ${tx.hash})`);
}

async function handleExecute(freya, multiSig, freyaAddr, ownerSigners, allSigners) {
  requireAtLeastOneOwner(ownerSigners, allSigners);
  const txIndex = parseTxIndex();
  const required = await multiSig.numConfirmationsRequired();
  const [dest, , data, executed, numConf] = await multiSig.getTransaction(txIndex);
  if (executed) throw new Error(`txIndex=${txIndex} is already executed.`);
  if (numConf < required) {
    throw new Error(
      `Quorum not reached for txIndex=${txIndex} (${numConf}/${required}). Confirm first.`
    );
  }

  const signer = pickSigner(ownerSigners, process.env.MS_SIGNER);
  const summary = decodeCall(freya, dest, freyaAddr, data);
  console.log(`>>> Executing txIndex=${txIndex} (${summary}) as ${signer.address}...`);
  const tx = await sendWithRetry(() =>
    multiSig.connect(signer).executeTransaction(txIndex)
  );
  await tx.wait();
  console.log(`>>> Executed! (tx: ${tx.hash})`);
}

async function main() {
  const action = (process.env.MS_ACTION || "").trim();
  if (!action) {
    throw new Error("MS_ACTION is required.");
  }

  const { freya, multiSig, freyaAddr, multiSigAddr } = await resolveContracts();
  const { allSigners, ownerSigners } = await loadOwnerSigners(multiSig);

  if (action === "status") {
    await handleStatus(freya, multiSig, freyaAddr, multiSigAddr, ownerSigners);
  } else if (action === "confirm") {
    await handleConfirm(multiSig, ownerSigners, allSigners);
  } else if (action === "revoke") {
    await handleRevoke(multiSig, ownerSigners, allSigners);
  } else if (action === "execute") {
    await handleExecute(freya, multiSig, freyaAddr, ownerSigners, allSigners);
  } else {
    await handlePropose(action, freya, multiSig, freyaAddr, multiSigAddr, ownerSigners, allSigners);
  }
}

main().catch((error) => {
  console.error(`\n[ERROR] ${error.shortMessage || error.message}`);
  process.exitCode = 1;
});
