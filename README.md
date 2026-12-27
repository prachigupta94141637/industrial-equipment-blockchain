# IndusChain – Industrial Equipment Procurement and Payment System

## 1. Project Overview

IndusChain is a blockchain-based industrial equipment procurement and payment system developed using Hyperledger Fabric.

The system manages the procurement lifecycle of industrial equipment between suppliers, manufacturers and inspection agencies. It provides a shared, tamper-evident ledger for recording equipment registration, purchase orders, dispatch, inspection, payment and ownership transfer.

The project also implements IndustrialCoin (IDC), a demonstration token used for digital payment transactions. Private commercial agreements are stored using Hyperledger Fabric Private Data Collections so that only authorised organisations can access confidential agreement details.

## 2. Project Objectives

- Establish a permissioned blockchain network using Hyperledger Fabric.
- Implement a procurement workflow involving three organisations.
- Record equipment and procurement transactions on the blockchain.
- Restrict operations according to organisation identities.
- Protect confidential commercial agreement information.
- Implement IDC token balances and transfers.
- Integrate the blockchain network with a Node.js REST API.
- Provide a React-based dashboard for interacting with the system.
- Maintain transaction history and blockchain event information.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| Hyperledger Fabric 2.5.16 | Permissioned blockchain network |
| Hyperledger Fabric CA 1.5.17 | Certificate and identity management |
| JavaScript | Smart contracts and backend development |
| Node.js | Backend runtime |
| Express.js | REST API |
| Fabric Gateway | Backend connection to Fabric |
| gRPC | Communication with Fabric |
| React | Frontend dashboard |
| Vite | Frontend development and build tool |
| Docker | Containerisation |
| Docker Compose | Network container management |
| Ubuntu 22.04 on WSL2 | Development environment |
| Git and GitHub | Version control |

## 4. Network Architecture

The project uses one Hyperledger Fabric channel named `procurementchannel`.

Three organisations participate in the channel:

| Organisation | MSP ID | Responsibility |
|---|---|---|
| Org1 | Org1MSP | Supplier |
| Org2 | Org2MSP | Manufacturer / Buyer |
| Org3 | Org3MSP | Inspection Agency |

### Network components

- One peer for Org1.
- One peer for Org2.
- One peer for Org3.
- One Raft ordering service.
- TLS-enabled peer and orderer communication.
- Fabric CA-based identity management.
- One shared procurement channel.

Org1 and Org2 were established initially. Org3 was subsequently added to the existing channel without resetting the network or deleting existing procurement records.

### Architecture diagram

```mermaid
flowchart TB
    UI[React Frontend Dashboard]
    API[Node.js and Express REST API]
    GW[Hyperledger Fabric Gateway]

    subgraph FABRIC["Hyperledger Fabric Network"]
        subgraph CHANNEL["procurementchannel"]
            P1[Org1 Peer - Supplier]
            P2[Org2 Peer - Manufacturer]
            P3[Org3 Peer - Inspector]
            ORDERER[Raft Ordering Service]
        end

        PDC[CommercialAgreementCollection]
        CC1[Procurement Chaincode]
        CC2[IDC Token Chaincode]
    end

    UI --> API
    API --> GW
    GW --> P1
    GW --> P2
    GW --> P3
    P1 --- ORDERER
    P2 --- ORDERER
    P3 --- ORDERER
    CC1 --> PDC
    P1 --> CC1
    P2 --> CC1
    P3 --> CC1
    P1 --> CC2
    P2 --> CC2
```

### Channel design

A channel is a private communication and ledger space shared by its member organisations.

All three organisations participate in `procurementchannel`, allowing them to access the public procurement records permitted by the smart contracts.

The channel provides a common transaction history and shared ledger state. The Private Data Collection provides an additional confidentiality layer for selected commercial information.

## 5. Organisation Responsibilities

### Org1 – Supplier

- Register industrial equipment.
- Create commercial agreement information.
- Dispatch equipment.
- Transfer equipment ownership after payment.

### Org2 – Manufacturer / Buyer

- Create purchase orders.
- Participate in commercial agreements.
- Make procurement payments after successful inspection.
- Transfer IDC tokens.

### Org3 – Inspection Agency

- Inspect dispatched equipment.
- Submit inspection results.
- Approve or reject equipment.
- Record inspection remarks.

