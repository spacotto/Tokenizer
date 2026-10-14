// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

/**
 * @title MultiSig42
 * @notice M-of-N multi-signature wallet contract built as the governance bonus for 42 Tokenizer.
 * @dev Allows a set of owners to propose, confirm, and execute arbitrary transactions
 * once a defined confirmation threshold has been reached. Designed to own Tokenizer42,
 * mandating consensus for privileged actions (such as minting and pausing).
 */
contract MultiSig42 {

    // =========================================================================
    //  EVENTS
    // =========================================================================

    event Deposit(address indexed sender, uint256 amount, uint256 balance);
    event SubmitTransaction(
        address indexed owner,
        uint256 indexed txIndex,
        address indexed destination,
        uint256 value,
        bytes data
    );
    event ConfirmTransaction(address indexed owner, uint256 indexed txIndex);
    event RevokeConfirmation(address indexed owner, uint256 indexed txIndex);
    event ExecuteTransaction(address indexed owner, uint256 indexed txIndex);

    // =========================================================================
    //  STORAGE
    // =========================================================================

    struct Transaction {
        address destination; // Target contract or recipient address
        uint256 value;       // Native coin value in wei (e.g. BNB)
        bytes data;          // Calldata payload (e.g., encoded ABI call)
        bool executed;       // Execution status flag
        uint256 numConfirmations; // Current number of valid confirmations
    }

    /// @notice List of authorized multisig owners.
    address[] public owners;

    /// @notice Quick lookup to verify if an address is an authorized owner.
    mapping(address => bool) public isOwner;

    /// @notice Minimum number of confirmations required to execute a transaction.
    uint256 public numConfirmationsRequired;

    /// @notice Array of all submitted transactions.
    Transaction[] public transactions;

    /// @notice Mapping from transaction index => owner address => confirmation status.
    mapping(uint256 => mapping(address => bool)) public isConfirmed;

    // =========================================================================
    //  MODIFIERS
    // =========================================================================

    modifier onlyOwner() {
        require(isOwner[msg.sender], "MultiSig42: caller is not an owner");
        _;
    }

    modifier txExists(uint256 _txIndex) {
        require(_txIndex < transactions.length, "MultiSig42: transaction does not exist");
        _;
    }

    modifier notExecuted(uint256 _txIndex) {
        require(!transactions[_txIndex].executed, "MultiSig42: transaction already executed");
        _;
    }

    modifier notConfirmed(uint256 _txIndex) {
        require(!isConfirmed[_txIndex][msg.sender], "MultiSig42: transaction already confirmed by caller");
        _;
    }

    // =========================================================================
    //  CONSTRUCTOR & RECEIVE
    // =========================================================================

    /**
     * @notice Initializes the multi-signature contract.
     * @param _owners Array of initial signer addresses.
     * @param _numConfirmationsRequired Quorum threshold required to execute transactions.
     */
    constructor(address[] memory _owners, uint256 _numConfirmationsRequired) {
        require(_owners.length > 0, "MultiSig42: owners required");
        require(
            _numConfirmationsRequired > 0 && _numConfirmationsRequired <= _owners.length,
            "MultiSig42: invalid confirmation threshold"
        );

        for (uint256 i = 0; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0), "MultiSig42: zero address cannot be owner");
            require(!isOwner[owner], "MultiSig42: duplicate owner address");

            isOwner[owner] = true;
            owners.push(owner);
        }

        numConfirmationsRequired = _numConfirmationsRequired;
    }

    /// @notice Allows the contract to receive native currency (BNB).
    receive() external payable {
        emit Deposit(msg.sender, msg.value, address(this).balance);
    }

    // =========================================================================
    //  TRANSACTION LIFECYCLE
    // =========================================================================

    /**
     * @notice Submits a new transaction proposal.
     * @param _destination Target address to call.
     * @param _value Native value in wei to transmit.
     * @param _data Calldata bytecode payload.
     * @return txIndex The index of the newly registered transaction proposal.
     */
    function submitTransaction(
        address _destination,
        uint256 _value,
        bytes memory _data
    ) public onlyOwner returns (uint256 txIndex) {
        require(_destination != address(0), "MultiSig42: destination cannot be zero address");

        txIndex = transactions.length;

        transactions.push(
            Transaction({
                destination: _destination,
                value: _value,
                data: _data,
                executed: false,
                numConfirmations: 0
            })
        );

        emit SubmitTransaction(msg.sender, txIndex, _destination, _value, _data);
    }

    /**
     * @notice Confirms a pending transaction proposal.
     * @param _txIndex The index of the transaction to confirm.
     */
    function confirmTransaction(uint256 _txIndex)
        public
        onlyOwner
        txExists(_txIndex)
        notExecuted(_txIndex)
        notConfirmed(_txIndex)
    {
        Transaction storage transaction = transactions[_txIndex];
        transaction.numConfirmations += 1;
        isConfirmed[_txIndex][msg.sender] = true;

        emit ConfirmTransaction(msg.sender, _txIndex);
    }

    /**
     * @notice Revokes a previously granted confirmation for a pending transaction.
     * @param _txIndex The index of the transaction.
     */
    function revokeConfirmation(uint256 _txIndex)
        public
        onlyOwner
        txExists(_txIndex)
        notExecuted(_txIndex)
    {
        require(isConfirmed[_txIndex][msg.sender], "MultiSig42: transaction not confirmed by caller");

        Transaction storage transaction = transactions[_txIndex];
        transaction.numConfirmations -= 1;
        isConfirmed[_txIndex][msg.sender] = false;

        emit RevokeConfirmation(msg.sender, _txIndex);
    }

    /**
     * @notice Executes a confirmed transaction once quorum is achieved.
     * @dev Uses checks-effects-interactions pattern to guard against reentrancy.
     * @param _txIndex The index of the transaction to execute.
     */
    function executeTransaction(uint256 _txIndex)
        public
        onlyOwner
        txExists(_txIndex)
        notExecuted(_txIndex)
    {
        Transaction storage transaction = transactions[_txIndex];

        require(
            transaction.numConfirmations >= numConfirmationsRequired,
            "MultiSig42: quorum not reached"
        );

        // State update before external call (Reentrancy prevention)
        transaction.executed = true;

        (bool success, bytes memory returnData) = transaction.destination.call{value: transaction.value}(
            transaction.data
        );

        require(success, string(abi.encodePacked("MultiSig42: execution failed - ", returnData)));

        emit ExecuteTransaction(msg.sender, _txIndex);
    }

    // =========================================================================
    //  VIEW HELPERS
    // =========================================================================

    /**
     * @notice Returns total number of registered transactions.
     */
    function getTransactionCount() public view returns (uint256) {
        return transactions.length;
    }

    /**
     * @notice Returns array of all owner addresses.
     */
    function getOwners() public view returns (address[] memory) {
        return owners;
    }

    /**
     * @notice Retrieves transaction details.
     */
    function getTransaction(uint256 _txIndex)
        public
        view
        txExists(_txIndex)
        returns (
            address destination,
            uint256 value,
            bytes memory data,
            bool executed,
            uint256 numConfirmations
        )
    {
        Transaction storage transaction = transactions[_txIndex];
        return (
            transaction.destination,
            transaction.value,
            transaction.data,
            transaction.executed,
            transaction.numConfirmations
        );
    }
}
