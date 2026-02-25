import { ethers, network } from "hardhat";

/**
 * Deploy only VaultPayYieldEscrow to Polygon mainnet
 * The other V2 contracts are already deployed.
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying VaultPayYieldEscrow with account:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "MATIC");
  console.log("Network:", network.name);
  console.log("");

  const USDC_ADDRESS = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
  const AUSDC_ADDRESS = "0x625E7708f30cA75bfd92586e17077590C60eb4cD";
  const AAVE_POOL = "0x794a61358D6845594F94dc1DB02A252b5b4814aD";
  const FEE_RECIPIENT = deployer.address;
  const FEE_BPS = 50; // 0.5%

  console.log("Configuration:");
  console.log("  USDC:", USDC_ADDRESS);
  console.log("  aUSDC:", AUSDC_ADDRESS);
  console.log("  Aave Pool:", AAVE_POOL);
  console.log("  Fee Recipient:", FEE_RECIPIENT);
  console.log("  Fee BPS:", FEE_BPS);
  console.log("");

  console.log("Deploying VaultPayYieldEscrow...");
  const YieldEscrow = await ethers.getContractFactory("VaultPayYieldEscrow");
  const yieldEscrow = await YieldEscrow.deploy(
    USDC_ADDRESS,
    AUSDC_ADDRESS,
    AAVE_POOL,
    FEE_RECIPIENT,
    FEE_BPS,
    deployer.address
  );
  await yieldEscrow.waitForDeployment();
  const yieldEscrowAddress = await yieldEscrow.getAddress();
  
  console.log("");
  console.log("========================================");
  console.log("VaultPayYieldEscrow deployed!");
  console.log("Address:", yieldEscrowAddress);
  console.log("========================================");
  console.log("");
  console.log("Add to .env:");
  console.log(`VITE_YIELD_ESCROW_ADDRESS=${yieldEscrowAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