Organisation permissions are checked in the procurement smart contract using the caller's MSP identity.

## 6. Procurement Workflow

The procurement process follows these stages:

1. **Equipment registration:** Org1 registers industrial equipment on the blockchain.
2. **Purchase order:** Org2 creates a purchase order for the registered equipment.
3. **Commercial agreement:** Org1 and Org2 store confidential agreement information through the private data collection.
4. **Equipment dispatch:** Org1 dispatches the equipment.
5. **Inspection:** Org3 inspects the dispatched equipment.
6. **Inspection decision:** Org3 records an approval or rejection.
7. **Payment:** Org2 records payment only after inspection approval.
8. **Ownership transfer:** Org1 transfers equipment ownership after payment is recorded.

### Workflow restrictions

- Only Org1 can register equipment.
- Only Org2 can create purchase orders.
- Only Org1 can dispatch equipment.
- Only Org3 can submit inspection results.
- Payment requires approved inspection.
- Duplicate payment is rejected by the procurement contract.
- Ownership transfer requires payment to be marked as PAID.
- Ownership transfer is restricted to Org1.

A rejected inspection prevents the normal payment and ownership-transfer workflow from proceeding.

## 7. Smart Contracts / Chaincode

The project contains two main chaincode components.

### 7.1 Procurement Chaincode

Location:

`chaincode/procurement/contract.js`

The procurement chaincode manages the equipment procurement lifecycle.

Main operations include:

- Equipment registration.
- Purchase order creation.
- Commercial agreement creation.
- Commercial agreement retrieval.
- Equipment dispatch.
- Inspection approval or rejection.
- Payment recording.
- Equipment ownership transfer.
- Equipment information retrieval.
- Purchase order retrieval.
- Equipment transaction history.

The contract uses the Fabric client identity to identify the calling organisation.

The organisation MSP ID is checked before authorised operations are executed.

### 7.2 IDC Token Chaincode

Location:

`chaincode/token/contract.js`

The IDC token chaincode supports the demonstration digital payment system.

IndustrialCoin is represented as an on-ledger token.

The intended conversion used in the demonstration is:

**1 IDC = INR 1**

Token functionality is implemented through the token contract. Refer to its transaction methods for the exact supported operations, including balance queries and token transfers.

## 8. Private Data Collection

Hyperledger Fabric Private Data Collections are used to protect confidential commercial agreement information.

Collection configuration:

`collections/collections_config.json`

Collection name:

`CommercialAgreementCollection`

The collection restricts access to authorised organisations, Org1MSP and Org2MSP.

The private agreement can contain information such as:

- Original equipment price.
- Discount amount.
- Final agreed price.
- Other confidential commercial terms.

### How private data works

1. An authorised organisation submits private agreement information.
2. Fabric distributes private data only to authorised collection members.
3. The private data is stored in the authorised organisations' private databases.
4. A hash of the private data is recorded on the channel ledger.
5. Other channel members can verify the recorded hash but cannot retrieve the private agreement through the restricted collection.

Org3 can participate in the procurement channel without receiving the confidential agreement details.

## 9. IndustrialCoin (IDC) Token System

IndustrialCoin is used as a demonstration payment mechanism for procurement transactions.

The system maintains token information on the Fabric ledger.

The demonstration uses the conversion:

**1 IDC = INR 1**

Token balances and transfer events can be retrieved through the backend API.

The token contract is maintained separately from the procurement contract.

The procurement payment record and token transfer are separate blockchain operations in the current implementation. They should not be treated as one atomic transaction.

## 10. Project Folder Structure

```text
industrial-equipment-blockchain/
│
├── api/
│   ├── server.js
│   ├── connection.js
│   └── package.json
│
├── bin/
│
├── builders/
│
├── chaincode/
│   ├── procurement/
│   │   ├── contract.js
│   │   └── package.json
│   │
│   └── token/
│       ├── contract.js
│       └── package.json
│
├── collections/
│   └── collections_config.json
│
├── config/
│
├── docs/
│   └── architecture.md
│
├── fabric-samples/
│   └── test-network/
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── index.html
│
├── scripts/
│
├── wallets/
│
├── install-fabric.sh
└── README.md
```

## 11. Prerequisites

The development environment uses:

- Ubuntu 22.04 through WSL2.
- Docker and Docker Compose.
- Node.js and npm.
- Hyperledger Fabric binaries and samples.
- Git.

