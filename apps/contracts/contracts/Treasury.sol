// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import '@openzeppelin/contracts/access/Ownable.sol';
import '@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol';
import '@openzeppelin/contracts/token/ERC20/IERC20.sol';

contract Treasury is Ownable {
    using SafeERC20 for IERC20;

    address public immutable token;

    event FundsDeposited(address indexed tokenAddress, uint256 amount);
    event FundsReleased(address indexed to, uint256 amount);

    constructor(address _token) {
        _transferOwnership(msg.sender);
        token = _token;
    }

    function deposit(uint256 amount) external onlyOwner {
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        emit FundsDeposited(token, amount);
    }

    function release(address to, uint256 amount) external onlyOwner {
        IERC20(token).safeTransfer(to, amount);
        emit FundsReleased(to, amount);
    }
}
