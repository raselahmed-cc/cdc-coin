// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import '@openzeppelin/contracts/access/Ownable.sol';

contract Timelock is Ownable {
    uint256 public immutable delay;

    struct Operation { uint256 readyTime; bool executed; }
    mapping(bytes32 => Operation) public operations;

    event Queued(bytes32 indexed id, uint256 readyTime);
    event Executed(bytes32 indexed id);

    constructor(uint256 _delay) {
        _transferOwnership(msg.sender);
        delay = _delay;
    }

    function queue(bytes32 id) external onlyOwner {
        operations[id] = Operation({ readyTime: block.timestamp + delay, executed: false });
        emit Queued(id, block.timestamp + delay);
    }

    function execute(bytes32 id) external onlyOwner {
        Operation storage op = operations[id];
        require(op.readyTime != 0, 'not-queued');
        require(block.timestamp >= op.readyTime, 'delay-not-passed');
        require(!op.executed, 'already-executed');
        op.executed = true;
        emit Executed(id);
    }
}
