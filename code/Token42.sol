// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title Token42 (placeholder name — must contain "42")
/// @notice BEP-20 token (ERC-20 compatible) for the 42 Tokenizer project.
/// @dev TODO: finalize name, ticker, supply policy and privileged functions.
contract Token42 is ERC20, Ownable {
    /// @param initialOwner Address receiving ownership and the initial supply.
    /// @param initialSupply Initial supply in whole tokens (scaled by decimals()).
    constructor(address initialOwner, uint256 initialSupply)
        ERC20("Token42", "TK42")
        Ownable(initialOwner)
    {
        _mint(initialOwner, initialSupply * 10 ** decimals());
    }
}
