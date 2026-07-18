// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import '@openzeppelin/contracts/access/Ownable.sol';
import '@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol';
import '@openzeppelin/contracts/token/ERC20/IERC20.sol';

contract Vesting is Ownable {
    using SafeERC20 for IERC20;

    struct VestingSchedule {
        uint256 totalAmount;
        uint256 released;
        uint64 start;
        uint64 duration;
    }

    IERC20 public immutable token;
    mapping(address => VestingSchedule) public schedules;

    event VestingCreated(address indexed beneficiary, uint256 amount, uint64 start, uint64 duration);
    event TokensReleased(address indexed beneficiary, uint256 amount);

    constructor(address tokenAddress) {
        _transferOwnership(msg.sender);
        token = IERC20(tokenAddress);
    }

    function createSchedule(address beneficiary, uint256 amount, uint64 start, uint64 duration) external onlyOwner {
        require(amount > 0, 'amount-zero');
        schedules[beneficiary] = VestingSchedule({ totalAmount: amount, released: 0, start: start, duration: duration });
        emit VestingCreated(beneficiary, amount, start, duration);
    }

    function release(address beneficiary) external {
        VestingSchedule storage schedule = schedules[beneficiary];
        require(schedule.totalAmount > 0, 'no-schedule');
        uint256 vested = vestedAmount(beneficiary);
        uint256 releasable = vested - schedule.released;
        require(releasable > 0, 'nothing-to-release');
        schedule.released += releasable;
        token.safeTransfer(beneficiary, releasable);
        emit TokensReleased(beneficiary, releasable);
    }

    function vestedAmount(address beneficiary) public view returns (uint256) {
        VestingSchedule storage schedule = schedules[beneficiary];
        if (schedule.totalAmount == 0) return 0;
        if (block.timestamp < schedule.start) return 0;
        uint256 elapsed = block.timestamp - schedule.start;
        if (elapsed >= schedule.duration) return schedule.totalAmount;
        return (schedule.totalAmount * elapsed) / schedule.duration;
    }
}
