# ============================================================
#  VARIABLES
# ============================================================

SHELL		:= /bin/bash
ENV		:= .env
ENV_EXAMPLE	:= .env.example
NETWORK		?= sepolia

# Constructor arguments, needed to verify the contract on Sepolia Blockscout
# Usage: make verify ADDRESS=0x... OWNER=0x... [SUPPLY=1000000] [CAP=2000000]
ADDRESS		?=
OWNER		?=
SUPPLY		?= 1000000
CAP		?= 2000000

# MultiSig interaction arguments (defaults to deployed Sepolia addresses)
# Set STEP=1 on mint/pause/unpause/transfer to submit without auto-confirm/execute
TOKEN		?=
MULTISIG	?=
TO		?=
AMOUNT		?=
NEW_OWNER	?=
TX		?=
SIGNER		?=
STEP		?= 0

# ------------------------------------------------------------
#  General Variables
# ------------------------------------------------------------

ECHO     := echo
IGNORE   := 2>/dev/null || true
RM       := rm -rf
NPM      := npm
NPX      := npx

# ------------------------------------------------------------
#  Ansi Colors (TrueColor / Pre-evaluated escapes)
# ------------------------------------------------------------

RESET    := $(shell printf '\033[0m')
BLACK    := $(shell printf '\033[1;90m')
RED      := $(shell printf '\033[38;2;255;95;95m')
GREEN    := $(shell printf '\033[38;2;80;230;120m')
YELLOW   := $(shell printf '\033[38;2;255;215;0m')
BLUE     := $(shell printf '\033[38;2;90;160;255m')
MAGENTA  := $(shell printf '\033[38;2;215;135;255m')
CYAN     := $(shell printf '\033[38;2;0;225;255m')
WHITE    := $(shell printf '\033[1;97m')

# ============================================================
#  RULES
# ============================================================

.PHONY: all install env compile test test-cov node deploy-local deploy verify verify-multisig \
	mint pause unpause transfer ms-confirm ms-revoke ms-execute ms-status \
	check-env clean fclean re help

# ------------------------------------------------------------
#  all — Default target: install, compile and test
# ------------------------------------------------------------

all: install env compile test

# ------------------------------------------------------------
#  install — Install npm dependencies
# ------------------------------------------------------------

install:
	@$(ECHO) ">>> $(YELLOW)Installing dependencies...$(RESET)"
	@if [ -f package-lock.json ]; then $(NPM) ci; else $(NPM) install; fi
	@$(ECHO) ">>> $(GREEN)Dependencies installed.$(RESET)"

# ------------------------------------------------------------
#  env — Initialize .env from .env.example if missing
# ------------------------------------------------------------

env:
	@if [ ! -f $(ENV) ]; then \
		$(ECHO) ">>> $(YELLOW)Creating $(ENV) from $(ENV_EXAMPLE)...$(RESET)"; \
		cp $(ENV_EXAMPLE) $(ENV); \
		$(ECHO) ">>> $(GREEN)$(ENV) created. Fill in PRIVATE_KEY and MULTISIG_OWNERS before deploying.$(RESET)"; \
	fi

# ------------------------------------------------------------
#  compile — Compile the smart contracts in code/
# ------------------------------------------------------------

compile:
	@$(ECHO) ">>> $(YELLOW)Compiling contracts...$(RESET)"
	@$(NPM) run --silent compile
	@$(ECHO) ">>> $(CYAN)Done.$(RESET)"

# ------------------------------------------------------------
#  test — Run the contract test suite
# ------------------------------------------------------------

test:
	@$(ECHO) ">>> $(YELLOW)Running tests...$(RESET)"
	@$(NPM) run --silent test
	@$(ECHO) ">>> $(CYAN)Done.$(RESET)"

# ------------------------------------------------------------
#  test-cov — Run tests with Solidity coverage report
# ------------------------------------------------------------

test-cov:
	@$(ECHO) ">>> $(YELLOW)Running tests with coverage...$(RESET)"
	@$(NPM) run --silent coverage
	@$(ECHO) ">>> $(CYAN)Done.$(RESET)"

# ------------------------------------------------------------
#  node — Start a local Hardhat blockchain (blocking)
# ------------------------------------------------------------

node:
	@$(ECHO) ">>> $(YELLOW)Starting local Hardhat node on http://127.0.0.1:8545 ...$(RESET)"
	@$(NPM) run --silent node

# ------------------------------------------------------------
#  deploy-local — Deploy to the local node (run 'make node' first)
# ------------------------------------------------------------

deploy-local:
	@$(ECHO) ">>> $(YELLOW)Deploying to local Hardhat node...$(RESET)"
	@$(NPM) run --silent deploy:local
	@$(ECHO) ">>> $(GREEN)Local deployment completed.$(RESET)"

