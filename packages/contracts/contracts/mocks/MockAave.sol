// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockAToken
 * @notice Mock Aave aToken for testing yield escrow
 * @dev Simulates aToken behavior: balance grows over time based on yield rate
 */
contract MockAToken is ERC20 {
    IERC20 public underlying;
    uint256 public yieldBps = 500; // 5% annual yield for testing (simplified)

    constructor(address _underlying) ERC20("Mock aUSDC", "aUSDC") {
        underlying = IERC20(_underlying);
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    // Mint aTokens 1:1 with underlying deposit
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    // Burn aTokens on withdrawal
    function burn(address from, uint256 amount) external {
        _burn(from, amount);
    }

    // Simulate yield by minting extra tokens
    function simulateYield(address account, uint256 yieldAmount) external {
        _mint(account, yieldAmount);
    }
}

/**
 * @title MockAavePool
 * @notice Mock Aave V3 Pool for testing
 * @dev Simulates supply/withdraw with MockAToken
 */
contract MockAavePool {
    MockAToken public aToken;
    IERC20 public underlying;

    constructor(address _underlying, address _aToken) {
        underlying = IERC20(_underlying);
        aToken = MockAToken(_aToken);
    }

    /**
     * @notice Supply assets to the pool
     * @param asset The asset to supply
     * @param amount Amount to supply
     * @param onBehalfOf Address to credit aTokens to
     * @param referralCode Referral code (unused)
     */
    function supply(
        address asset,
        uint256 amount,
        address onBehalfOf,
        uint16 referralCode
    ) external {
        // Silence unused variable warnings
        referralCode;
        
        require(asset == address(underlying), "Wrong asset");
        
        // Transfer underlying from caller to this pool
        underlying.transferFrom(msg.sender, address(this), amount);
        
        // Mint aTokens to onBehalfOf
        aToken.mint(onBehalfOf, amount);
    }

    /**
     * @notice Withdraw assets from the pool
     * @param asset The asset to withdraw
     * @param amount Amount to withdraw
     * @param to Address to send underlying to
     * @return The actual amount withdrawn
     */
    function withdraw(
        address asset,
        uint256 amount,
        address to
    ) external returns (uint256) {
        require(asset == address(underlying), "Wrong asset");
        
        // Burn aTokens from caller
        uint256 aTokenBalance = aToken.balanceOf(msg.sender);
        uint256 withdrawAmount = amount > aTokenBalance ? aTokenBalance : amount;
        
        aToken.burn(msg.sender, withdrawAmount);
        
        // Transfer underlying to recipient
        underlying.transfer(to, withdrawAmount);
        
        return withdrawAmount;
    }

    /**
     * @notice Simulate yield generation for testing
     * @param account The account to give yield to
     * @param yieldAmount Amount of extra aTokens to mint (simulated yield)
     */
    function simulateYield(address account, uint256 yieldAmount) external {
        // Mint extra aTokens to simulate interest accrual
        aToken.simulateYield(account, yieldAmount);
        // Also need the underlying in the pool to cover withdrawal
        // In tests, mint extra USDC to the pool to cover yield
    }
}
