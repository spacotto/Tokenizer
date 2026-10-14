// SPDX-License-Identifier: CC0-1.0
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Capped} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Capped.sol";
import {ERC20Pausable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title Tokenizer42
 * @notice BEP-20 / ERC-20 compliant token built for the 42 x BNB Chain project.
 * @dev Features:
 *  - Capped maximum supply (strictly bounded against infinite inflation).
 *  - Owner-restricted minting up to the cap limit.
 *  - Emergency pause mechanism allowing the owner to temporarily halt transfers.
 *  - Inherits battle-tested OpenZeppelin contracts to minimize vulnerability surface.
 */
contract Tokenizer42 is ERC20Capped, ERC20Pausable, Ownable {

    // =========================================================================
    //  EVENTS
    // =========================================================================

    /**
     * @notice Emitted when new tokens are minted by the contract owner.
     * @param to The recipient address receiving the newly minted tokens.
     * @param amount The quantity of tokens minted (in wei / 18-decimal units).
     */
    event TokensMinted(address indexed to, uint256 amount);

    // =========================================================================
    //  CONSTRUCTOR
    // =========================================================================

    /**
     * @notice Initializes the Tokenizer42 token.
     * @param initialOwner The address designated as the contract owner (admin privileges).
     * @param initialSupply Whole token amount to mint immediately to the initial owner.
     * @param maxCap Whole token maximum supply cap that can ever exist.
     */
    constructor(
        address initialOwner,
        uint256 initialSupply,
        uint256 maxCap
    )
        ERC20("Tokenizer42", "TK42")
        ERC20Capped(maxCap * 10 ** decimals())
        Ownable(initialOwner)
    {
        require(initialOwner != address(0), "Tokenizer42: owner cannot be zero address");
        require(initialSupply <= maxCap, "Tokenizer42: initial supply exceeds cap");

        if (initialSupply > 0) {
            // ERC20Capped internally enforces that _mint does not exceed cap()
            ERC20Capped._mint(initialOwner, initialSupply * 10 ** decimals());
        }
    }

    // =========================================================================
    //  RESTRICTED / PRIVILEGED FUNCTIONS (OWNER ONLY)
    // =========================================================================

    /**
     * @notice Mints new tokens to a specified recipient.
     * @dev Restricted to contract owner. Enforces cap constraint via ERC20Capped.
     * @param to The address receiving the newly created tokens.
     * @param amount Number of tokens to mint (in wei / 10^-18 units).
     */
    function mint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Tokenizer42: cannot mint to zero address");
        ERC20Capped._mint(to, amount);
        emit TokensMinted(to, amount);
    }

    /**
     * @notice Triggers emergency stop mechanism.
     * @dev Halts all token transfers, minting, and burning while active.
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Lifts the emergency stop mechanism.
     * @dev Restores normal transfer operations.
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // =========================================================================
    //  INTERNAL OVERRIDES (REQUIRED BY SOLIDITY MULTIPLE INHERITANCE)
    // =========================================================================

    /**
     * @dev Hook that is called before any transfer of tokens. This includes
     * minting and burning. Ensures that transfers respect both pause and cap limits.
     */
    function _update(
        address from,
        address to,
        uint256 value
    ) internal virtual override(ERC20Capped, ERC20Pausable) {
        super._update(from, to, value);
    }
}
