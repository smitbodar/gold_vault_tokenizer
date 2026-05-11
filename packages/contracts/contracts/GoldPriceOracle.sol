// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract GoldPriceOracle is Ownable {
    uint8 public constant DECIMALS = 8;

    struct Snapshot {
        uint256 xauUsd;
        uint64 updatedAt;
    }

    Snapshot private _snapshot;

    event PriceUpdated(uint256 xauUsd, uint64 updatedAt);

    error InvalidPrice();

    constructor(address initialOwner, uint256 initialPrice) Ownable(initialOwner) {
        _setPrice(initialPrice);
    }

    function setPrice(uint256 xauUsd) external onlyOwner {
        _setPrice(xauUsd);
    }

    function latestPrice() external view returns (uint256) {
        return _snapshot.xauUsd;
    }

    function snapshotData() external view returns (uint256 xauUsd, uint64 updatedAt) {
        xauUsd = _snapshot.xauUsd;
        updatedAt = _snapshot.updatedAt;
    }

    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    {
        Snapshot memory snapshot = _snapshot;
        return (0, int256(snapshot.xauUsd), snapshot.updatedAt, snapshot.updatedAt, 0);
    }

    function _setPrice(uint256 xauUsd) internal {
        if (xauUsd == 0) revert InvalidPrice();
        uint64 timestamp = uint64(block.timestamp);
        _snapshot = Snapshot({xauUsd: xauUsd, updatedAt: timestamp});
        emit PriceUpdated(xauUsd, timestamp);
    }
}

