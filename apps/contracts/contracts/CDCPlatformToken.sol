// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import '@openzeppelin/contracts/token/ERC20/ERC20.sol';
import '@openzeppelin/contracts/access/Ownable.sol';
import '@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol';

contract CDCPlatformToken is ERC20, Ownable, ERC20Permit {
    uint256 public immutable maxSupply;

    constructor(uint256 initialSupply) ERC20('CDC Platform Token', 'CDC') ERC20Permit('CDC Platform Token') {
        _transferOwnership(msg.sender);
        maxSupply = initialSupply;
        _mint(msg.sender, initialSupply);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= maxSupply, 'exceeds-max-supply');
        _mint(to, amount);
    }
}