Check the installed versions:

```bash
docker --version
docker compose version
node --version
npm --version
```

## 12. Installation and Setup

Clone the repository:

```bash
git clone https://github.com/prachigupta94141637/industrial-equipment-blockchain.git
```

Enter the project:

```bash
cd industrial-equipment-blockchain
```

Install project dependencies:

```bash
cd api
npm install
cd ..
```

Install frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

The chaincode dependencies are maintained separately in their respective directories.

## 13. Starting the Fabric Network

Navigate to the Fabric test network:

```bash
cd ~/industrial-equipment-blockchain/fabric-samples/test-network
```

The initial network setup uses Org1, Org2 and the Raft ordering service.

For a fresh environment, use the Fabric test-network startup procedure configured for this project and create the channel:

`procurementchannel`

The project uses TLS-enabled communication and Fabric CA identities.

Do not run a fresh network setup over an existing demonstration network unless you intentionally want to rebuild it. Preserve the existing ledger when continuing an already configured deployment.

## 14. Adding Org3 to the Existing Channel

Org3 is added without resetting the existing network.

Navigate to the Org3 onboarding directory:

```bash
cd ~/industrial-equipment-blockchain/fabric-samples/test-network/addOrg3
```

Run:

```bash
./addOrg3.sh up -c procurementchannel
```

Verify that Org3 has joined the channel:

```bash
cd ~/industrial-equipment-blockchain/fabric-samples/test-network
```

Load Org3 environment variables:

```bash
. scripts/envVar.sh
setGlobals 3
```

Check the joined channels:

```bash
peer channel list
```

The output should include:

`procurementchannel`

## 15. Chaincode Deployment

The project uses separate chaincodes for procurement and IDC token operations.

- Procurement chaincode: `procurement`
- Token chaincode: `idcToken`

The deployment lifecycle uses the Hyperledger Fabric chaincode lifecycle:

1. Package the chaincode.
2. Install the package on the required peers.
3. Approve the chaincode definition for each organisation.
4. Commit the definition to the channel.
5. Verify the committed chaincode.

The procurement and token contracts have their own versions and sequence numbers.

Use the project's existing deployment scripts and the configured package names when upgrading an existing deployment. Do not redeploy or change sequence numbers casually on a running network.

## 16. Starting the Backend API

Open an Ubuntu terminal:

```bash
cd ~/industrial-equipment-blockchain/api
```

Install dependencies:

```bash
npm install
```

Start the backend:

```bash
npm start
```

Expected startup message:

```text
Blockchain API running at http://localhost:3000
Listening for IDCTransfer events...
```

The backend connects to Hyperledger Fabric through Fabric Gateway.

It exposes REST endpoints for equipment, procurement, agreements, payments, ownership transfers, token balances and token events.

## 17. Starting the Frontend

Open another Ubuntu terminal:

```bash
cd ~/industrial-equipment-blockchain/frontend
```

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Open the local address printed by Vite in the terminal.

The default Vite address is:

`http://localhost:5173/`

If port 5173 is already occupied, Vite automatically selects another available port, such as 5174.

## 18. REST API Documentation

The backend server runs on:

`http://localhost:3000`

### API endpoint reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API availability |
| GET | `/equipment/:id` | Retrieve equipment information |
| GET | `/equipment/:id/history` | Retrieve equipment transaction history |
| GET | `/equipment/:id/agreement` | Retrieve private commercial agreement |
| GET | `/tokens/:owner/balance` | Retrieve token balance |
| GET | `/tokens/events` | Retrieve token transfer events |
| POST | `/equipment` | Register equipment |
| POST | `/purchase-orders` | Create purchase order |
| POST | `/equipment/:id/agreement` | Create commercial agreement |
| POST | `/equipment/:id/dispatch` | Dispatch equipment |
| POST | `/equipment/:id/inspection` | Submit inspection result |
| POST | `/tokens/transfer` | Transfer IDC tokens |
| POST | `/equipment/:id/payment` | Record procurement payment |
| POST | `/equipment/:id/transfer` | Transfer equipment ownership |

### Organisation selection

The backend uses the `x-organization` request header to select a configured Fabric identity.

Supported values:

- `org1`
- `org2`
- `org3`

Example:

```bash
curl -H "x-organization: org1" \
http://localhost:3000/equipment/EQ001
```

