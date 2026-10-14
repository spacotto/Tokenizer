const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MultiSig42 - Bonus Governance Test Suite", function () {
  let multiSig, tokenizer;
  let owner1, owner2, owner3, nonOwner;

  const TO_WEI = (n) => n * (10n ** 18n);

  beforeEach(async function () {
    [owner1, owner2, owner3, nonOwner] = await ethers.getSigners();

    // 1. Deploy MultiSig with 3 owners and 2 required confirmations (2-of-3)
    const MultiSigFactory = await ethers.getContractFactory("MultiSig42");
    multiSig = await MultiSigFactory.deploy(
      [owner1.address, owner2.address, owner3.address],
      2
    );
    await multiSig.waitForDeployment();

    // 2. Deploy Tokenizer42 with initial owner as owner1
    const Tokenizer42Factory = await ethers.getContractFactory("Tokenizer42");
    tokenizer = await Tokenizer42Factory.deploy(
      owner1.address,
      1_000_000n,
      2_000_000n
    );
    await tokenizer.waitForDeployment();

    // 3. Hand over ownership of Tokenizer42 to the MultiSig contract
    await tokenizer.transferOwnership(await multiSig.getAddress());
  });

  describe("1. MultiSig Initialization", function () {
    it("should initialize owners and confirmation threshold correctly", async function () {
      const ownersList = await multiSig.getOwners();
      expect(ownersList).to.have.lengthOf(3);
      expect(ownersList).to.include(owner1.address);
      expect(ownersList).to.include(owner2.address);
      expect(ownersList).to.include(owner3.address);

      expect(await multiSig.numConfirmationsRequired()).to.equal(2);
      expect(await multiSig.isOwner(owner1.address)).to.be.true;
      expect(await multiSig.isOwner(nonOwner.address)).to.be.false;
    });

    it("should verify Tokenizer42 is now owned by MultiSig42", async function () {
      expect(await tokenizer.owner()).to.equal(await multiSig.getAddress());
    });

    it("should reject deployment with invalid thresholds", async function () {
      const MultiSigFactory = await ethers.getContractFactory("MultiSig42");
      await expect(
        MultiSigFactory.deploy([owner1.address], 0)
      ).to.be.revertedWith("MultiSig42: invalid confirmation threshold");

      await expect(
        MultiSigFactory.deploy([owner1.address], 2)
      ).to.be.revertedWith("MultiSig42: invalid confirmation threshold");
    });
  });

  describe("2. Proposal, Confirmation & Quorum Execution", function () {
    it("should allow an owner to propose a transaction", async function () {
      const mintAmount = TO_WEI(10_000n);
      const data = tokenizer.interface.encodeFunctionData("mint", [
        owner2.address,
        mintAmount,
      ]);

      await expect(
        multiSig.connect(owner1).submitTransaction(await tokenizer.getAddress(), 0, data)
      )
        .to.emit(multiSig, "SubmitTransaction")
        .withArgs(owner1.address, 0, await tokenizer.getAddress(), 0, data);

      const tx = await multiSig.getTransaction(0);
      expect(tx.destination).to.equal(await tokenizer.getAddress());
      expect(tx.executed).to.be.false;
      expect(tx.numConfirmations).to.equal(0);
    });

    it("should prevent non-owners from proposing, confirming, or executing", async function () {
      const data = "0x";
      await expect(
        multiSig.connect(nonOwner).submitTransaction(owner1.address, 0, data)
      ).to.be.revertedWith("MultiSig42: caller is not an owner");

      // Valid proposal by owner1
      await multiSig.connect(owner1).submitTransaction(owner1.address, 0, data);

      await expect(
        multiSig.connect(nonOwner).confirmTransaction(0)
      ).to.be.revertedWith("MultiSig42: caller is not an owner");

      await expect(
        multiSig.connect(nonOwner).executeTransaction(0)
      ).to.be.revertedWith("MultiSig42: caller is not an owner");
    });

    it("should require 2 confirmations before executing a mint on Tokenizer42", async function () {
      const mintAmount = TO_WEI(50_000n);
      const data = tokenizer.interface.encodeFunctionData("mint", [
        owner3.address,
        mintAmount,
      ]);

      // 1. Submit proposal
      await multiSig.connect(owner1).submitTransaction(await tokenizer.getAddress(), 0, data);

      // 2. Owner1 confirms (1 of 2)
      await multiSig.connect(owner1).confirmTransaction(0);

      // Attempt execution before threshold reached -> should fail
      await expect(
        multiSig.connect(owner1).executeTransaction(0)
      ).to.be.revertedWith("MultiSig42: quorum not reached");

      // 3. Owner2 confirms (2 of 2 threshold reached)
      await multiSig.connect(owner2).confirmTransaction(0);

      // 4. Execution succeeds
      await expect(multiSig.connect(owner1).executeTransaction(0))
        .to.emit(multiSig, "ExecuteTransaction")
        .withArgs(owner1.address, 0);

      // Verify execution effects on Tokenizer42
      expect(await tokenizer.balanceOf(owner3.address)).to.equal(mintAmount);
      const tx = await multiSig.getTransaction(0);
      expect(tx.executed).to.be.true;
    });

    it("should allow revoking a confirmation", async function () {
      const data = "0x";
      await multiSig.connect(owner1).submitTransaction(owner1.address, 0, data);

      await multiSig.connect(owner1).confirmTransaction(0);
      let tx = await multiSig.getTransaction(0);
      expect(tx.numConfirmations).to.equal(1);

      await multiSig.connect(owner1).revokeConfirmation(0);
      tx = await multiSig.getTransaction(0);
      expect(tx.numConfirmations).to.equal(0);
    });

    it("should prevent double execution of the same transaction", async function () {
      const data = tokenizer.interface.encodeFunctionData("pause");

      await multiSig.connect(owner1).submitTransaction(await tokenizer.getAddress(), 0, data);
      await multiSig.connect(owner1).confirmTransaction(0);
      await multiSig.connect(owner2).confirmTransaction(0);

      // First execution succeeds
      await multiSig.connect(owner1).executeTransaction(0);
      expect(await tokenizer.paused()).to.be.true;

      // Second execution reverts
      await expect(
        multiSig.connect(owner1).executeTransaction(0)
      ).to.be.revertedWith("MultiSig42: transaction already executed");
    });
  });
});
