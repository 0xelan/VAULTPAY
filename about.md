# 🔐 VAULTPAY - Privacy-First USDC Payment Platform

## 💡 The Problem

Freelancers and SMEs face major challenges with payments:
- **High fees**: PayPal/Stripe charge 3-5% per transaction
- **Cross-border delays**: International transfers take 3-7 days
- **Chargebacks**: Merchants lose money to fraudulent disputes
- **No escrow**: Clients can refuse to pay after work is delivered
- **Crypto volatility**: Bitcoin/ETH prices fluctuate wildly

## ✨ Our Solution

**VAULTPAY** is a Web3 payment platform on Polygon that enables merchants to create shareable payment links settled in **USDC stablecoin**. With built-in escrow protection, dispute resolution, and milestone payments, it provides a trustless way to receive payments globally.

### Key Benefits:
- ⚡ **0.5% flat fee** (vs 3-5% traditional)
- 🌍 **Instant global settlement** - no waiting days
- 🔒 **Escrow protection** - funds secured in smart contract
- ⚖️ **Fair dispute resolution** - neutral arbitration
- 💵 **USDC stability** - always worth $1

---

## 🏗️ How It Works

### Invoice Flow:
```
1. Merchant creates invoice → Gets shareable link
2. Client pays with USDC → Funds held in escrow
3. Work delivered → Merchant releases payment
4. Dispute? → Arbiter resolves fairly
```

### Milestone Flow (for projects):
```
1. Create project with milestones (Design: $500, Dev: $1000, Launch: $500)
2. Client funds milestone 1 → Work begins
3. Milestone complete → Release payment
4. Repeat until project done
```

---

## 📱 Platform Pages

| Page | Description |
|------|-------------|
| **Landing** | Marketing homepage with features & CTA |
| **Dashboard** | Invoice overview, stats (total, pending, received) |
| **New Invoice** | Create payment request with amount, memo, due date |
| **Invoice Detail** | View invoice, QR code, share link, release/refund |
| **Payment** | Public page where clients pay invoices |
| **Receipt** | Payment confirmation with transaction details |
| **Disputes** | Manage payment disputes and resolutions |
| **Milestones** | Track project-based payments |
| **Settings** | Merchant profile and business info |

---

## 📜 Smart Contracts (Polygon Mainnet)

All 7 contracts deployed and verified:

| Contract | Address | Purpose |
|----------|---------|---------|
| **VaultPayInvoices** | `0x43401eda4e95EEE2C5b61F796F8b74E2C7F6cb38` | Core invoicing (create, pay, release, refund) |
| **VaultPayFeeManager** | `0xe0c3D35678C04e7362451fbc3A9f011934a46e42` | Platform fee management (0.5%) |
| **VaultPayMerchantRegistry** | `0xb6eDC3802212737DC9f3368AdA3A1310dfc1B8E4` | Merchant profiles & verification |
| **VaultPayInvoicesV2** | `0x5e243e054d3cee7cBDE482246b95e87EE0f3CE37` | Enhanced invoicing with fees |
| **VaultPayDisputes** | `0xeDE6D64d438c4cd5e0494567Fd7f813970DE543a` | Dispute resolution system |
| **VaultPayMilestones** | `0xC5A96B044B57D0D3dD326E623F32d651abD2c32a` | Milestone-based payments |
| **VaultPayYieldEscrow** | `0xdD50C97485c66e62bb115785bbF0f44921D83A63` | Yield-earning escrow via Aave V3 |

---

## 🔐 Security Features

- **ReentrancyGuard** - Prevents reentrancy attacks
- **AccessControl** - Role-based permissions (Admin, Arbiter)
- **Pausable** - Emergency stop mechanism
- **Escrow Pattern** - Funds held by contract, not merchant
- **OpenZeppelin v5** - Battle-tested libraries
- **114 tests passing** - Comprehensive test coverage

---

## 🛠️ Tech Stack

- **Blockchain**: Polygon PoS Mainnet
- **Smart Contracts**: Solidity 0.8.24, Hardhat, OpenZeppelin v5
- **Frontend**: React 18, TypeScript, Vite
- **Web3**: wagmi v2, viem
- **Auth**: Dynamic.xyz (walletless + wallet connect)
- **Styling**: TailwindCSS, Framer Motion
- **Token**: Native USDC on Polygon

---

## 🎯 Use Cases

1. **Freelancers**: Create invoices, get paid in USDC, avoid PayPal fees
2. **Agencies**: Milestone-based payments for client projects
3. **E-commerce**: Payment links for products/services
4. **International**: Instant cross-border payments without banks
5. **Contractors**: Escrow protection ensures payment for work

---

## 🚀 Live Demo

**Website**: https://vaultpay-pol.vercel.app/
**GitHub**: https://github.com/0xelan/VAULTPAY

---

## 🛣️ Future Roadmap

- [ ] IPFS metadata storage
- [ ] Email notifications
- [ ] Multi-currency (USDT, DAI)
- [ ] Recurring invoices
- [ ] Mobile app

---

**VAULTPAY** - Trustless payments for the Web3 economy 🚀
