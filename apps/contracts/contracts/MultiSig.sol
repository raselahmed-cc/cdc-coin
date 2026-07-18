// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import '@openzeppelin/contracts/utils/Address.sol';

contract MultiSig {
    using Address for address;

    address[] public owners;
    mapping(address => bool) public isOwner;
    uint256 public required;
    uint256 public nonce;

    struct Transaction {
        address to;
        uint256 value;
        bytes data;
        bool executed;
    }

    mapping(uint256 => Transaction) public transactions;
    mapping(uint256 => mapping(address => bool)) public confirmations;

    event Submission(uint256 indexed txId);
    event Confirmation(address indexed sender, uint256 indexed txId);
    event Execution(uint256 indexed txId);

    constructor(address[] memory _owners, uint256 _required) {
        require(_owners.length > 0, 'owners-required');
        require(_required > 0 && _required <= _owners.length, 'invalid-required');

        for (uint256 i; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0), 'invalid-owner');
            require(!isOwner[owner], 'duplicate-owner');
            isOwner[owner] = true;
            owners.push(owner);
        }
        required = _required;
    }

    function submit(address to, uint256 value, bytes memory data) external onlyOwner returns (uint256 txId) {
        txId = nonce++;
        transactions[txId] = Transaction({ to: to, value: value, data: data, executed: false });
        emit Submission(txId);
    }

    function confirm(uint256 txId) external onlyOwner {
        require(!transactions[txId].executed, 'tx-executed');
        require(!confirmations[txId][msg.sender], 'tx-confirmed');
        confirmations[txId][msg.sender] = true;
        emit Confirmation(msg.sender, txId);
    }

    function execute(uint256 txId) external onlyOwner {
        require(!transactions[txId].executed, 'tx-executed');
        uint256 count;
        for (uint256 i; i < owners.length; i++) {
            if (confirmations[txId][owners[i]]) count++;
        }
        require(count >= required, 'confirmations-required');

        Transaction storage txn = transactions[txId];
        txn.executed = true;
        (bool success,) = txn.to.call{ value: txn.value }(txn.data);
        require(success, 'execution-failed');
        emit Execution(txId);
    }

    modifier onlyOwner() {
        require(isOwner[msg.sender], 'not-owner');
        _;
    }
}