# ------------------------------------------------------------
#  check-env — Ensure secrets are set before touching a public network
# ------------------------------------------------------------

check-env:
	@if [ ! -f $(ENV) ]; then \
		$(ECHO) ">>> $(RED)$(ENV) not found. Run 'make env' and fill it in.$(RESET)"; \
		exit 1; \
	fi
	@if ! grep -qE '^PRIVATE_KEY=(0x)?[0-9a-fA-F]{64}' $(ENV); then \
		$(ECHO) ">>> $(RED)PRIVATE_KEY is missing, placeholder, or invalid in $(ENV).$(RESET)"; \
		exit 1; \
	fi

# ------------------------------------------------------------
#  deploy — Compile, test, then deploy to Ethereum Sepolia Testnet
# ------------------------------------------------------------

deploy: check-env compile test
	@$(ECHO) ">>> $(YELLOW)Deploying to $(NETWORK)...$(RESET)"
	@$(NPX) hardhat run deployment/deploy.js --network $(NETWORK)
	@$(ECHO) ">>> $(GREEN)Deployment completed.$(RESET)"

# ------------------------------------------------------------
#  verify — Verify the deployed contract on Sepolia Blockscout
# ------------------------------------------------------------

verify:
	@if [ -z "$(ADDRESS)" ] || [ -z "$(OWNER)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make verify ADDRESS=0x... OWNER=0x... [SUPPLY=$(SUPPLY)] [CAP=$(CAP)]$(RESET)"; \
		exit 1; \
	fi
	@$(ECHO) ">>> $(YELLOW)Verifying $(ADDRESS) on $(NETWORK)...$(RESET)"
	@$(NPX) hardhat verify --network $(NETWORK) $(ADDRESS) $(OWNER) $(SUPPLY) $(CAP)
	@$(ECHO) ">>> $(GREEN)Verification completed.$(RESET)"

# ------------------------------------------------------------
#  verify-multisig — Verify MultiSig42 on Sepolia Blockscout
# ------------------------------------------------------------

verify-multisig:
	@if [ -z "$(ADDRESS)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make verify-multisig ADDRESS=0x...$(RESET)"; \
		exit 1; \
	fi
	@$(ECHO) ">>> $(YELLOW)Verifying MultiSig42 ($(ADDRESS)) on $(NETWORK)...$(RESET)"
	@$(NPX) hardhat verify --network $(NETWORK) --constructor-args deployment/multisig-args.js $(ADDRESS)
	@$(ECHO) ">>> $(GREEN)MultiSig42 verification completed.$(RESET)"

# ------------------------------------------------------------
#  MultiSig governance helpers (owner-only Freya42 functions)
# ------------------------------------------------------------

MS_RUN = $(if $(PRIVATE_KEY),PRIVATE_KEY="$(PRIVATE_KEY)") \
	$(if $(PRIVATE_KEY_2),PRIVATE_KEY_2="$(PRIVATE_KEY_2)") \
	$(if $(PRIVATE_KEY_3),PRIVATE_KEY_3="$(PRIVATE_KEY_3)") \
	$(if $(SEPOLIA_RPC_URL),SEPOLIA_RPC_URL="$(SEPOLIA_RPC_URL)") \
	MS_TOKEN="$(TOKEN)" MS_MULTISIG="$(MULTISIG)" MS_SIGNER="$(SIGNER)" MS_STEP="$(STEP)" \
	$(NPX) hardhat run deployment/multisig.js --network $(NETWORK)

mint:
	@if [ -z "$(TO)" ] || [ -z "$(AMOUNT)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make mint TO=0x... AMOUNT=100 [STEP=1] [NETWORK=sepolia]$(RESET)"; \
		exit 1; \
	fi
	@MS_ACTION=mint MS_TO="$(TO)" MS_AMOUNT="$(AMOUNT)" $(MS_RUN)

pause:
	@MS_ACTION=pause $(MS_RUN)

unpause:
	@MS_ACTION=unpause $(MS_RUN)

transfer:
	@if [ -z "$(NEW_OWNER)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make transfer NEW_OWNER=0x... [STEP=1] [NETWORK=sepolia]$(RESET)"; \
		exit 1; \
	fi
	@MS_ACTION=transfer-ownership MS_NEW_OWNER="$(NEW_OWNER)" $(MS_RUN)

ms-confirm:
	@if [ -z "$(TX)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make ms-confirm TX=0 [SIGNER=2] [NETWORK=sepolia]$(RESET)"; \
		exit 1; \
	fi
	@MS_ACTION=confirm MS_TX="$(TX)" $(MS_RUN)

ms-revoke:
	@if [ -z "$(TX)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make ms-revoke TX=0 [SIGNER=1] [NETWORK=sepolia]$(RESET)"; \
		exit 1; \
	fi
	@MS_ACTION=revoke MS_TX="$(TX)" $(MS_RUN)

ms-execute:
	@if [ -z "$(TX)" ]; then \
		$(ECHO) ">>> $(RED)Usage: make ms-execute TX=0 [SIGNER=1] [NETWORK=sepolia]$(RESET)"; \
		exit 1; \
	fi
	@MS_ACTION=execute MS_TX="$(TX)" $(MS_RUN)

ms-status:
	@MS_ACTION=status $(MS_RUN)

# ------------------------------------------------------------
#  clean — Remove Hardhat build artifacts
# ------------------------------------------------------------

clean:
	@$(ECHO) ">>> $(YELLOW)Removing build artifacts...$(RESET)"
	@$(NPX) hardhat clean $(IGNORE)
	@$(RM) artifacts cache typechain-types coverage coverage.json
	@$(ECHO) ">>> $(CYAN)Clean completed.$(RESET)"

# ------------------------------------------------------------
#  fclean — Full purge (artifacts + node_modules). Keeps .env on purpose.
# ------------------------------------------------------------

fclean: clean
	@$(ECHO) ">>> $(RED)Performing full cleanup...$(RESET)"
	@$(RM) node_modules
	@$(ECHO) ">>> $(GREEN)Full clean completed ($(ENV) kept).$(RESET)"

# ------------------------------------------------------------
#  re — Clean everything and rebuild
# ------------------------------------------------------------

re: fclean all

# ------------------------------------------------------------
#  help — Show available rules
# ------------------------------------------------------------

help:
	@$(ECHO) ""
	@$(ECHO) " $(CYAN)GENERAL RULES$(RESET)"
	@$(ECHO) ""
	@$(ECHO) "     $(CYAN)all$(RESET)            	Install dependencies, create .env, compile and test"
	@$(ECHO) "     $(CYAN)install$(RESET)        	Install npm dependencies"
	@$(ECHO) "     $(CYAN)env$(RESET)            	Create .env from .env.example if missing"
	@$(ECHO) "     $(CYAN)clean$(RESET)          	Remove build artifacts and coverage output"
	@$(ECHO) "     $(CYAN)fclean$(RESET)         	clean + remove node_modules (keeps .env)"
	@$(ECHO) "     $(CYAN)re$(RESET)             	Full clean and rebuild"
	@$(ECHO) "     $(CYAN)help$(RESET)           	Show available rules"
	@$(ECHO) ""
	@$(ECHO) " $(CYAN)TOKEN RULES$(RESET)"
	@$(ECHO) ""
	@$(ECHO) "     $(CYAN)compile$(RESET)        	Compile the smart contracts in code/"
	@$(ECHO) "     $(CYAN)test$(RESET)           	Run the contract test suite"
	@$(ECHO) "     $(CYAN)test-cov$(RESET)       	Run tests with Solidity coverage report"
	@$(ECHO) "     $(CYAN)node$(RESET)           	Start a local Hardhat blockchain"
	@$(ECHO) "     $(CYAN)deploy-local$(RESET)   	Deploy to the local node (needs 'make node')"
	@$(ECHO) "     $(CYAN)deploy$(RESET)         	Check .env, compile, test, deploy to Sepolia Testnet"
	@$(ECHO) "     $(CYAN)verify$(RESET)         	Verify Freya42 on Blockscout: ADDRESS=0x... OWNER=0x... [SUPPLY=n] [CAP=n]"
	@$(ECHO) "     $(CYAN)verify-multisig$(RESET) 	Verify MultiSig42 on Blockscout: ADDRESS=0x... (uses MULTISIG_* in .env)"
	@$(ECHO) ""
	@$(ECHO) " $(CYAN)MULTISIG RULES (owner-only Freya42 actions; add STEP=1 to submit only)$(RESET)"
	@$(ECHO) ""
	@$(ECHO) "     $(CYAN)mint$(RESET)           	Mint tokens: TO=0x... AMOUNT=100"
	@$(ECHO) "     $(CYAN)pause$(RESET)          	Pause token transfers and minting"
	@$(ECHO) "     $(CYAN)unpause$(RESET)        	Unpause token transfers and minting"
	@$(ECHO) "     $(CYAN)transfer$(RESET)		Transfer ownership: NEW_OWNER=0x..."
	@$(ECHO) "     $(CYAN)ms-confirm$(RESET)     	Confirm pending tx: TX=0 [SIGNER=1|2|3|0x...]"
	@$(ECHO) "     $(CYAN)ms-revoke$(RESET)      	Revoke confirmation: TX=0 [SIGNER=1|2|3|0x...]"
	@$(ECHO) "     $(CYAN)ms-execute$(RESET)     	Execute confirmed tx: TX=0 [SIGNER=1|2|3|0x...]"
	@$(ECHO) "     $(CYAN)ms-status$(RESET)      	Show Freya42 & MultiSig42 state and transactions"
	@$(ECHO) ""
