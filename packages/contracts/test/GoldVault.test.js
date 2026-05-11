const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("VaultAurum4626", function () {
  const PRICE_DECIMALS = 100000000n;
  const TROY_OUNCE_GRAMS = 31103476800000000000n;
  const ONE_HUNDRED_DOLLARS_PER_GRAM = 311034768000n;
  const ONE_HUNDRED_TWENTY_DOLLARS_PER_GRAM = 373241721600n;

  function goldGramsForAssets(assetAmount, pricePerOunce, assetDecimals = 6) {
    const assetScale = 10n ** BigInt(assetDecimals);
    const assetValuePerOunce = (pricePerOunce * assetScale) / PRICE_DECIMALS;
    return (assetAmount * TROY_OUNCE_GRAMS) / assetValuePerOunce;
  }

  async function deployFixture(initialPrice = 320000000000n) {
    const [owner, user, otherUser] = await ethers.getSigners();

    const usdc = await ethers.deployContract("MockUSDC");
    const usdt = await ethers.deployContract("MockUSDT");
    const oracle = await ethers.deployContract("GoldPriceOracle", [owner.address, initialPrice]);
    const vault = await ethers.deployContract("VaultAurum4626", [
      await usdc.getAddress(),
      await oracle.getAddress(),
      owner.address
    ]);
    const router = await ethers.deployContract("StablecoinRouter", [
      await usdt.getAddress(),
      await usdc.getAddress(),
      await vault.getAddress(),
      owner.address
    ]);

    const seedAmount = ethers.parseUnits("50000", 6);
    const tradeAmount = ethers.parseUnits("1000", 6);

    await usdc.mint(user.address, tradeAmount);
    await usdt.mint(user.address, tradeAmount);
    await usdc.mint(otherUser.address, tradeAmount);
    await usdt.mint(otherUser.address, tradeAmount);
    await usdc.mint(await router.getAddress(), seedAmount);
    await usdt.mint(await router.getAddress(), seedAmount);

    return { owner, user, otherUser, usdc, usdt, oracle, vault, router };
  }

  it("mints VAUR shares from a direct USDC deposit", async function () {
    const initialPrice = 320000000000n;
    const { user, usdc, vault } = await deployFixture(initialPrice);
    const depositAmount = ethers.parseUnits("100", 6);

    await usdc.connect(user).approve(await vault.getAddress(), depositAmount);
    await vault.connect(user).deposit(depositAmount, user.address);

    expect(await vault.balanceOf(user.address)).to.equal(ethers.parseUnits("100", 18));
    expect(await usdc.balanceOf(await vault.getAddress())).to.equal(depositAmount);
    expect(await vault.totalGoldGrams()).to.equal(goldGramsForAssets(depositAmount, initialPrice));
  });

  it("routes USDT into the ERC4626 vault and returns USDT on sell", async function () {
    const { user, usdt, vault, router } = await deployFixture();
    const tradeAmount = ethers.parseUnits("150", 6);

    await usdt.connect(user).approve(await router.getAddress(), tradeAmount);
    await router.connect(user).buyWithUSDT(tradeAmount, user.address);

    const mintedShares = await vault.balanceOf(user.address);
    expect(mintedShares).to.equal(ethers.parseUnits("150", 18));
    expect(await vault.totalGoldGrams()).to.equal(goldGramsForAssets(tradeAmount, 320000000000n));

    await vault.connect(user).approve(await router.getAddress(), mintedShares);
    const beforeSellBalance = await usdt.balanceOf(user.address);
    await router.connect(user).sellToUSDT(mintedShares, user.address);
    const afterSellBalance = await usdt.balanceOf(user.address);

    expect(afterSellBalance).to.be.gte(beforeSellBalance);
    expect(await vault.balanceOf(user.address)).to.equal(0);
    expect(await vault.totalGoldGrams()).to.equal(0);
  });

  it("prices later deposits from the revalued gold inventory", async function () {
    const { owner, user, otherUser, usdc, oracle, vault } = await deployFixture(ONE_HUNDRED_DOLLARS_PER_GRAM);
    const firstDeposit = ethers.parseUnits("100", 6);
    const secondDeposit = ethers.parseUnits("120", 6);

    await usdc.connect(user).approve(await vault.getAddress(), firstDeposit);
    await vault.connect(user).deposit(firstDeposit, user.address);

    expect(await vault.balanceOf(user.address)).to.equal(ethers.parseUnits("100", 18));
    expect(await vault.totalGoldGrams()).to.equal(ethers.parseUnits("1", 18));

    await oracle.connect(owner).setPrice(ONE_HUNDRED_TWENTY_DOLLARS_PER_GRAM);
    expect(await vault.totalAssets()).to.equal(secondDeposit);
    expect(await vault.previewDeposit(secondDeposit)).to.equal(ethers.parseUnits("100", 18));

    await usdc.connect(otherUser).approve(await vault.getAddress(), secondDeposit);
    await vault.connect(otherUser).deposit(secondDeposit, otherUser.address);

    expect(await vault.balanceOf(otherUser.address)).to.equal(ethers.parseUnits("100", 18));
    expect(await vault.totalSupply()).to.equal(ethers.parseUnits("200", 18));
    expect(await vault.totalGoldGrams()).to.equal(ethers.parseUnits("2", 18));
  });
});
