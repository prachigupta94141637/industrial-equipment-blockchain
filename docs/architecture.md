```mermaid
flowchart TB
    U["Users"]
    U --> FE["React Frontend<br/>Blockchain Explorer"]
    FE --> API["Node.js / Express REST API"]
    API --> GW["Hyperledger Fabric Gateway"]
    GW --> CH["Procurement Channel"]
    CH --> O["Raft Ordering Service"]
    CH --> P1["Org1 Peer<br/>Supplier"]
    CH --> P2["Org2 Peer<br/>Manufacturer"]
    CH --> P3["Org3 Peer<br/>Inspection Agency"]

    P1 --> CC["Procurement Chaincode"]
    P2 --> CC
    P3 --> CC

    P1 --> TC["IDC Token Chaincode"]
    P2 --> TC

    P1 <-->|"Private Agreement Data"| PDC["CommercialAgreementCollection"]
    P2 <-->|"Private Agreement Data"| PDC
```