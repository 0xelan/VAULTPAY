// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title IAavePool
 * @notice Minimal Aave V3 Pool interface for supply/withdraw
 */
interface IAavePool {
    function supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode) external;
    function withdraw(address asset, uint256 amount, address to) external returns (uint256);
}

/**
 * @title VaultPayYieldEscrow
 * @notice Yield-earning escrow for USDC payments on Polygon PoS
 * @dev Deposits escrowed USDC into Aave V3 to earn yield.
 *      When released, yield is split: 80% to merchant, 20% to platform.
 *      Principal is always returned in full to the merchant (minus protocol fee).
 */
contract VaultPayYieldEscrow is ReentrancyGuard, Pausable, AccessControl {
    using SafeERC20 for IERC20;

    // ============ Roles ============
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    // ============ Constants ============
    uint16 public constant MAX_FEE_BPS = 100; // 1% max protocol fee
    uint16 public constant MERCHANT_YIELD_BPS = 8000; // 80% of yield to merchant
    uint16 public constant PLATFORM_YIELD_BPS = 2000; // 20% of yield to platform

    // ============ Enums ============
    enum EscrowStatus { Active, Released, Refunded, Cancelled }

    // ============ Structs ============
    struct Escrow {
        uint256 id;
        address merchant;
        address payer;
        uint256 principal; // Original USDC amount deposited
        uint256 aTokenSnapshot; // aToken balance snapshot at deposit time
        EscrowStatus status;
        uint64 createdAt;
        uint64 releasedAt;
        uint64 refundedAt;
        bytes32 memoHash;
        string metadataCID;
        string description;
    }

    // ============ State ============
    IERC20 public immutable usdc;
    IERC20 public immutable aUsdc; // Aave aUSDC token on Polygon
    IAavePool public immutable aavePool;

    address public feeRecipient;
    uint16 public protocolFeeBps; // Fee on principal (like other VaultPay contracts)

    uint256 public nextEscrowId = 1;
    uint256 public totalDeposited; // Total USDC currently in Aave
    uint256 public totalYieldEarned; // Cumulative yield earned

    mapping(uint256 => Escrow) public escrows;
    mapping(address => uint256[]) public merchantEscrows;
    mapping(address => uint256[]) public payerEscrows;

    // ============ Events ============
    event EscrowCreated(
        uint256 indexed escrowId,
        address indexed merchant,
        uint256 amount,
        bytes32 memoHash,
        string description
    );
    event EscrowFunded(
        uint256 indexed escrowId,
        address indexed payer,
        uint256 amount
    );
    event EscrowReleased(
        uint256 indexed escrowId,
        address indexed merchant,
        uint256 principal,
        uint256 yieldEarned,
        uint256 merchantYield,
        uint256 platformYield,
        uint256 protocolFee
    );
    event EscrowRefunded(
        uint256 indexed escrowId,
        address indexed payer,
        uint256 amount
    );
    event EscrowCancelled(uint256 indexed escrowId);
    event FeeRecipientUpdated(address indexed oldRecipient, address indexed newRecipient);
    event ProtocolFeeUpdated(uint16 oldFee, uint16 newFee);
    event YieldHarvested(uint256 totalYield, uint256 merchantShare, uint256 platformShare);

    // ============ Errors ============
    error InvalidAddress();
    error InvalidAmount();
    error EscrowNotFound();
    error EscrowNotActive();
    error OnlyMerchant();
    error OnlyPayer();
    error AlreadyFunded();
    error NotFunded();
    error FeeTooHigh();

    // ============ Constructor ============
    /**
     * @param _usdc USDC token address on Polygon
     * @param _aUsdc Aave aUSDC token address on Polygon
     * @param _aavePool Aave V3 Pool address on Polygon
     * @param _feeRecipient Address receiving protocol fees and platform yield
     * @param _protocolFeeBps Protocol fee in basis points (max 100 = 1%)
     * @param _admin Admin address
     */
    constructor(
        address _usdc,
        address _aUsdc,
        address _aavePool,
        address _feeRecipient,
        uint16 _protocolFeeBps,
        address _admin
    ) {
        if (_usdc == address(0)) revert InvalidAddress();
        if (_aUsdc == address(0)) revert InvalidAddress();
        if (_aavePool == address(0)) revert InvalidAddress();
        if (_feeRecipient == address(0)) revert InvalidAddress();
        if (_protocolFeeBps > MAX_FEE_BPS) revert FeeTooHigh();

        usdc = IERC20(_usdc);
        aUsdc = IERC20(_aUsdc);
        aavePool = IAavePool(_aavePool);
        feeRecipient = _feeRecipient;
        protocolFeeBps = _protocolFeeBps;

        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(PAUSER_ROLE, _admin);

        // Approve Aave Pool to spend USDC (max approval for gas efficiency)
        IERC20(_usdc).approve(_aavePool, type(uint256).max);
    }

    // ============ Merchant Functions ============

    /**
     * @notice Create a new yield escrow (merchant creates, payer funds later)
     * @param amount USDC amount (6 decimals)
     * @param memoHash Hash of memo/description
     * @param metadataCID IPFS CID for metadata
     * @param description Short description of the escrow
     * @return escrowId The created escrow ID
     */
    function createEscrow(
        uint256 amount,
        bytes32 memoHash,
        string calldata metadataCID,
        string calldata description
    ) external whenNotPaused returns (uint256 escrowId) {
        if (amount == 0) revert InvalidAmount();

        escrowId = nextEscrowId++;

        escrows[escrowId] = Escrow({
            id: escrowId,
            merchant: msg.sender,
            payer: address(0),
            principal: amount,
            aTokenSnapshot: 0,
            status: EscrowStatus.Active,
            createdAt: uint64(block.timestamp),
            releasedAt: 0,
            refundedAt: 0,
            memoHash: memoHash,
            metadataCID: metadataCID,
            description: description
        });

        merchantEscrows[msg.sender].push(escrowId);

        emit EscrowCreated(escrowId, msg.sender, amount, memoHash, description);
    }

    // ============ Payer Functions ============

    /**
     * @notice Fund an escrow (payer deposits USDC, which goes into Aave)
     * @param escrowId The escrow to fund
     */
    function fundEscrow(uint256 escrowId) external nonReentrant whenNotPaused {
        Escrow storage escrow = escrows[escrowId];
        if (escrow.id == 0) revert EscrowNotFound();
        if (escrow.status != EscrowStatus.Active) revert EscrowNotActive();
        if (escrow.payer != address(0)) revert AlreadyFunded();

        uint256 amount = escrow.principal;

        // Transfer USDC from payer to this contract
        usdc.safeTransferFrom(msg.sender, address(this), amount);

        // Record aToken balance before deposit
        uint256 aTokenBefore = aUsdc.balanceOf(address(this));

        // Deposit into Aave V3
        aavePool.supply(address(usdc), amount, address(this), 0);

        // Record aToken balance after deposit (snapshot for yield calc)
        uint256 aTokenAfter = aUsdc.balanceOf(address(this));
        escrow.aTokenSnapshot = aTokenAfter - aTokenBefore;

        escrow.payer = msg.sender;
        payerEscrows[msg.sender].push(escrowId);
        totalDeposited += amount;

        emit EscrowFunded(escrowId, msg.sender, amount);
    }

    // ============ Release Functions ============

    /**
     * @notice Release escrow to merchant with yield split
     * @dev Only merchant can release. Principal goes to merchant (minus fee).
     *      Yield is split 80/20 (merchant/platform).
     * @param escrowId The escrow to release
     */
    function release(uint256 escrowId) external nonReentrant whenNotPaused {
        Escrow storage escrow = escrows[escrowId];
        if (escrow.id == 0) revert EscrowNotFound();
        if (escrow.status != EscrowStatus.Active) revert EscrowNotActive();
        if (escrow.payer == address(0)) revert NotFunded();
        if (msg.sender != escrow.merchant) revert OnlyMerchant();

        escrow.status = EscrowStatus.Released;
        escrow.releasedAt = uint64(block.timestamp);

        // Withdraw from Aave (withdraw all aTokens for this escrow's share)
        uint256 withdrawn = aavePool.withdraw(address(usdc), escrow.principal, address(this));

        // Calculate yield: anything above principal
        uint256 yieldAmount = 0;
        if (withdrawn > escrow.principal) {
            yieldAmount = withdrawn - escrow.principal;
        }

        // Also try to withdraw any extra yield accumulated (proportional)
        // For simplicity, we calculate based on what we actually withdrew
        totalDeposited -= escrow.principal;
        totalYieldEarned += yieldAmount;

        // Split yield: 80% merchant, 20% platform
        uint256 merchantYield = (yieldAmount * MERCHANT_YIELD_BPS) / 10000;
        uint256 platformYield = yieldAmount - merchantYield;

        // Protocol fee on principal
        uint256 protocolFee = (escrow.principal * protocolFeeBps) / 10000;
        uint256 merchantPrincipal = escrow.principal - protocolFee;

        // Total to merchant = principal (minus fee) + 80% yield
        uint256 totalToMerchant = merchantPrincipal + merchantYield;
        // Total to platform = protocol fee + 20% yield
        uint256 totalToPlatform = protocolFee + platformYield;

        // Transfer to merchant
        if (totalToMerchant > 0) {
            usdc.safeTransfer(escrow.merchant, totalToMerchant);
        }

        // Transfer to platform
        if (totalToPlatform > 0) {
            usdc.safeTransfer(feeRecipient, totalToPlatform);
        }

        emit EscrowReleased(
            escrowId,
            escrow.merchant,
            escrow.principal,
            yieldAmount,
            merchantYield,
            platformYield,
            protocolFee
        );
    }

    // ============ Refund Functions ============

    /**
     * @notice Refund escrow to payer (withdraws from Aave, returns principal)
     * @dev Only merchant can initiate refund. Yield goes to platform.
     * @param escrowId The escrow to refund
     */
    function refund(uint256 escrowId) external nonReentrant whenNotPaused {
        Escrow storage escrow = escrows[escrowId];
        if (escrow.id == 0) revert EscrowNotFound();
        if (escrow.status != EscrowStatus.Active) revert EscrowNotActive();
        if (escrow.payer == address(0)) revert NotFunded();
        if (msg.sender != escrow.merchant) revert OnlyMerchant();

        escrow.status = EscrowStatus.Refunded;
        escrow.refundedAt = uint64(block.timestamp);

        // Withdraw from Aave
        uint256 withdrawn = aavePool.withdraw(address(usdc), escrow.principal, address(this));

        totalDeposited -= escrow.principal;

        // Any yield earned during escrow goes to platform on refund
        uint256 yieldAmount = 0;
        if (withdrawn > escrow.principal) {
            yieldAmount = withdrawn - escrow.principal;
            totalYieldEarned += yieldAmount;
            if (yieldAmount > 0) {
                usdc.safeTransfer(feeRecipient, yieldAmount);
            }
        }

        // Full principal refund to payer (no fee on refunds)
        usdc.safeTransfer(escrow.payer, escrow.principal);

        emit EscrowRefunded(escrowId, escrow.payer, escrow.principal);
    }

    /**
     * @notice Cancel an unfunded escrow
     * @param escrowId The escrow to cancel
     */
    function cancelEscrow(uint256 escrowId) external {
        Escrow storage escrow = escrows[escrowId];
        if (escrow.id == 0) revert EscrowNotFound();
        if (escrow.status != EscrowStatus.Active) revert EscrowNotActive();
        if (escrow.payer != address(0)) revert AlreadyFunded(); // Can't cancel if funded
        if (msg.sender != escrow.merchant) revert OnlyMerchant();

        escrow.status = EscrowStatus.Cancelled;

        emit EscrowCancelled(escrowId);
    }

    // ============ View Functions ============

    /**
     * @notice Get escrow details
     * @param escrowId Escrow ID
     */
    function getEscrow(uint256 escrowId) external view returns (Escrow memory) {
        return escrows[escrowId];
    }

    /**
     * @notice Get all escrow IDs for a merchant
     * @param merchant Merchant address
     */
    function getMerchantEscrows(address merchant) external view returns (uint256[] memory) {
        return merchantEscrows[merchant];
    }

    /**
     * @notice Get all escrow IDs for a payer
     * @param payer Payer address
     */
    function getPayerEscrows(address payer) external view returns (uint256[] memory) {
        return payerEscrows[payer];
    }

    /**
     * @notice Estimate current yield for an active escrow
     * @dev Returns approximate yield based on current aToken value vs principal
     * @param escrowId Escrow ID
     * @return estimatedYield Estimated yield in USDC
     */
    function estimateYield(uint256 escrowId) external view returns (uint256 estimatedYield) {
        Escrow memory escrow = escrows[escrowId];
        if (escrow.status != EscrowStatus.Active || escrow.payer == address(0)) {
            return 0;
        }

        // Estimate based on the ratio of total aTokens to total deposited
        uint256 totalATokens = aUsdc.balanceOf(address(this));
        if (totalDeposited == 0) return 0;

        // This escrow's share of the total aTokens
        uint256 escrowShare = (totalATokens * escrow.principal) / totalDeposited;
        if (escrowShare > escrow.principal) {
            estimatedYield = escrowShare - escrow.principal;
        }
    }

    /**
     * @notice Get protocol stats
     * @return _totalDeposited Total USDC currently deposited in Aave
     * @return _totalYieldEarned Cumulative yield earned
     * @return currentATokenBalance Current aToken balance
     * @return activeEscrowCount Next escrow ID minus 1
     */
    function getProtocolStats() external view returns (
        uint256 _totalDeposited,
        uint256 _totalYieldEarned,
        uint256 currentATokenBalance,
        uint256 activeEscrowCount
    ) {
        return (
            totalDeposited,
            totalYieldEarned,
            aUsdc.balanceOf(address(this)),
            nextEscrowId - 1
        );
    }

    // ============ Admin Functions ============

    /**
     * @notice Update fee recipient
     * @param _newRecipient New fee recipient address
     */
    function setFeeRecipient(address _newRecipient) external onlyRole(ADMIN_ROLE) {
        if (_newRecipient == address(0)) revert InvalidAddress();
        address oldRecipient = feeRecipient;
        feeRecipient = _newRecipient;
        emit FeeRecipientUpdated(oldRecipient, _newRecipient);
    }

    /**
     * @notice Update protocol fee
     * @param _newFeeBps New fee in basis points
     */
    function setProtocolFee(uint16 _newFeeBps) external onlyRole(ADMIN_ROLE) {
        if (_newFeeBps > MAX_FEE_BPS) revert FeeTooHigh();
        uint16 oldFee = protocolFeeBps;
        protocolFeeBps = _newFeeBps;
        emit ProtocolFeeUpdated(oldFee, _newFeeBps);
    }

    /**
     * @notice Pause contract
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @notice Unpause contract
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /**
     * @notice Emergency withdraw from Aave (admin only)
     * @dev Only for emergency situations
     * @param amount Amount to withdraw
     */
    function emergencyWithdraw(uint256 amount) external onlyRole(DEFAULT_ADMIN_ROLE) {
        aavePool.withdraw(address(usdc), amount, address(this));
    }

    /**
     * @notice Recover accidentally sent tokens (not USDC or aUSDC)
     * @param token Token address to recover
     * @param to Recipient address
     * @param amount Amount to recover
     */
    function recoverToken(address token, address to, uint256 amount) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (token == address(usdc) || token == address(aUsdc)) revert InvalidAddress();
        IERC20(token).safeTransfer(to, amount);
    }
}
