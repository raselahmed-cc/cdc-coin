// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import '@openzeppelin/contracts/access/Ownable.sol';
import '@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol';
import '@openzeppelin/contracts/token/ERC20/IERC20.sol';

contract Staking is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable stakingToken;
    uint256 public immutable rewardRate;
    uint256 public totalStaked;

    struct Stake { uint256 amount; uint256 startTime; bool active; }
    mapping(address => Stake) public stakes;

    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount, uint256 reward);

    constructor(address stakingTokenAddress, uint256 _rewardRate) {
        _transferOwnership(msg.sender);
        stakingToken = IERC20(stakingTokenAddress);
        rewardRate = _rewardRate;
    }

    function stake(uint256 amount) external {
        require(amount > 0, 'amount-zero');
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        Stake storage stakeData = stakes[msg.sender];
        if (stakeData.active) {
            uint256 pending = pendingReward(msg.sender);
            stakeData.amount += amount;
            stakeData.startTime = block.timestamp;
            emit Unstaked(msg.sender, amount, pending);
        } else {
            stakeData.amount = amount;
            stakeData.startTime = block.timestamp;
            stakeData.active = true;
        }
        totalStaked += amount;
        emit Staked(msg.sender, amount);
    }

    function unstake() external {
        Stake storage stakeData = stakes[msg.sender];
        require(stakeData.active, 'nothing-to-unstake');
        uint256 reward = pendingReward(msg.sender);
        uint256 amount = stakeData.amount;
        stakingToken.safeTransfer(msg.sender, amount + reward);
        delete stakes[msg.sender];
        totalStaked -= amount;
        emit Unstaked(msg.sender, amount, reward);
    }

    function pendingReward(address user) public view returns (uint256) {
        Stake storage stakeData = stakes[user];
        if (!stakeData.active) return 0;
        uint256 elapsed = block.timestamp - stakeData.startTime;
        return (stakeData.amount * rewardRate * elapsed) / 1e18;
    }
}
