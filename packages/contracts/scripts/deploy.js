const hre = require("hardhat");

async function main() {
  const { ethers } = hre;
  const [deployer] = await ethers.getSigners();

  const initialGoldPrice = BigInt(process.env.INITIAL_XAU_USD || "320000000000");

  const usdc = await ethers.deployContract("MockUSDC");
  await usdc.waitForDeployment();

  const usdt = await ethers.deployContract("MockUSDT");
  await usdt.waitForDeployment();

  const oracle = await ethers.deployContract("GoldPriceOracle", [deployer.address, initialGoldPrice]);
  await oracle.waitForDeployment();

  const vault = await ethers.deployContract("VaultAurum4626", [
    await usdc.getAddress(),
    await oracle.getAddress(),
    deployer.address
  ]);
  await vault.waitForDeployment();

  const router = await ethers.deployContract("StablecoinRouter", [
    await usdt.getAddress(),
    await usdc.getAddress(),
    await vault.getAddress(),
    deployer.address
  ]);
  await router.waitForDeployment();

  const mintAmount = ethers.parseUnits("1000000", 6);
  await (await usdc.mint(deployer.address, mintAmount)).wait();
  await (await usdc.mint(await router.getAddress(), mintAmount)).wait();
  await (await usdt.mint(deployer.address, mintAmount)).wait();
  await (await usdt.mint(await router.getAddress(), mintAmount)).wait();

  console.log("MockUSDC:", await usdc.getAddress());
  console.log("MockUSDT:", await usdt.getAddress());
  console.log("GoldPriceOracle:", await oracle.getAddress());
  console.log("VaultAurum4626:", await vault.getAddress());
  console.log("StablecoinRouter:", await router.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
