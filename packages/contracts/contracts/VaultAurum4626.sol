// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {GoldPriceOracle} from "./GoldPriceOracle.sol";

contract VaultAurum4626 is ERC4626, Ownable {
    using SafeERC20 for IERC20;

    uint256 public constant PRICE_DECIMALS = 1e8;
    uint256 public constant TROY_OUNCE_GRAMS = 31_103_476_800_000_000_000;

    GoldPriceOracle public immutable goldOracle;
    uint8 private immutable _assetTokenDecimals;
    uint256 private immutable _assetScale;
    uint256 private immutable _initialShareScale;
    uint256 public totalGoldGrams;

    error AssetDecimalsTooHigh();
    error CannotRecoverAsset();
    error UndefinedSharePrice();

    event TotalGoldGramsUpdated(uint256 previousTotalGoldGrams, uint256 newTotalGoldGrams);

    constructor(IERC20 asset_, GoldPriceOracle oracle_, address initialOwner)
        ERC20("VaultAurum", "VAUR")
        ERC4626(asset_)
        Ownable(initialOwner)
    {
        uint8 assetTokenDecimals = IERC20Metadata(address(asset_)).decimals();
        if (assetTokenDecimals > 18) revert AssetDecimalsTooHigh();

        goldOracle = oracle_;
        _assetTokenDecimals = assetTokenDecimals;
        _assetScale = 10 ** assetTokenDecimals;
        _initialShareScale = 10 ** (18 - assetTokenDecimals);
    }

    function setTotalGoldGrams(uint256 newTotalGoldGrams) external onlyOwner {
        _setTotalGoldGrams(newTotalGoldGrams);
    }

    function totalAssets() public view override returns (uint256) {
        // The old fixed "1 token = X grams" model was removed.
        // In a proper ERC-4626 vault, shares should represent a proportional claim on
        // vault assets, so the gold accounting stays inside totalAssets() only.
        //
        // totalGoldGrams is the stored vault gold inventory, represented with 18 decimals.
        // goldOracle returns the gold price per ounce, and we convert that into the
        // underlying asset denomination here to derive the vault's total asset value.
        if (totalGoldGrams == 0) {
            return 0;
        }

        return Math.mulDiv(totalGoldGrams, _assetValuePerOunce(), TROY_OUNCE_GRAMS, Math.Rounding.Floor);
    }

    function availableLiquidity() public view returns (uint256) {
        return IERC20(asset()).balanceOf(address(this));
    }

    function coverageRatioBps() public view returns (uint256) {
        uint256 liabilities = totalAssets();
        if (liabilities == 0) {
            return type(uint256).max;
        }

        return Math.mulDiv(availableLiquidity(), 10_000, liabilities, Math.Rounding.Floor);
    }

    function maxWithdraw(address owner) public view override returns (uint256) {
        uint256 requestedAssets = super.maxWithdraw(owner);
        uint256 liquidity = availableLiquidity();
        return requestedAssets < liquidity ? requestedAssets : liquidity;
    }

    function maxRedeem(address owner) public view override returns (uint256) {
        uint256 requestedShares = super.maxRedeem(owner);
        uint256 liabilities = totalAssets();
        if (liabilities == 0) {
            return totalSupply() == 0 ? requestedShares : 0;
        }

        uint256 liquidShares = Math.mulDiv(availableLiquidity(), totalSupply(), liabilities, Math.Rounding.Floor);
        return requestedShares < liquidShares ? requestedShares : liquidShares;
    }

    function recoverUnsupportedToken(IERC20 token, address to, uint256 amount) external onlyOwner {
        if (address(token) == asset()) revert CannotRecoverAsset();
        token.safeTransfer(to, amount);
    }

    function _convertToShares(uint256 assets, Math.Rounding rounding) internal view override returns (uint256) {
        uint256 supply = totalSupply();
        if (supply == 0) {
            // Bootstrap the vault at a 1:1 human-readable exchange rate while
            // still respecting the share token's higher precision.
            return Math.mulDiv(assets, _initialShareScale, 1, rounding);
        }

        uint256 managedAssets = totalAssets();
        if (managedAssets == 0) revert UndefinedSharePrice();

        // ERC-4626 share pricing must come from vault accounting:
        // shares = assets * totalSupply / totalAssets.
        //
        // This keeps every depositor proportional to the vault's existing value and
        // prevents dilution that would happen if shares were minted from a fixed
        // token-to-gold mapping.
        return Math.mulDiv(assets, supply, managedAssets, rounding);
    }

    function _convertToAssets(uint256 shares, Math.Rounding rounding) internal view override returns (uint256) {
        uint256 supply = totalSupply();
        if (supply == 0) {
            return Math.mulDiv(shares, 1, _initialShareScale, rounding);
        }

        return Math.mulDiv(shares, totalAssets(), supply, rounding);
    }

    function _deposit(address caller, address receiver, uint256 assets, uint256 shares) internal override {
        // Deposits buy additional gold exposure at the current oracle price.
        // The resulting ERC-4626 share count is still computed from totalAssets/totalSupply,
        // but the vault's gold inventory grows from the newly contributed assets.
        _transferIn(caller, assets);
        _setTotalGoldGrams(totalGoldGrams + _goldGramsForAssets(assets, Math.Rounding.Floor));
        _mint(receiver, shares);

        emit Deposit(caller, receiver, assets, shares);
    }

    function _withdraw(address caller, address receiver, address owner, uint256 assets, uint256 shares) internal override {
        if (caller != owner) {
            _spendAllowance(owner, caller, shares);
        }

        // Burning shares removes the redeemer's proportional claim on the vault's
        // tracked gold inventory. The oracle then revalues the remaining inventory.
        _setTotalGoldGrams(totalGoldGrams - _goldClaimForShares(shares, Math.Rounding.Floor));
        _burn(owner, shares);
        _transferOut(receiver, assets);

        emit Withdraw(caller, receiver, owner, assets, shares);
    }

    function _assetValuePerOunce() internal view returns (uint256) {
        return Math.mulDiv(goldOracle.latestPrice(), _assetScale, PRICE_DECIMALS);
    }

    function _goldGramsForAssets(uint256 assets, Math.Rounding rounding) internal view returns (uint256) {
        return Math.mulDiv(assets, TROY_OUNCE_GRAMS, _assetValuePerOunce(), rounding);
    }

    function _goldClaimForShares(uint256 shares, Math.Rounding rounding) internal view returns (uint256) {
        uint256 supply = totalSupply();
        if (supply == 0) {
            return 0;
        }

        return Math.mulDiv(totalGoldGrams, shares, supply, rounding);
    }

    function _setTotalGoldGrams(uint256 newTotalGoldGrams) internal {
        emit TotalGoldGramsUpdated(totalGoldGrams, newTotalGoldGrams);
        totalGoldGrams = newTotalGoldGrams;
    }

    function _decimalsOffset() internal view override returns (uint8) {
        return 18 - _assetTokenDecimals;
    }
}
