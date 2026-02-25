import { ethers, network } from "hardhat";

/**
 * Deploy ALL VaultPay contracts to Polygon Mainnet
 * V1: VaultPayInvoices
 * V2: FeeManager -> MerchantRegistry -> InvoicesV2 -> Disputes -> Milestones -> YieldEscrow
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("=== VaultPay Full Deployment ===");
  console.log("Deployer:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "MATIC");
  console.log("Network:", network.name);
  console.log("");

  // Real Polygon Mainnet addresses - NO MOCKS
  const USDC = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
  const AAVE_POOL = "0x794a61358D6845594F94dc1DB02A252b5b4814aD";
  const AUSDC = "0x625E7708f30cA75bfd92586e17077590C60eb4cD";
  const FEE_BPS = 50; // 0.5%
  const FEE_RECIPIENT = deployer.address;

  console.log("Using REAL contracts:");
  console.log("  USDC:", USDC);
  console.log("  Aave V3 Pool:", AAVE_POOL);
  console.log("  aUSDC:", AUSDC);
  console.log("");

  // ── V1: VaultPayInvoices ──
  console.log("1/7 Deploying VaultPayInvoices (V1)...");
  const V1 = await ethers.getContractFactory("VaultPayInvoices");
  const v1 = await V1.deploy(USDC, FEE_RECIPIENT, FEE_BPS);
  await v1.waitForDeployment();
  const v1Addr = await v1.getAddress();
  console.log("  ✅ VaultPayInvoices:", v1Addr);

  // ── V2: FeeManager ──
  console.log("2/7 Deploying VaultPayFeeManager...");
  const FM = await ethers.getContractFactory("VaultPayFeeManager");
  const fm = await FM.deploy(FEE_RECIPIENT, FEE_BPS, deployer.address);
  await fm.waitForDeployment();
  const fmAddr = await fm.getAddress();
  console.log("  ✅ VaultPayFeeManager:", fmAddr);

  // ── V2: MerchantRegistry ──
  console.log("3/7 Deploying VaultPayMerchantRegistry...");
  const MR = await ethers.getContractFactory("VaultPayMerchantRegistry");
  const mr = await MR.deploy(deployer.address);
  await mr.waitForDeployment();
  const mrAddr = await mr.getAddress();
  console.log("  ✅ VaultPayMerchantRegistry:", mrAddr);

  // ── V2: InvoicesV2 ──
  console.log("4/7 Deploying VaultPayInvoicesV2...");
  const IV2 = await ethers.getContractFactory("VaultPayInvoicesV2");
  const iv2 = await IV2.deploy(USDC, fmAddr, mrAddr, ethers.ZeroAddress);
  await iv2.waitForDeployment();
  const iv2Addr = await iv2.getAddress();
  console.log("  ✅ VaultPayInvoicesV2:", iv2Addr);

  // ── V2: Disputes ──
  console.log("5/7 Deploying VaultPayDisputes...");
  const DSP = await ethers.getContractFactory("VaultPayDisputes");
  const dsp = await DSP.deploy(iv2Addr, deployer.address);
  await dsp.waitForDeployment();
  const dspAddr = await dsp.getAddress();
  console.log("  ✅ VaultPayDisputes:", dspAddr);

  // Link disputes to InvoicesV2
  console.log("  Linking disputes to InvoicesV2...");
  await iv2.setDisputesContract(dspAddr);
  console.log("  ✅ Linked");

  // ── V2: Milestones ──
  console.log("6/7 Deploying VaultPayMilestones...");
  const MS = await ethers.getContractFactory("VaultPayMilestones");
  const ms = await MS.deploy(USDC, fmAddr, mrAddr);
  await ms.waitForDeployment();
  const msAddr = await ms.getAddress();
  console.log("  ✅ VaultPayMilestones:", msAddr);

  // ── V2: YieldEscrow ──
  console.log("7/7 Deploying VaultPayYieldEscrow...");
  const YE = await ethers.getContractFactory("VaultPayYieldEscrow");
  const ye = await YE.deploy(USDC, AUSDC, AAVE_POOL, FEE_RECIPIENT, FEE_BPS, deployer.address);
  await ye.waitForDeployment();
  const yeAddr = await ye.getAddress();
  console.log("  ✅ VaultPayYieldEscrow:", yeAddr);

  // ── Summary ──
  console.log("");
  console.log("════════════════════════════════════════════");
  console.log("  VaultPay Deployment Complete!");
  console.log("════════════════════════════════════════════");
  console.log("");
  console.log("VITE_INVOICE_CONTRACT_ADDRESS=" + v1Addr);
  console.log("VITE_FEE_MANAGER_ADDRESS=" + fmAddr);
  console.log("VITE_MERCHANT_REGISTRY_ADDRESS=" + mrAddr);
  console.log("VITE_INVOICES_V2_ADDRESS=" + iv2Addr);
  console.log("VITE_DISPUTES_ADDRESS=" + dspAddr);
  console.log("VITE_MILESTONES_ADDRESS=" + msAddr);
  console.log("VITE_YIELD_ESCROW_ADDRESS=" + yeAddr);
  console.log("");
  console.log("Remaining balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "MATIC");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
