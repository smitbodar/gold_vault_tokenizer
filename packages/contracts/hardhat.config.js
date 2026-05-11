require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config({ path: `${__dirname}/.env` });

const sepoliaUrl = process.env.SEPOLIA_RPC_URL;
const deployerKey = process.env.DEPLOYER_PRIVATE_KEY;

const config = {
  solidity: {
    version: "0.8.28",
    settings: {
      evmVersion: "cancun",
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};

if (sepoliaUrl && deployerKey) {
  config.networks = {
    sepolia: {
      url: sepoliaUrl,
      accounts: [deployerKey]
    }
  };
}

module.exports = config;