The header selects a configured identity. It is not, by itself, a secure authentication mechanism for production use.

## 19. API Testing Instructions

### 19.1 Check backend health

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{
  "success": true,
  "message": "Industrial Equipment Blockchain API is running"
}
```

### 19.2 Retrieve equipment information

```bash
curl http://localhost:3000/equipment/EQ001
```

### 19.3 Retrieve equipment history

```bash
curl http://localhost:3000/equipment/EQ001/history
```

### 19.4 Retrieve token balance

```bash
curl http://localhost:3000/tokens/Org1MSP/balance
```

### 19.5 Retrieve IDC transfer events

```bash
curl http://localhost:3000/tokens/events
```

For POST requests, use the endpoint's required JSON body and organisation header. Refer to the request-handling code in `api/server.js` for the exact field names and validation rules.

### Important test scenarios

| Test | Expected behaviour |
|---|---|
| Register equipment as Org1 | Allowed |
| Register equipment as Org2 | Rejected |
| Create purchase order as Org2 | Allowed |
| Dispatch equipment as Org1 | Allowed when workflow conditions are satisfied |
| Inspect dispatched equipment as Org3 | Allowed |
| Inspect equipment as Org1 | Rejected |
| Record payment before inspection approval | Rejected |
| Record payment after inspection approval | Allowed |
| Transfer ownership before payment | Rejected |
| Transfer ownership after payment | Allowed for Org1 |
| Org3 reads restricted commercial agreement | Access denied |

These are workflow validation scenarios. Record actual responses and screenshots when executing the tests.

## 20. Security and Access Control

The project uses several Hyperledger Fabric security features:

- Membership Service Providers (MSPs) identify organisations.
- Fabric CA supports identity enrollment and certificate management.
- TLS protects communication between supported network components.
- Chaincode checks MSP identities before authorised state-changing operations.
- Private Data Collections protect confidential agreement information.
- Fabric transaction validation protects ledger consistency.

The current backend organisation-selection header is intended for this demonstration environment. A production deployment would require proper user authentication, authorisation and secure identity management.

Private keys, enrollment secrets, wallet credentials and environment secrets must not be committed to GitHub.

## 21. Design Decisions and Limitations

### One shared channel

A single channel, `procurementchannel`, provides a common ledger for all three organisations.

### Private Data Collection

A private collection is used instead of creating a separate channel for every confidential agreement. This keeps common procurement records on one channel while restricting access to selected information.

### Separate chaincodes

Procurement operations and IDC token operations are maintained in separate chaincodes to keep their responsibilities organised.

### Raft ordering service

The project uses a Raft ordering service for transaction ordering.

The demonstration has one orderer, which is not a highly available production configuration.

### Organisation-level access control

The procurement chaincode uses MSP identity checks to enforce organisation-level permissions.

This does not replace individual user authentication.

### Payment and ownership transfer

The procurement payment record and token transfer are separate operations. A production implementation should consider atomic settlement or a recovery mechanism to handle partial failures.

### Production improvements

Possible future improvements include:

- Multiple orderers for high availability.
- Stronger application-level authentication.
- More comprehensive automated testing.
- Atomic or recoverable payment settlement.
- Improved monitoring and audit reporting.
- Automated deployment and backup procedures.

## 22. Troubleshooting

### Port 5173 already in use

Vite may automatically select port 5174 or another available port.

Use the address printed in the terminal.

### Backend cannot connect to Fabric

Check that the Fabric containers are running, the channel exists, the required chaincodes are committed and the backend identity configuration is correct.

### Org3 cannot access private agreement information

This is expected. `CommercialAgreementCollection` restricts private agreement access to authorised members.

### API returns an organisation permission error

Check the `x-organization` header and the MSP permissions defined in the relevant chaincode.

### API health check fails

Check whether the backend server is running on port 3000 and review its terminal output.

## 23. Repository

GitHub repository:

https://github.com/prachigupta94141637/industrial-equipment-blockchain

## 24. Conclusion

IndusChain demonstrates how Hyperledger Fabric can support a permissioned industrial procurement workflow.

The system combines organisation-based access control, private commercial agreements, inspection validation, IDC token transactions, blockchain history and a web-based dashboard.

The project provides a foundation for exploring transparent and controlled industrial equipment procurement using blockchain technology.
