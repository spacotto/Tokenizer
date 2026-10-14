const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Tokenizer42 - Smart Contract Test Suite", function () {
  let tokenizer;
  let owner, user1, user2, unauthorized;

  const INITIAL_SUPPLY = 1_000_000n; // 1M tokens
  const MAX_CAP = 2_000_000n;        // 2M tokens cap
  const DECIMALS = 18n;
  const TO_WEI = (n) => n * (10n ** DECIMALS);

  beforeEach(async function () {
    [owner, user1, user2, unauthorized] = await ethers.getSigners();

    const Tokenizer42Factory = await ethers.getContractFactory("Tokenizer42");
    tokenizer = await Tokenizer42Factory.deploy(
      owner.address,
      INITIAL_SUPPLY,
      MAX_CAP
    );
    await tokenizer.waitForDeployment();
  });

  describe("1. Deployment & Metadata", function () {
    it("should set name containing '42' and symbol 'TK42'", async function () {
      expect(await tokenizer.name()).to.equal("Tokenizer42");
      expect(await tokenizer.symbol()).to.equal("TK42");
      expect(await tokenizer.name()).to.include("42");
    });

    it("should set correct decimals (18)", async function () {
      expect(await tokenizer.decimals()).to.equal(18);
    });

    it("should mint initial supply to owner and set cap", async function () {
      expect(await tokenizer.totalSupply()).to.equal(TO_WEI(INITIAL_SUPPLY));
      expect(await tokenizer.cap()).to.equal(TO_WEI(MAX_CAP));
      expect(await tokenizer.balanceOf(owner.address)).to.equal(TO_WEI(INITIAL_SUPPLY));
    });

    it("should assign deployer as the initial owner", async function () {
      expect(await tokenizer.owner()).to.equal(owner.address);
    });

    it("should revert deployment if initial supply exceeds cap", async function () {
      const Tokenizer42Factory = await ethers.getContractFactory("Tokenizer42");
      await expect(
        Tokenizer42Factory.deploy(owner.address, 3_000_000n, 2_000_000n)
      ).to.be.revertedWith("Tokenizer42: initial supply exceeds cap");
    });

    it("should revert deployment if owner is zero address", async function () {
      const Tokenizer42Factory = await ethers.getContractFactory("Tokenizer42");
      await expect(
        Tokenizer42Factory.deploy(ethers.ZeroAddress, 1_000_000n, 2_000_000n)
      ).to.be.revertedWithCustomError(Tokenizer42Factory, "OwnableInvalidOwner");
    });
  });

  describe("2. Standard Transfers & Allowances", function () {
    it("should transfer tokens between accounts", async function () {
      const transferAmount = TO_WEI(100n);
      await expect(tokenizer.transfer(user1.address, transferAmount))
        .to.emit(tokenizer, "Transfer")
        .withArgs(owner.address, user1.address, transferAmount);

      expect(await tokenizer.balanceOf(user1.address)).to.equal(transferAmount);
      expect(await tokenizer.balanceOf(owner.address)).to.equal(TO_WEI(INITIAL_SUPPLY) - transferAmount);
    });

    it("should revert transfer if balance is insufficient", async function () {
      const excessiveAmount = TO_WEI(500n);
      await expect(
        tokenizer.connect(unauthorized).transfer(user1.address, excessiveAmount)
      ).to.be.revertedWithCustomError(tokenizer, "ERC20InsufficientBalance");
    });

    it("should handle approvals and transferFrom allowance mechanism", async function () {
      const approvedAmount = TO_WEI(300n);
      await expect(tokenizer.approve(user1.address, approvedAmount))
        .to.emit(tokenizer, "Approval")
        .withArgs(owner.address, user1.address, approvedAmount);

      expect(await tokenizer.allowance(owner.address, user1.address)).to.equal(approvedAmount);

      // User1 spends on behalf of owner
      const spentAmount = TO_WEI(150n);
      await tokenizer.connect(user1).transferFrom(owner.address, user2.address, spentAmount);

      expect(await tokenizer.balanceOf(user2.address)).to.equal(spentAmount);
      expect(await tokenizer.allowance(owner.address, user1.address)).to.equal(approvedAmount - spentAmount);
    });

    it("should revert transferFrom if allowance is exceeded", async function () {
      await tokenizer.approve(user1.address, TO_WEI(50n));
      await expect(
        tokenizer.connect(user1).transferFrom(owner.address, user2.address, TO_WEI(100n))
      ).to.be.revertedWithCustomError(tokenizer, "ERC20InsufficientAllowance");
    });
  });

  describe("3. Security & Access Control: Minting & Supply Cap", function () {
    it("should allow the owner to mint tokens within the cap", async function () {
      const mintAmount = TO_WEI(500_000n);
      await expect(tokenizer.mint(user1.address, mintAmount))
        .to.emit(tokenizer, "TokensMinted")
        .withArgs(user1.address, mintAmount);

      expect(await tokenizer.balanceOf(user1.address)).to.equal(mintAmount);
      expect(await tokenizer.totalSupply()).to.equal(TO_WEI(1_500_000n));
    });

    it("should reject minting when called by a non-owner", async function () {
      await expect(
        tokenizer.connect(unauthorized).mint(unauthorized.address, TO_WEI(100n))
      ).to.be.revertedWithCustomError(tokenizer, "OwnableUnauthorizedAccount");
    });

    it("should revert minting if attempting to mint to the zero address", async function () {
      await expect(
        tokenizer.mint(ethers.ZeroAddress, TO_WEI(100n))
      ).to.be.revertedWith("Tokenizer42: cannot mint to zero address");
    });

    it("should reject minting when total supply would exceed the max cap", async function () {
      // 1M already minted, cap is 2M. Attempting to mint 1,000,001 should revert.
      const excessMint = TO_WEI(1_000_001n);
      await expect(
        tokenizer.mint(user1.address, excessMint)
      ).to.be.revertedWithCustomError(tokenizer, "ERC20ExceededCap");
    });
  });

  describe("4. Security: Emergency Pausable Mechanism", function () {
    it("should allow owner to pause and unpause", async function () {
      expect(await tokenizer.paused()).to.equal(false);

      await tokenizer.pause();
      expect(await tokenizer.paused()).to.equal(true);

      await tokenizer.unpause();
      expect(await tokenizer.paused()).to.equal(false);
    });

    it("should prevent non-owners from calling pause or unpause", async function () {
      await expect(
        tokenizer.connect(unauthorized).pause()
      ).to.be.revertedWithCustomError(tokenizer, "OwnableUnauthorizedAccount");

      await tokenizer.pause();

      await expect(
        tokenizer.connect(unauthorized).unpause()
      ).to.be.revertedWithCustomError(tokenizer, "OwnableUnauthorizedAccount");
    });

    it("should block token transfers when paused", async function () {
      await tokenizer.pause();

      await expect(
        tokenizer.transfer(user1.address, TO_WEI(10n))
      ).to.be.revertedWithCustomError(tokenizer, "EnforcedPause");
    });

    it("should block minting operations when paused", async function () {
      await tokenizer.pause();

      await expect(
        tokenizer.mint(user1.address, TO_WEI(10n))
      ).to.be.revertedWithCustomError(tokenizer, "EnforcedPause");
    });

    it("should restore transfers once unpaused", async function () {
      await tokenizer.pause();
      await tokenizer.unpause();

      await expect(tokenizer.transfer(user1.address, TO_WEI(10n)))
        .to.emit(tokenizer, "Transfer");
      expect(await tokenizer.balanceOf(user1.address)).to.equal(TO_WEI(10n));
    });
  });

  describe("5. Ownership Management", function () {
    it("should allow owner to transfer ownership", async function () {
      await tokenizer.transferOwnership(user1.address);
      expect(await tokenizer.owner()).to.equal(user1.address);

      // Previous owner can no longer mint
      await expect(
        tokenizer.mint(owner.address, TO_WEI(100n))
      ).to.be.revertedWithCustomError(tokenizer, "OwnableUnauthorizedAccount");

      // New owner can mint
      await expect(
        tokenizer.connect(user1).mint(user1.address, TO_WEI(100n))
      ).to.emit(tokenizer, "TokensMinted");
    });

    it("should prevent non-owners from transferring ownership", async function () {
      await expect(
        tokenizer.connect(unauthorized).transferOwnership(unauthorized.address)
      ).to.be.revertedWithCustomError(tokenizer, "OwnableUnauthorizedAccount");
    });
  });
});
