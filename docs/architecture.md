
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

    CC --> EQ["Equipment Registration<br/>Purchase Orders<br/>Dispatch & Inspection<br/>Payment & Ownership"]
    TC --> TOK["Mint<br/>Transfer<br/>Balance<br/>Allowance & Burn"]

    style CH fill:#dbeafe,stroke:#2563eb,color:#111827
    style PDC fill:#fef3c7,stroke:#d97706,color:#111827
