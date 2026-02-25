import { expect } from "chai";
import { ethers } from "hardhat";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("VaultPayYieldEscrow", function () {
  let yieldEscrow: any;
  let mockUsdc: any;
  let mockAToken: any;
  let mockAavePool: any;
  let admin: SignerWithAddress;
  let merchant: SignerWithAddress;
  let payer: SignerWithAddress;
  let feeRecipient: SignerWithAddress;
  let other: SignerWithAddress;

  const PROTOCOL_FEE_BPS = 50; // 0.5%
  const ESCROW_AMOUNT = ethers.parseUnits("1000", 6); // 1000 USDC
  const YIELD_AMOUNT = ethers.parseUnits("10", 6); // 10 USDC yield

  beforeEach(async function () {
    [admin, merchant, payer, feeRecipient, other] = await ethers.getSigners();

    // Deploy Mock USDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUsdc = await MockUSDC.deploy();
    await mockUsdc.waitForDeployment();

    // Deploy Mock aToken
    const MockAToken = await ethers.getContractFactory("MockAToken");
    mockAToken = await MockAToken.deploy(await mockUsdc.getAddress());
    await mockAToken.waitForDeployment();

    // Deploy Mock Aave Pool
    const MockAavePool = await ethers.getContractFactory("MockAavePool");
    mockAavePool = await MockAavePool.deploy(
      await mockUsdc.getAddress(),
      await mockAToken.getAddress()
    );
    await mockAavePool.waitForDeployment();

    // Deploy YieldEscrow
    const YieldEscrow = await ethers.getContractFactory("VaultPayYieldEscrow");
    yieldEscrow = await YieldEscrow.deploy(
      await mockUsdc.getAddress(),
      await mockAToken.getAddress(),
      await mockAavePool.getAddress(),
      feeRecipient.address,
      PROTOCOL_FEE_BPS,
      admin.address
    );
    await yieldEscrow.waitForDeployment();

    // Mint USDC to payer
    await mockUsdc.mint(payer.address, ethers.parseUnits("100000", 6));
    // Mint USDC to Aave pool (to cover yield withdrawals)
    await mockUsdc.mint(await mockAavePool.getAddress(), ethers.parseUnits("100000", 6));
    // Approve YieldEscrow to spend payer's USDC
    await mockUsdc.connect(payer).approve(await yieldEscrow.getAddress(), ethers.MaxUint256);
  });

  describe("Deployment", function () {
    it("should set correct USDC token", async function () {
      expect(await yieldEscrow.usdc()).to.equal(await mockUsdc.getAddress());
    });

    it("should set correct aToken", async function () {
      expect(await yieldEscrow.aUsdc()).to.equal(await mockAToken.getAddress());
    });

    it("should set correct Aave pool", async function () {
      expect(await yieldEscrow.aavePool()).to.equal(await mockAavePool.getAddress());
    });

    it("should set correct fee recipient", async function () {
      expect(await yieldEscrow.feeRecipient()).to.equal(feeRecipient.address);
    });

    it("should set correct protocol fee", async function () {
      expect(await yieldEscrow.protocolFeeBps()).to.equal(PROTOCOL_FEE_BPS);
    });

    it("should set admin roles", async function () {
      const ADMIN_ROLE = await yieldEscrow.ADMIN_ROLE();
      expect(await yieldEscrow.hasRole(ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("should revert with zero USDC address", async function () {
      const YieldEscrow = await ethers.getContractFactory("VaultPayYieldEscrow");
      await expect(
        YieldEscrow.deploy(ethers.ZeroAddress, await mockAToken.getAddress(), await mockAavePool.getAddress(), feeRecipient.address, PROTOCOL_FEE_BPS, admin.address)
      ).to.be.revertedWithCustomError(yieldEscrow, "InvalidAddress");
    });

    it("should revert with fee too high", async function () {
      const YieldEscrow = await ethers.getContractFactory("VaultPayYieldEscrow");
      await expect(
        YieldEscrow.deploy(await mockUsdc.getAddress(), await mockAToken.getAddress(), await mockAavePool.getAddress(), feeRecipient.address, 200, admin.address)
      ).to.be.revertedWithCustomError(yieldEscrow, "FeeTooHigh");
    });
  });

  describe("Create Escrow", function () {
    it("should create escrow with correct parameters", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test escrow"));
      const tx = await yieldEscrow.connect(merchant).createEscrow(
        ESCROW_AMOUNT, memoHash, "ipfs://abc", "Test payment"
      );
      await tx.wait();

      const escrow = await yieldEscrow.getEscrow(1n);
      expect(escrow.id).to.equal(1n);
      expect(escrow.merchant).to.equal(merchant.address);
      expect(escrow.principal).to.equal(ESCROW_AMOUNT);
      expect(escrow.status).to.equal(0); // Active
      expect(escrow.description).to.equal("Test payment");
    });

    it("should emit EscrowCreated event", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await expect(
        yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test")
      ).to.emit(yieldEscrow, "EscrowCreated");
    });

    it("should increment escrow ID", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "First");
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Second");
      
      const escrow1 = await yieldEscrow.getEscrow(1n);
      const escrow2 = await yieldEscrow.getEscrow(2n);
      expect(escrow1.description).to.equal("First");
      expect(escrow2.description).to.equal("Second");
    });

    it("should revert with zero amount", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await expect(
        yieldEscrow.connect(merchant).createEscrow(0, memoHash, "", "Test")
      ).to.be.revertedWithCustomError(yieldEscrow, "InvalidAmount");
    });

    it("should track merchant escrows", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      
      const merchantEscrows = await yieldEscrow.getMerchantEscrows(merchant.address);
      expect(merchantEscrows.length).to.equal(1);
      expect(merchantEscrows[0]).to.equal(1n);
    });
  });

  describe("Fund Escrow", function () {
    beforeEach(async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
    });

    it("should fund escrow and deposit to Aave", async function () {
      const payerBalBefore = await mockUsdc.balanceOf(payer.address);
      
      await yieldEscrow.connect(payer).fundEscrow(1n);
      
      const payerBalAfter = await mockUsdc.balanceOf(payer.address);
      expect(payerBalBefore - payerBalAfter).to.equal(ESCROW_AMOUNT);
      
      const escrow = await yieldEscrow.getEscrow(1n);
      expect(escrow.payer).to.equal(payer.address);
    });

    it("should emit EscrowFunded event", async function () {
      await expect(
        yieldEscrow.connect(payer).fundEscrow(1n)
      ).to.emit(yieldEscrow, "EscrowFunded");
    });

    it("should update totalDeposited", async function () {
      await yieldEscrow.connect(payer).fundEscrow(1n);
      expect(await yieldEscrow.totalDeposited()).to.equal(ESCROW_AMOUNT);
    });

    it("should revert funding non-existent escrow", async function () {
      await expect(
        yieldEscrow.connect(payer).fundEscrow(999n)
      ).to.be.revertedWithCustomError(yieldEscrow, "EscrowNotFound");
    });

    it("should revert double funding", async function () {
      await yieldEscrow.connect(payer).fundEscrow(1n);
      await expect(
        yieldEscrow.connect(payer).fundEscrow(1n)
      ).to.be.revertedWithCustomError(yieldEscrow, "AlreadyFunded");
    });

    it("should track payer escrows", async function () {
      await yieldEscrow.connect(payer).fundEscrow(1n);
      const payerEscrows = await yieldEscrow.getPayerEscrows(payer.address);
      expect(payerEscrows.length).to.equal(1);
    });
  });

  describe("Release Escrow", function () {
    beforeEach(async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      await yieldEscrow.connect(payer).fundEscrow(1n);
    });

    it("should release principal to merchant (minus fee)", async function () {
      const merchantBalBefore = await mockUsdc.balanceOf(merchant.address);
      
      await yieldEscrow.connect(merchant).release(1n);
      
      const merchantBalAfter = await mockUsdc.balanceOf(merchant.address);
      const protocolFee = (ESCROW_AMOUNT * BigInt(PROTOCOL_FEE_BPS)) / 10000n;
      const expectedMerchantAmount = ESCROW_AMOUNT - protocolFee;
      
      // Merchant gets principal minus fee (no yield in this case since no time passed)
      expect(merchantBalAfter - merchantBalBefore).to.equal(expectedMerchantAmount);
    });

    it("should send protocol fee to fee recipient", async function () {
      const feeBalBefore = await mockUsdc.balanceOf(feeRecipient.address);
      
      await yieldEscrow.connect(merchant).release(1n);
      
      const feeBalAfter = await mockUsdc.balanceOf(feeRecipient.address);
      const protocolFee = (ESCROW_AMOUNT * BigInt(PROTOCOL_FEE_BPS)) / 10000n;
      
      expect(feeBalAfter - feeBalBefore).to.equal(protocolFee);
    });

    it("should emit EscrowReleased event", async function () {
      await expect(
        yieldEscrow.connect(merchant).release(1n)
      ).to.emit(yieldEscrow, "EscrowReleased");
    });

    it("should set escrow status to Released", async function () {
      await yieldEscrow.connect(merchant).release(1n);
      const escrow = await yieldEscrow.getEscrow(1n);
      expect(escrow.status).to.equal(1); // Released
    });

    it("should release with yield split (80/20)", async function () {
      // Simulate yield by minting extra aTokens to yield escrow
      await mockAavePool.simulateYield(await yieldEscrow.getAddress(), YIELD_AMOUNT);
      // Also mint extra USDC to pool to cover the yield withdrawal
      await mockUsdc.mint(await mockAavePool.getAddress(), YIELD_AMOUNT);

      const merchantBalBefore = await mockUsdc.balanceOf(merchant.address);
      const feeBalBefore = await mockUsdc.balanceOf(feeRecipient.address);

      await yieldEscrow.connect(merchant).release(1n);

      const merchantBalAfter = await mockUsdc.balanceOf(merchant.address);
      const feeBalAfter = await mockUsdc.balanceOf(feeRecipient.address);

      // Protocol fee on principal
      const protocolFee = (ESCROW_AMOUNT * BigInt(PROTOCOL_FEE_BPS)) / 10000n;
      const merchantPrincipal = ESCROW_AMOUNT - protocolFee;

      // Yield split: 80% to merchant, 20% to platform
      const merchantYield = (YIELD_AMOUNT * 8000n) / 10000n;
      const platformYield = YIELD_AMOUNT - merchantYield;

      expect(merchantBalAfter - merchantBalBefore).to.equal(merchantPrincipal + merchantYield);
      expect(feeBalAfter - feeBalBefore).to.equal(protocolFee + platformYield);
    });

    it("should revert if not merchant", async function () {
      await expect(
        yieldEscrow.connect(payer).release(1n)
      ).to.be.revertedWithCustomError(yieldEscrow, "OnlyMerchant");
    });

    it("should revert releasing unfunded escrow", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test2"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Unfunded");
      
      await expect(
        yieldEscrow.connect(merchant).release(2n)
      ).to.be.revertedWithCustomError(yieldEscrow, "NotFunded");
    });

    it("should revert releasing already released escrow", async function () {
      await yieldEscrow.connect(merchant).release(1n);
      await expect(
        yieldEscrow.connect(merchant).release(1n)
      ).to.be.revertedWithCustomError(yieldEscrow, "EscrowNotActive");
    });

    it("should decrease totalDeposited", async function () {
      expect(await yieldEscrow.totalDeposited()).to.equal(ESCROW_AMOUNT);
      await yieldEscrow.connect(merchant).release(1n);
      expect(await yieldEscrow.totalDeposited()).to.equal(0n);
    });
  });

  describe("Refund Escrow", function () {
    beforeEach(async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      await yieldEscrow.connect(payer).fundEscrow(1n);
    });

    it("should refund full principal to payer", async function () {
      const payerBalBefore = await mockUsdc.balanceOf(payer.address);
      
      await yieldEscrow.connect(merchant).refund(1n);
      
      const payerBalAfter = await mockUsdc.balanceOf(payer.address);
      expect(payerBalAfter - payerBalBefore).to.equal(ESCROW_AMOUNT);
    });

    it("should send yield to platform on refund", async function () {
      // Simulate yield
      await mockAavePool.simulateYield(await yieldEscrow.getAddress(), YIELD_AMOUNT);
      await mockUsdc.mint(await mockAavePool.getAddress(), YIELD_AMOUNT);

      const feeBalBefore = await mockUsdc.balanceOf(feeRecipient.address);
      
      await yieldEscrow.connect(merchant).refund(1n);
      
      const feeBalAfter = await mockUsdc.balanceOf(feeRecipient.address);
      // All yield goes to platform on refund
      expect(feeBalAfter - feeBalBefore).to.equal(YIELD_AMOUNT);
    });

    it("should emit EscrowRefunded event", async function () {
      await expect(
        yieldEscrow.connect(merchant).refund(1n)
      ).to.emit(yieldEscrow, "EscrowRefunded");
    });

    it("should set status to Refunded", async function () {
      await yieldEscrow.connect(merchant).refund(1n);
      const escrow = await yieldEscrow.getEscrow(1n);
      expect(escrow.status).to.equal(2); // Refunded
    });

    it("should revert if not merchant", async function () {
      await expect(
        yieldEscrow.connect(payer).refund(1n)
      ).to.be.revertedWithCustomError(yieldEscrow, "OnlyMerchant");
    });
  });

  describe("Cancel Escrow", function () {
    it("should cancel unfunded escrow", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      
      await yieldEscrow.connect(merchant).cancelEscrow(1n);
      const escrow = await yieldEscrow.getEscrow(1n);
      expect(escrow.status).to.equal(3); // Cancelled
    });

    it("should emit EscrowCancelled event", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      
      await expect(
        yieldEscrow.connect(merchant).cancelEscrow(1n)
      ).to.emit(yieldEscrow, "EscrowCancelled");
    });

    it("should revert cancelling funded escrow", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      await yieldEscrow.connect(payer).fundEscrow(1n);
      
      await expect(
        yieldEscrow.connect(merchant).cancelEscrow(1n)
      ).to.be.revertedWithCustomError(yieldEscrow, "AlreadyFunded");
    });

    it("should revert if not merchant", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      
      await expect(
        yieldEscrow.connect(other).cancelEscrow(1n)
      ).to.be.revertedWithCustomError(yieldEscrow, "OnlyMerchant");
    });
  });

  describe("View Functions", function () {
    it("should return protocol stats", async function () {
      const stats = await yieldEscrow.getProtocolStats();
      expect(stats._totalDeposited).to.equal(0n);
      expect(stats._totalYieldEarned).to.equal(0n);
      expect(stats.activeEscrowCount).to.equal(0n);
    });

    it("should update stats after operations", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      await yieldEscrow.connect(payer).fundEscrow(1n);

      const stats = await yieldEscrow.getProtocolStats();
      expect(stats._totalDeposited).to.equal(ESCROW_AMOUNT);
      expect(stats.activeEscrowCount).to.equal(1n);
    });

    it("should estimate yield", async function () {
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
      await yieldEscrow.connect(payer).fundEscrow(1n);

      // Before yield simulation, estimated yield should be 0
      const yield0 = await yieldEscrow.estimateYield(1n);
      expect(yield0).to.equal(0n);

      // Simulate yield
      await mockAavePool.simulateYield(await yieldEscrow.getAddress(), YIELD_AMOUNT);

      const yieldEst = await yieldEscrow.estimateYield(1n);
      expect(yieldEst).to.equal(YIELD_AMOUNT);
    });

    it("should return empty arrays for unknown addresses", async function () {
      const merchantEscrows = await yieldEscrow.getMerchantEscrows(other.address);
      expect(merchantEscrows.length).to.equal(0);

      const payerEscrows = await yieldEscrow.getPayerEscrows(other.address);
      expect(payerEscrows.length).to.equal(0);
    });
  });

  describe("Admin Functions", function () {
    it("should update fee recipient", async function () {
      const ADMIN_ROLE = await yieldEscrow.ADMIN_ROLE();
      await yieldEscrow.connect(admin).setFeeRecipient(other.address);
      expect(await yieldEscrow.feeRecipient()).to.equal(other.address);
    });

    it("should update protocol fee", async function () {
      await yieldEscrow.connect(admin).setProtocolFee(75);
      expect(await yieldEscrow.protocolFeeBps()).to.equal(75);
    });

    it("should revert fee too high", async function () {
      await expect(
        yieldEscrow.connect(admin).setProtocolFee(200)
      ).to.be.revertedWithCustomError(yieldEscrow, "FeeTooHigh");
    });

    it("should pause and unpause", async function () {
      await yieldEscrow.connect(admin).pause();
      
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));
      await expect(
        yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test")
      ).to.be.reverted;

      await yieldEscrow.connect(admin).unpause();
      await yieldEscrow.connect(merchant).createEscrow(ESCROW_AMOUNT, memoHash, "", "Test");
    });

    it("should revert non-admin operations", async function () {
      await expect(
        yieldEscrow.connect(other).setFeeRecipient(other.address)
      ).to.be.reverted;
    });
  });
});
