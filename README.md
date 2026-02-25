<div align="center">

# ⚡ VaultPay

### Yield-Earning Escrow Payments on Polygon

![Polygon Mainnet](https://img.shields.io/badge/Polygon-Mainnet-7B3FE4?style=for-the-badge&logo=polygon&logoColor=white)
![Solidity 0.8.24](https://img.shields.io/badge/Solidity-0.8.24-363636?style=for-the-badge&logo=solidity&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Aave V3](https://img.shields.io/badge/Aave-V3-2EBAC6?style=for-the-badge&logo=aave&logoColor=white)

**Create invoices. Escrow USDC. Earn yield while funds settle.**

VaultPay is a DeFi-native payment platform that deposits escrowed USDC into Aave V3 — so merchants earn yield on every payment that sits in escrow. Built on Polygon with real USDC, real Aave, real yield.

[Live App](https://vaultpay-pol.vercel.app) · [Smart Contracts](#-smart-contracts) · [Features](#-features) · [Architecture](#-architecture)

---

</div>

## The Problem

Freelancers and businesses lose money on every transaction:

| Pain Point | Status Quo |
|:---|:---|
| **Payment fees** | PayPal / Stripe charge 3–5% per transaction |
| **Cross-border delays** | Wire transfers take 3–7 business days |
| **Idle escrow funds** | Funds sit in contracts earning nothing |
| **Chargeback risk** | Merchants absorb fraudulent disputes |
| **Crypto volatility** | BTC/ETH payments fluctuate wildly |

## The Solution

VaultPay fixes all of this with **yield-earning escrow** on Polygon:

- **0.5% flat fee** — not 3–5%
- **Instant settlement** — Polygon block time ~2s
- **Yield on escrow** — funds deposited into Aave V3 earn interest while escrowed
- **USDC stability** — always pegged to $1
- **Dispute arbitration** — fair resolution with split outcomes
- **Milestone payments** — progressive funding for projects

---

## ✨ Features

### 🏦 Yield-Earning Escrow
Escrowed USDC is automatically deposited into **Aave V3** on Polygon. Merchants earn yield on every payment sitting in escrow. When released, the principal + accrued yield goes to the merchant.

### 💳 Invoice Management
Create invoices with amount, memo, and due dates. Share payment links with QR codes. Track status in real-time: `Unpaid → Paid → Released`.

### 🔒 Smart Contract Escrow
Funds are held by the contract — not the merchant. Release after delivery, refund if issues arise. No trust required.

### ⚖️ Dispute Resolution
7-day dispute window after payment. Neutral arbiter resolves conflicts. Outcomes: full release, full refund, or custom split.

### 📊 Milestone Payments
Split projects into milestones with individual amounts. Progressive funding — client pays per milestone, merchant releases per completion.

### 👤 Merchant Registry
On-chain business profiles. Custom payout addresses. Operator roles for teams.

### 🌗 Dark UI
Minimal dark interface. Space Grotesk typography. Emerald/teal accent system. Designed for extended use.

---

## 📜 Smart Contracts

All **7 contracts** deployed on **Polygon PoS Mainnet** using real USDC (`0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359`):

| Contract | Address | Description |
|:---|:---|:---|
| **VaultPayInvoices** | [`0x43401eda4e95EEE2C5b61F796F8b74E2C7F6cb38`](https://polygonscan.com/address/0x43401eda4e95EEE2C5b61F796F8b74E2C7F6cb38) | Core V1 invoicing — create, pay, release, refund |
| **VaultPayFeeManager** | [`0xe0c3D35678C04e7362451fbc3A9f011934a46e42`](https://polygonscan.com/address/0xe0c3D35678C04e7362451fbc3A9f011934a46e42) | Timelock-protected fee management (0.5%) |
| **VaultPayMerchantRegistry** | [`0xb6eDC3802212737DC9f3368AdA3A1310dfc1B8E4`](https://polygonscan.com/address/0xb6eDC3802212737DC9f3368AdA3A1310dfc1B8E4) | On-chain merchant profiles & operators |
| **VaultPayInvoicesV2** | [`0x5e243e054d3cee7cBDE482246b95e87EE0f3CE37`](https://polygonscan.com/address/0x5e243e054d3cee7cBDE482246b95e87EE0f3CE37) | Enhanced invoicing with fee integration |
| **VaultPayDisputes** | [`0xeDE6D64d438c4cd5e0494567Fd7f813970DE543a`](https://polygonscan.com/address/0xeDE6D64d438c4cd5e0494567Fd7f813970DE543a) | Dispute resolution with arbiter roles |
| **VaultPayMilestones** | [`0xC5A96B044B57D0D3dD326E623F32d651abD2c32a`](https://polygonscan.com/address/0xC5A96B044B57D0D3dD326E623F32d651abD2c32a) | Milestone-based progressive payments |
| **VaultPayYieldEscrow** | [`0xdD50C97485c66e62bb115785bbF0f44921D83A63`](https://polygonscan.com/address/0xdD50C97485c66e62bb115785bbF0f44921D83A63) | Aave V3 yield-earning escrow |

### External Integrations

| Protocol | Address | Role |
|:---|:---|:---|
| **USDC (Native)** | `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359` | Payment token |
| **Aave V3 Pool** | `0x794a61358D6845594F94dc1DB02A252b5b4814aD` | Yield source |
| **aUSDC** | `0x625E7708f30cA75bfd92586e17077590C60eb4cD` | Yield-bearing token |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     VaultPay Frontend                            │
│  React 18 · TypeScript · Vite · wagmi v2 · viem                 │
│  ┌──────────┐ ┌──────────┐ ┌─────────┐ ┌──────┐ ┌───────────┐  │
│  │Dashboard │ │ Invoices │ │  Yield  │ │ Pay  │ │ Disputes  │  │
│  └────┬─────┘ └────┬─────┘ └────┬────┘ └──┬───┘ └─────┬─────┘  │
└───────┼────────────┼────────────┼──────────┼───────────┼────────┘
        │            │            │          │           │
        ▼            ▼            ▼          ▼           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Dynamic.xyz Auth Layer                        │
│            Walletless login + Wallet Connect                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Polygon PoS Mainnet                           │
│                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐  │
│  │ VaultPayInvoices  │  │ VaultPayInvoicesV2│  │VaultPayDisputes│ │
│  │ (V1 - Core)      │  │ (V2 - Enhanced)  │  │ (Arbitration) │  │
│  └──────────────────┘  └──────────────────┘  └───────────────┘  │
│                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐  │
│  │VaultPayMilestones│  │VaultPayMerchant  │  │VaultPayFee    │  │
│  │ (Progressive)    │  │ Registry         │  │ Manager       │  │
│  └──────────────────┘  └──────────────────┘  └───────────────┘  │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              VaultPayYieldEscrow                         │   │
│  │    USDC → Aave V3 Pool → aUSDC (yield) → Release       │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🖥️ Pages

| Route | Page | Description |
|:---|:---|:---|
| `/` | Landing | Marketing homepage with feature showcase |
| `/app` | Dashboard | Invoice stats, balances, recent activity |
| `/app/new` | New Invoice | Create payment request with amount & memo |
| `/app/invoice/:id` | Invoice Detail | View, share link, QR code, release/refund |
| `/pay/:id` | Payment | Public page where clients pay invoices |
| `/receipt/:id` | Receipt | Payment confirmation with tx details |
| `/app/yield` | Yield | Create yield-earning escrow, view earnings |
| `/app/disputes` | Disputes | Manage and resolve payment disputes |
| `/app/milestones` | Milestones | Progressive project-based payments |
| `/app/settings` | Settings | Merchant profile and payout config |

---

## 🛠️ Tech Stack

| Layer | Technology |
|:---|:---|
| **Blockchain** | Polygon PoS Mainnet (Chain ID: 137) |
| **Smart Contracts** | Solidity 0.8.24, Hardhat, OpenZeppelin v5 |
| **DeFi Integration** | Aave V3 (yield on escrowed USDC) |
| **Frontend** | React 18, TypeScript, Vite |
| **Web3** | wagmi v2, viem |
| **Auth** | Dynamic.xyz (walletless + wallet connect) |
| **Styling** | TailwindCSS, Framer Motion |
| **Token** | Native USDC on Polygon |
| **Design** | Dark theme, Space Grotesk, JetBrains Mono |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
git clone https://github.com/0xelan/VAULTPAY.git
cd VAULTPAY

# Install all dependencies
npm install

# Set up environment
cp .env.example .env
# Fill in your values (see .env.example)

# Start dev server
cd apps/web && npm run dev
```

### Environment Variables

```env
VITE_DYNAMIC_ENVIRONMENT_ID=your-dynamic-env-id
VITE_CHAIN_ID=137
VITE_USDC_ADDRESS=0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359

# Contract addresses (Polygon Mainnet)
VITE_INVOICE_CONTRACT_ADDRESS=0x43401eda4e95EEE2C5b61F796F8b74E2C7F6cb38
VITE_FEE_MANAGER_ADDRESS=0xe0c3D35678C04e7362451fbc3A9f011934a46e42
VITE_MERCHANT_REGISTRY_ADDRESS=0xb6eDC3802212737DC9f3368AdA3A1310dfc1B8E4
VITE_INVOICES_V2_ADDRESS=0x5e243e054d3cee7cBDE482246b95e87EE0f3CE37
VITE_DISPUTES_ADDRESS=0xeDE6D64d438c4cd5e0494567Fd7f813970DE543a
VITE_MILESTONES_ADDRESS=0xC5A96B044B57D0D3dD326E623F32d651abD2c32a
VITE_YIELD_ESCROW_ADDRESS=0xdD50C97485c66e62bb115785bbF0f44921D83A63
```

### Deploy Contracts

```bash
cd packages/contracts

# Deploy all 7 contracts to Polygon
npx hardhat run scripts/deploy-all.ts --network polygon
```

---

## 🔐 Security

| Feature | Implementation |
|:---|:---|
| **Reentrancy Protection** | OpenZeppelin ReentrancyGuard on all state-changing functions |
| **Access Control** | Role-based (Admin, Arbiter) via AccessControl |
| **Pausable** | Emergency circuit breaker on critical contracts |
| **Escrow Pattern** | Funds held by contract, not by any individual |
| **Fee Timelock** | 48-hour timelock on fee changes via FeeManager |
| **Optimizer** | Solidity optimizer with 200 runs + viaIR enabled |
| **OpenZeppelin v5** | Latest battle-tested library versions |

---

## 🧪 Testing

```bash
cd packages/contracts
npx hardhat test
```

**114 tests passing** across all contracts:

| Contract | Tests |
|:---|:---|
| VaultPayInvoices | 27 |
| VaultPayInvoicesV2 | 18 |
| VaultPayDisputes | 17 |
| VaultPayMilestones | 18 |
| VaultPayMerchantRegistry | 17 |
| VaultPayFeeManager | 17 |

---

## 📂 Project Structure

```
VaultPay/
├── apps/
│   └── web/                    # React frontend
│       ├── src/
│       │   ├── abi/            # Contract ABIs
│       │   ├── components/     # UI components
│       │   ├── config/         # App configuration
│       │   ├── hooks/          # React hooks (wagmi)
│       │   ├── pages/          # Route pages
│       │   └── types/          # TypeScript types
│       └── index.html
├── packages/
│   └── contracts/              # Smart contracts
│       ├── contracts/          # Solidity source
│       ├── scripts/            # Deploy scripts
│       └── test/               # Hardhat tests
├── .env.example
├── package.json
└── README.md
```

---

## 🛣️ Roadmap

- [x] V1 Core Invoicing Contract
- [x] V2 Enhanced Invoicing with Fees
- [x] Dispute Resolution System
- [x] Milestone-Based Payments
- [x] Merchant Registry
- [x] Fee Management with Timelock
- [x] **Yield-Earning Escrow (Aave V3)**
- [x] Dark Theme UI Redesign
- [ ] IPFS Metadata Storage
- [ ] Email/Push Notifications
- [ ] Multi-token Support (USDT, DAI)
- [ ] Recurring Invoices
- [ ] Mobile App

---

## 📄 License

MIT

---

<div align="center">

**VaultPay** — Pay. Escrow. Earn yield.

Built on Polygon · Powered by Aave V3 · Settled in USDC

</div>
