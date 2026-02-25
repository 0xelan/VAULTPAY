import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture, time } from "@nomicfoundation/hardhat-network-helpers";
import { VaultPayInvoices } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("VaultPayInvoices", function () {
  // Constants
  const USDC_DECIMALS = 6;
  const FEE_BPS = 50; // 0.5%
  const INVOICE_AMOUNT = ethers.parseUnits("100", USDC_DECIMALS); // 100 USDC

  // Mock USDC contract for testing
  async function deployMockUSDC() {
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const usdc = await MockERC20.deploy("USD Coin", "USDC", USDC_DECIMALS);
    return usdc;
  }

  async function deployVaultPayFixture() {
    const [owner, merchant, payer, feeRecipient, other] = await ethers.getSigners();

    // Deploy mock USDC
    const usdc = await deployMockUSDC();
    const usdcAddress = await usdc.getAddress();

    // Deploy VaultPayInvoices
    const VaultPayInvoices = await ethers.getContractFactory("VaultPayInvoices");
    const VaultPay = await VaultPayInvoices.deploy(
      usdcAddress,
      feeRecipient.address,
      FEE_BPS
    );

    // Mint USDC to payer for testing
    await usdc.mint(payer.address, ethers.parseUnits("10000", USDC_DECIMALS));

    return { VaultPay, usdc, owner, merchant, payer, feeRecipient, other };
  }

  describe("Deployment", function () {
    it("Should set the correct USDC token", async function () {
      const { VaultPay, usdc } = await loadFixture(deployVaultPayFixture);
      expect(await VaultPay.usdcToken()).to.equal(await usdc.getAddress());
    });

    it("Should set the correct fee recipient", async function () {
      const { VaultPay, feeRecipient } = await loadFixture(deployVaultPayFixture);
      expect(await VaultPay.feeRecipient()).to.equal(feeRecipient.address);
    });

    it("Should set the correct fee BPS", async function () {
      const { VaultPay } = await loadFixture(deployVaultPayFixture);
      expect(await VaultPay.feeBps()).to.equal(FEE_BPS);
    });

    it("Should start invoice ID at 1", async function () {
      const { VaultPay } = await loadFixture(deployVaultPayFixture);
      expect(await VaultPay.nextInvoiceId()).to.equal(1);
    });

    it("Should revert with zero USDC address", async function () {
      const [, , , feeRecipient] = await ethers.getSigners();
      const VaultPayInvoices = await ethers.getContractFactory("VaultPayInvoices");
      await expect(
        VaultPayInvoices.deploy(ethers.ZeroAddress, feeRecipient.address, FEE_BPS)
      ).to.be.revertedWithCustomError(VaultPayInvoices, "InvalidUsdcToken");
    });

    it("Should revert with zero fee recipient", async function () {
      const usdc = await deployMockUSDC();
      const VaultPayInvoices = await ethers.getContractFactory("VaultPayInvoices");
      await expect(
        VaultPayInvoices.deploy(await usdc.getAddress(), ethers.ZeroAddress, FEE_BPS)
      ).to.be.revertedWithCustomError(VaultPayInvoices, "InvalidFeeRecipient");
    });

    it("Should revert with fee > 1%", async function () {
      const [, , , feeRecipient] = await ethers.getSigners();
      const usdc = await deployMockUSDC();
      const VaultPayInvoices = await ethers.getContractFactory("VaultPayInvoices");
      await expect(
        VaultPayInvoices.deploy(await usdc.getAddress(), feeRecipient.address, 101)
      ).to.be.revertedWithCustomError(VaultPayInvoices, "FeeTooHigh");
    });
  });

  describe("Create Invoice", function () {
    it("Should create an invoice with correct details", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test invoice"));
      const dueAt = Math.floor(Date.now() / 1000) + 86400; // 1 day from now
      const metadataCID = "QmTest123";

      const tx = await VaultPay.connect(merchant).createInvoice(
        INVOICE_AMOUNT,
        dueAt,
        memoHash,
        metadataCID
      );

      await expect(tx)
        .to.emit(VaultPay, "InvoiceCreated")
        .withArgs(1, merchant.address, INVOICE_AMOUNT, dueAt, memoHash, metadataCID);

      const invoice = await VaultPay.getInvoice(1);
      expect(invoice.id).to.equal(1);
      expect(invoice.merchant).to.equal(merchant.address);
      expect(invoice.usdcAmount).to.equal(INVOICE_AMOUNT);
      expect(invoice.status).to.equal(0); // Unpaid
      expect(invoice.dueAt).to.equal(dueAt);
      expect(invoice.memoHash).to.equal(memoHash);
      expect(invoice.metadataCID).to.equal(metadataCID);
    });

    it("Should increment invoice ID", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");

      expect(await VaultPay.nextInvoiceId()).to.equal(3);
    });

    it("Should revert with zero amount", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await expect(
        VaultPay.connect(merchant).createInvoice(0, 0, memoHash, "")
      ).to.be.revertedWithCustomError(VaultPay, "InvalidAmount");
    });
  });

  describe("Cancel Invoice", function () {
    it("Should allow merchant to cancel unpaid invoice", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      
      await expect(VaultPay.connect(merchant).cancelInvoice(1))
        .to.emit(VaultPay, "InvoiceCancelled")
        .withArgs(1);

      const invoice = await VaultPay.getInvoice(1);
      expect(invoice.status).to.equal(4); // Cancelled
    });

    it("Should revert if not merchant", async function () {
      const { VaultPay, merchant, other } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      
      await expect(
        VaultPay.connect(other).cancelInvoice(1)
      ).to.be.revertedWithCustomError(VaultPay, "OnlyMerchant");
    });

    it("Should revert if invoice not found", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      
      await expect(
        VaultPay.connect(merchant).cancelInvoice(999)
      ).to.be.revertedWithCustomError(VaultPay, "InvoiceNotFound");
    });
  });

  describe("Pay Invoice", function () {
    it("Should allow payment with sufficient allowance", async function () {
      const { VaultPay, usdc, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      
      // Approve USDC
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);

      // Pay invoice
      await expect(VaultPay.connect(payer).payInvoice(1))
        .to.emit(VaultPay, "InvoicePaid")
        .withArgs(1, payer.address);

      const invoice = await VaultPay.getInvoice(1);
      expect(invoice.status).to.equal(1); // PaidEscrowed
      expect(invoice.payer).to.equal(payer.address);

      // Check USDC transferred to contract
      expect(await usdc.balanceOf(await VaultPay.getAddress())).to.equal(INVOICE_AMOUNT);
    });

    it("Should revert without allowance", async function () {
      const { VaultPay, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");

      await expect(
        VaultPay.connect(payer).payInvoice(1)
      ).to.be.reverted;
    });

    it("Should revert if already paid", async function () {
      const { VaultPay, usdc, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT * 2n);
      await VaultPay.connect(payer).payInvoice(1);

      await expect(
        VaultPay.connect(payer).payInvoice(1)
      ).to.be.revertedWithCustomError(VaultPay, "InvalidStatus");
    });

    it("Should revert if cancelled", async function () {
      const { VaultPay, usdc, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await VaultPay.connect(merchant).cancelInvoice(1);
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);

      await expect(
        VaultPay.connect(payer).payInvoice(1)
      ).to.be.revertedWithCustomError(VaultPay, "InvalidStatus");
    });
  });

  describe("Release", function () {
    it("Should release funds to merchant minus fee", async function () {
      const { VaultPay, usdc, merchant, payer, feeRecipient } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);
      await VaultPay.connect(payer).payInvoice(1);

      const merchantBalanceBefore = await usdc.balanceOf(merchant.address);
      const feeRecipientBalanceBefore = await usdc.balanceOf(feeRecipient.address);

      const expectedFee = (INVOICE_AMOUNT * BigInt(FEE_BPS)) / 10000n;
      const expectedMerchantAmount = INVOICE_AMOUNT - expectedFee;

      await expect(VaultPay.connect(merchant).release(1))
        .to.emit(VaultPay, "InvoiceReleased")
        .withArgs(1, merchant.address, expectedFee);

      const invoice = await VaultPay.getInvoice(1);
      expect(invoice.status).to.equal(2); // Released

      const merchantBalanceAfter = await usdc.balanceOf(merchant.address);
      const feeRecipientBalanceAfter = await usdc.balanceOf(feeRecipient.address);

      expect(merchantBalanceAfter - merchantBalanceBefore).to.equal(expectedMerchantAmount);
      expect(feeRecipientBalanceAfter - feeRecipientBalanceBefore).to.equal(expectedFee);
    });

    it("Should revert if not merchant", async function () {
      const { VaultPay, usdc, merchant, payer, other } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);
      await VaultPay.connect(payer).payInvoice(1);

      await expect(
        VaultPay.connect(other).release(1)
      ).to.be.revertedWithCustomError(VaultPay, "OnlyMerchant");
    });

    it("Should revert if not paid", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");

      await expect(
        VaultPay.connect(merchant).release(1)
      ).to.be.revertedWithCustomError(VaultPay, "InvalidStatus");
    });

    it("Should revert if already released", async function () {
      const { VaultPay, usdc, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);
      await VaultPay.connect(payer).payInvoice(1);
      await VaultPay.connect(merchant).release(1);

      await expect(
        VaultPay.connect(merchant).release(1)
      ).to.be.revertedWithCustomError(VaultPay, "InvalidStatus");
    });
  });

  describe("Refund", function () {
    it("Should refund full amount to payer", async function () {
      const { VaultPay, usdc, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);
      await VaultPay.connect(payer).payInvoice(1);

      const payerBalanceBefore = await usdc.balanceOf(payer.address);

      await expect(VaultPay.connect(merchant).refund(1))
        .to.emit(VaultPay, "InvoiceRefunded")
        .withArgs(1, payer.address);

      const invoice = await VaultPay.getInvoice(1);
      expect(invoice.status).to.equal(3); // Refunded

      const payerBalanceAfter = await usdc.balanceOf(payer.address);
      expect(payerBalanceAfter - payerBalanceBefore).to.equal(INVOICE_AMOUNT);
    });

    it("Should revert if not merchant", async function () {
      const { VaultPay, usdc, merchant, payer, other } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);
      await VaultPay.connect(payer).payInvoice(1);

      await expect(
        VaultPay.connect(other).refund(1)
      ).to.be.revertedWithCustomError(VaultPay, "OnlyMerchant");
    });

    it("Should revert if not paid", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");

      await expect(
        VaultPay.connect(merchant).refund(1)
      ).to.be.revertedWithCustomError(VaultPay, "InvalidStatus");
    });

    it("Should revert if already released", async function () {
      const { VaultPay, usdc, merchant, payer } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await usdc.connect(payer).approve(await VaultPay.getAddress(), INVOICE_AMOUNT);
      await VaultPay.connect(payer).payInvoice(1);
      await VaultPay.connect(merchant).release(1);

      await expect(
        VaultPay.connect(merchant).refund(1)
      ).to.be.revertedWithCustomError(VaultPay, "InvalidStatus");
    });
  });

  describe("Fee Calculations", function () {
    it("Should calculate fee correctly", async function () {
      const { VaultPay } = await loadFixture(deployVaultPayFixture);
      
      const amount = ethers.parseUnits("1000", USDC_DECIMALS);
      const expectedFee = (amount * BigInt(FEE_BPS)) / 10000n;
      
      expect(await VaultPay.calculateFee(amount)).to.equal(expectedFee);
    });
  });

  describe("View Functions", function () {
    it("Should return multiple invoices", async function () {
      const { VaultPay, merchant } = await loadFixture(deployVaultPayFixture);
      const memoHash = ethers.keccak256(ethers.toUtf8Bytes("Test"));

      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT, 0, memoHash, "");
      await VaultPay.connect(merchant).createInvoice(INVOICE_AMOUNT * 2n, 0, memoHash, "");

      const invoices = await VaultPay.getInvoices([1, 2]);
      expect(invoices.length).to.equal(2);
      expect(invoices[0].usdcAmount).to.equal(INVOICE_AMOUNT);
      expect(invoices[1].usdcAmount).to.equal(INVOICE_AMOUNT * 2n);
    });
  });
});
