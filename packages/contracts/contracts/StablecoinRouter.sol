// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {VaultAurum4626} from "./VaultAurum4626.sol";

contract StablecoinRouter is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable usdt;
    IERC20 public immutable usdc;
    VaultAurum4626 public immutable vault;
    uint8 private immutable _usdtDecimals;
    uint8 private immutable _usdcDecimals;

    event BoughtWithUSDT(address indexed buyer, address indexed receiver, uint256 usdtSpent, uint256 sharesMinted);
    event SoldToUSDT(address indexed seller, address indexed receiver, uint256 sharesBurned, uint256 usdtReturned);

    constructor(IERC20 usdt_, IERC20 usdc_, VaultAurum4626 vault_, address initialOwner) Ownable(initialOwner) {
        usdt = usdt_;
        usdc = usdc_;
        vault = vault_;
        _usdtDecimals = IERC20Metadata(address(usdt_)).decimals();
        _usdcDecimals = IERC20Metadata(address(usdc_)).decimals();

        usdc.forceApprove(address(vault_), type(uint256).max);
    }

    function previewBuyWithUSDT(uint256 usdtAmount) external view returns (uint256) {
        return vault.previewDeposit(_normalizeAmount(usdtAmount, _usdtDecimals, _usdcDecimals));
    }

    function previewSellToUSDT(uint256 shareAmount) external view returns (uint256) {
        return _normalizeAmount(vault.previewRedeem(shareAmount), _usdcDecimals, _usdtDecimals);
    }

    function buyWithUSDT(uint256 usdtAmount, address receiver) external returns (uint256 sharesMinted) {
        uint256 usdcAmount = _normalizeAmount(usdtAmount, _usdtDecimals, _usdcDecimals);

        usdt.safeTransferFrom(msg.sender, address(this), usdtAmount);
        sharesMinted = vault.deposit(usdcAmount, receiver);

        emit BoughtWithUSDT(msg.sender, receiver, usdtAmount, sharesMinted);
    }

    function sellToUSDT(uint256 shareAmount, address receiver) external returns (uint256 usdtReturned) {
        IERC20(address(vault)).safeTransferFrom(msg.sender, address(this), shareAmount);

        uint256 usdcReturned = vault.redeem(shareAmount, address(this), address(this));
        usdtReturned = _normalizeAmount(usdcReturned, _usdcDecimals, _usdtDecimals);

        usdt.safeTransfer(receiver, usdtReturned);

        emit SoldToUSDT(msg.sender, receiver, shareAmount, usdtReturned);
    }

    function routerBuffers() external view returns (uint256 usdtBuffer, uint256 usdcBuffer) {
        usdtBuffer = usdt.balanceOf(address(this));
        usdcBuffer = usdc.balanceOf(address(this));
    }

    function rescueToken(IERC20 token, address to, uint256 amount) external onlyOwner {
        token.safeTransfer(to, amount);
    }

    function _normalizeAmount(uint256 amount, uint8 fromDecimals, uint8 toDecimals) internal pure returns (uint256) {
        if (fromDecimals == toDecimals) {
            return amount;
        }

        if (fromDecimals < toDecimals) {
            return amount * (10 ** (toDecimals - fromDecimals));
        }

        return amount / (10 ** (fromDecimals - toDecimals));
    }
}

