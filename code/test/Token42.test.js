const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Token42", function () {
  async function deployToken() {
    const [owner, other] = await ethers.getSigners();
    const token = await ethers.deployContract("Token42", [owner.address, 1_000_000n]);
    return { token, owner, other };
  }

  it("assigns the initial supply and ownership to the deployer", async function () {
    const { token, owner } = await deployToken();
    expect(await token.owner()).to.equal(owner.address);
    expect(await token.balanceOf(owner.address)).to.equal(await token.totalSupply());
  });
});
