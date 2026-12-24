
'use strict';

const express = require('express');
const cors = require('cors');
const { connectToFabric } = require('./connection');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Connect using the selected organization's identity
function getOrganization(req) {
    const org = req.headers['x-organization'] || 'org1';

    const allowed = ['org1', 'org2', 'org3'];

    if (!allowed.includes(org)) {
        throw new Error('Invalid organization');
    }

    return org;
}

// Check whether the selected organization has permission
function requireOrg(...allowedOrgs) {
    return (req, res, next) => {
        try {
            const org = getOrganization(req);

            if (!allowedOrgs.includes(org)) {
                return res.status(403).json({
                    success: false,
                    error: 'Access denied: your organization does not have permission'
                });
            }

            req.organization = org;
            next();

        } catch (error) {
            return res.status(400).json({
                success: false,
                error: error.message
            });
        }
    };
}

// Health check
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Industrial Equipment Blockchain API is running'
    });
});

// Get equipment details
app.get('/equipment/:id', async (req, res) => {
    let gateway;

    try {
        const connection = connectToFabric(getOrganization(req));
        gateway = connection.gateway;

        const result = await connection.procurement.evaluateTransaction(
            'readEquipment',
            req.params.id
        );

        res.json({
            success: true,
            equipment: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Get equipment transaction history
app.get('/equipment/:id/history', async (req, res) => {
    let gateway;

    try {
        const connection = connectToFabric(getOrganization(req));
        gateway = connection.gateway;

        const result = await connection.procurement.evaluateTransaction(
            'getHistory',
            req.params.id
        );

        res.json({
            success: true,
            history: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Get private commercial agreement
app.get('/equipment/:id/agreement', requireOrg('org1', 'org2'), async (req, res) => {
    let gateway;

    try {
         const org = req.organization;


        const connection = connectToFabric(org);
        gateway = connection.gateway;

        const result = await connection.procurement.evaluateTransaction(
            'readAgreement',
            req.params.id
        );

        res.json({
            success: true,
            agreement: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Get IDC token balance
app.get('/tokens/:owner/balance', async (req, res) => {
    let gateway;

    try {
        const connection = connectToFabric(getOrganization(req));
        gateway = connection.gateway;

        const ownerMap = {
    org1: 'Org1MSP',
    org2: 'Org2MSP',
    org3: 'Org3MSP'
    };

        const owner = ownerMap[req.params.owner] || req.params.owner;

        const result = await connection.token.evaluateTransaction(
       'balanceOf',
        owner
     );
        res.json({
            success: true,
            owner: owner,
            balance: Buffer.from(result).toString('utf8')
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Register new equipment (Org1 Supplier only)
app.post('/equipment', requireOrg('org1'), async (req, res) => {
    let gateway;

    try {
        const { equipmentId, name, manufacturer, serialNumber, year } = req.body;

        if (!equipmentId || !name || !manufacturer || !serialNumber || !year) {
            return res.status(400).json({
                success: false,
                error: 'All equipment fields are required'
            });
        }

        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const result = await connection.procurement.submitTransaction(
            'registerEquipment',
            equipmentId,
            name,
            manufacturer,
            serialNumber,
            String(year)
        );

        res.status(201).json({
            success: true,
            message: 'Equipment registered successfully on blockchain',
            equipment: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Create Purchase Order - Org2 only
app.post('/purchase-orders', requireOrg('org2'), async (req, res) => {
    let gateway;

    try {
        const { poId, equipmentId } = req.body;

        if (!poId || !equipmentId) {
            return res.status(400).json({
                success: false,
                error: 'Purchase Order ID and Equipment ID are required'
            });
        }

        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const result = await connection.procurement.submitTransaction(
            'createPurchaseOrder',
            poId,
            equipmentId
        );

        res.status(201).json({
            success: true,
            message: 'Purchase Order created successfully on blockchain',
            purchaseOrder: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Create Private Commercial Agreement - Org1 only
app.post('/equipment/:id/agreement', requireOrg('org1'), async (req, res) => {
    let gateway;

    try {
        const { originalPrice, discount, finalPrice } = req.body;
        const equipmentId = req.params.id;

        if (
            originalPrice === undefined ||
            discount === undefined ||
            finalPrice === undefined
        ) {
            return res.status(400).json({
                success: false,
                error: 'All agreement amounts are required'
            });
        }

        if (
            Number(originalPrice) - Number(discount) !== Number(finalPrice)
        ) {
            return res.status(400).json({
                success: false,
                error: 'Original price minus discount must equal final price'
            });
        }

        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const agreement = {
            originalPrice: Number(originalPrice),
            discount: Number(discount),
            finalPrice: Number(finalPrice)
        };

const proposal = connection.procurement.newProposal(
    'createAgreement',
    {
        arguments: [equipmentId],
        transientData: {
            agreement: Buffer.from(JSON.stringify(agreement))
        },
        endorsingOrganizations: ['Org1MSP', 'Org2MSP']
    }
);

const transaction = await proposal.endorse();

const submitted = await transaction.submit();

const status = await submitted.getStatus();

if (!status.successful) {
    throw new Error(
        `Agreement transaction failed: ${status.code}`
    );
}

const result = submitted.getResult();
        res.status(201).json({
            success: true,
            message: 'Private commercial agreement saved on blockchain',
            result: Buffer.from(result).toString('utf8')
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});
// Start API server
app.listen(PORT, () => {
    console.log(`Blockchain API running at http://localhost:${PORT}`);
});

// Transfer IDC tokens between organizations
app.post('/tokens/transfer', async (req, res) => {
    let gateway;

    try {
        const { recipient, amount } = req.body;
        const organization = getOrganization(req);

        const sender = organization === 'org1'
            ? 'Org1MSP'
            : organization === 'org2'
            ? 'Org2MSP'
            : null;

        if (!sender) {
            return res.status(403).json({
                success: false,
                error: 'Only Org1 and Org2 can transfer IDC'
            });
        }

        const value = Number(amount);

        if (
            !['Org1MSP', 'Org2MSP'].includes(recipient) ||
            recipient === sender ||
            !Number.isSafeInteger(value) ||
            value <= 0
        ) {
            return res.status(400).json({
                success: false,
                error: 'Invalid recipient or transfer amount'
            });
        }

        const connection = connectToFabric(organization);
        gateway = connection.gateway;

        const result = await connection.token.submitTransaction(
            'transfer',
            recipient,
            String(value)
        );

        res.json({
            success: true,
            message: 'IDC transfer completed successfully',
            sender,
            recipient,
            amount: value,
            result: Buffer.from(result).toString('utf8')
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });

    } finally {
        if (gateway) gateway.close();
    }
});

// Store recent IDC transfer events received from Hyperledger Fabric
const tokenEvents = [];

async function listenForTokenEvents() {
    let connection;
    let events;

    try {
        connection = connectToFabric('org1');

        const network = connection.gateway.getNetwork('procurementchannel');

        events = await network.getChaincodeEvents('idcToken', {
            startBlock: BigInt(0)
        });

        console.log('Listening for IDCTransfer events...');

        for await (const event of events) {
            if (event.eventName !== 'IDCTransfer') {
                continue;
            }

            const details = JSON.parse(
                Buffer.from(event.payload).toString('utf8')
            );

            const record = {
                transactionId: event.transactionId,
                blockNumber: event.blockNumber.toString(),
                eventName: event.eventName,
                ...details
            };

            if (!tokenEvents.some(item =>
                item.transactionId === record.transactionId
            )) {
                tokenEvents.unshift(record);

                if (tokenEvents.length > 100) {
                    tokenEvents.pop();
                }

                console.log('IDC transfer event received:', record);
            }
        }
    } catch (error) {
        console.error('IDC event listener error:', error);
    } finally {
        if (events) events.close();
        if (connection) connection.gateway.close();
    }
}

// API endpoint for the Blockchain Explorer
app.get('/tokens/events', (req, res) => {
    res.json({
        success: true,
        events: tokenEvents
    });
});

// Start listening for blockchain events
listenForTokenEvents();

// Record equipment payment - Org2 (Manufacturer) only
app.post('/equipment/:id/payment', requireOrg('org2'), async (req, res) => {
    let gateway;

    try {
        const { paymentReference } = req.body;
        const equipmentId = req.params.id;

        if (!paymentReference) {
            return res.status(400).json({
                success: false,
                error: 'Payment reference is required'
            });
        }

        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const result = await connection.procurement.submitTransaction(
            'recordPayment',
            equipmentId,
            paymentReference
        );

        res.json({
            success: true,
            message: 'Payment recorded successfully',
            equipment: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        const details = error.details || [];
        const detailMessage = details
            .map(item => item.message || '')
            .find(message =>
                message.includes('Payment requires') ||
                message.includes('Payment has already been recorded')
            );

        const rawMessage = detailMessage || error.message || 'Payment transaction failed';
        const message = rawMessage.replace(/^chaincode response 500,\s*/i, '');

        res.status(400).json({
            success: false,
            error: message
        });
    } finally {
        if (gateway) gateway.close();
    }
});


// Transfer equipment ownership from Supplier (Org1) to Manufacturer (Org2)
app.post('/equipment/:id/transfer', requireOrg('org1'), async (req, res) => {
    let gateway;

    try {
        const equipmentId = req.params.id;

        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const result = await connection.procurement.submitTransaction(
            'transferOwnership',
            equipmentId
        );

        res.json({
            success: true,
            message: 'Equipment ownership transferred successfully',
            equipment: JSON.parse(Buffer.from(result).toString('utf8'))
        });

    } catch (error) {
        const details = error.details || [];
        const detailMessage = details
            .map(item => item.message || '')
            .find(message =>
                message.includes('Ownership can transfer only after payment') ||
                message.includes('Ownership has already been transferred')
            );

        const rawMessage = detailMessage || error.message || 'Ownership transfer failed';
        const message = rawMessage.replace(/^chaincode response 500,\s*/i, '');

        res.status(400).json({
            success: false,
            error: message
        });
    } finally {
        if (gateway) gateway.close();
    }
});


// Dispatch equipment - Supplier (Org1) only
app.post('/equipment/:id/dispatch', requireOrg('org1'), async (req, res) => {
    let gateway;

    try {
        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const result = await connection.procurement.submitTransaction(
            'dispatchEquipment',
            req.params.id
        );

        res.json({
            success: true,
            message: 'Equipment dispatched successfully',
            equipment: JSON.parse(Buffer.from(result).toString('utf8'))
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message || 'Equipment dispatch failed'
        });
    } finally {
        if (gateway) gateway.close();
    }
});

// Inspect equipment - Inspection Agency (Org3) only
app.post('/equipment/:id/inspection', requireOrg('org3'), async (req, res) => {
    let gateway;

    try {
        const { result: inspectionResult, remarks } = req.body;

        if (!['APPROVED', 'REJECTED'].includes(String(inspectionResult).toUpperCase())) {
            return res.status(400).json({
                success: false,
                error: 'Inspection result must be APPROVED or REJECTED'
            });
        }

        if (!remarks) {
            return res.status(400).json({
                success: false,
                error: 'Inspection remarks are required'
            });
        }

        const connection = connectToFabric(req.organization);
        gateway = connection.gateway;

        const result = await connection.procurement.submitTransaction(
            'inspectEquipment',
            req.params.id,
            String(inspectionResult).toUpperCase(),
            remarks
        );

        res.json({
            success: true,
            message: 'Equipment inspection recorded successfully',
            equipment: JSON.parse(Buffer.from(result).toString('utf8'))
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message || 'Equipment inspection failed'
        });
    } finally {
        if (gateway) gateway.close();
    }
});
