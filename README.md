# Industrial Equipment Procurement and Payment System Using Hyperledger Fabric

## 1. Project Overview

This project implements a blockchain-based industrial equipment procurement and payment system using Hyperledger Fabric.

It enables suppliers, manufacturers, and inspection agencies to manage equipment registration, purchase orders, private commercial agreements, dispatch, quality inspection, digital payments, and ownership transfers.

The system uses a permissioned blockchain network to provide transparency, traceability, secure transactions, and controlled access to confidential business information.

## 2. Technologies Used

- Hyperledger Fabric 2.5.16
- Hyperledger Fabric CA
- JavaScript and Node.js
- Express.js REST API
- React.js
- Vite
- Hyperledger Fabric Gateway
- Docker
- Private Data Collections
- IDC Token (1 IDC = INR 1)

## 3. Network Architecture

The network consists of three organizations:

| Organization | Role | Responsibilities |
|---|---|---|
| Org1 | Supplier | Equipment registration, dispatch, ownership transfer |
| Org2 | Manufacturer | Purchase orders, commercial agreements, payments |
| Org3 | Inspection Agency | Equipment inspection and approval/rejection |

All three organizations participate in the `procurementchannel`.

The network uses a Raft ordering service and TLS-enabled communication.
### Architecture Diagram

See [System Architecture](docs/architecture.md) for the complete architecture diagram.

## 4. Project Workflow

1. Supplier registers industrial equipment.
2. Manufacturer creates a purchase order.
3. Supplier and manufacturer create a confidential commercial agreement.
4. Supplier dispatches the equipment.
5. Inspection agency verifies equipment quality.
6. Manufacturer records payment after inspection approval.
7. Supplier transfers equipment ownership to the manufacturer.
8. Organizations can query public equipment records and transaction history according to their permissions.

## 5. Private Data Collection

The project uses a Private Data Collection named:

`CommercialAgreementCollection`

Only Org1MSP and Org2MSP are authorized to access confidential commercial agreement information.

Example agreement:

- Original Price: INR 25,00,000
- Discount: INR 2,00,000
- Final Price: INR 23,00,000

Org3 can access public equipment information and inspection records but cannot access the private agreement.

## 6. IDC Token System

The project implements an ERC-20-style IDC token using JavaScript chaincode.

- 1 IDC = INR 1
- Initial supply: 30,00,000 IDC
- Org2 is authorized to mint tokens.
- Organizations can transfer tokens.
- Token balances can be queried.
- Token allowances and delegated transfers are supported.
- Token burning is supported.
- Ins
