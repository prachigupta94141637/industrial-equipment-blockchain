'use strict';

const { Contract } = require('fabric-contract-api');

class ProcurementContract extends Contract {

    getOrg(ctx) {
        return ctx.clientIdentity.getMSPID();
    }

    requireOrg(ctx, allowed) {
        const org = this.getOrg(ctx);
        if (!allowed.includes(org)) {
            throw new Error(`Access denied for organisation: ${org}`);
        }
    }

    async getEquipment(ctx, equipmentId) {
        const data = await ctx.stub.getState(equipmentId);
        if (!data || data.length === 0) {
            throw new Error(`Equipment ${equipmentId} does not exist`);
        }
        return JSON.parse(data.toString());
    }

    async registerEquipment(ctx, equipmentId, name, manufacturer, serialNumber, year) {
        this.requireOrg(ctx, ['Org1MSP']);

        const existing = await ctx.stub.getState(equipmentId);
        if (existing && existing.length > 0) {
            throw new Error('Equipment already exists');
        }

        const equipment = {
            equipmentId,
            name,
            manufacturer,
            serialNumber,
            year: Number(year),
            owner: 'Org1MSP',
            status: 'REGISTERED',
            purchaseOrderId: '',
            inspectionStatus: 'PENDING',
            paymentStatus: 'UNPAID'
        };

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));
        return JSON.stringify(equipment);
    }

    async createPurchaseOrder(ctx, poId, equipmentId) {
        this.requireOrg(ctx, ['Org2MSP']);

        const equipment = await this.getEquipment(ctx, equipmentId);
        const existing = await ctx.stub.getState(poId);
        if (existing && existing.length > 0) {
            throw new Error('Purchase order already exists');
        }

        const po = {
            poId,
            equipmentId,
            buyer: 'Org2MSP',
            supplier: 'Org1MSP',
            status: 'CREATED'
        };

        equipment.purchaseOrderId = poId;
        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));
        await ctx.stub.putState(poId, Buffer.from(JSON.stringify(po)));
        return JSON.stringify(po);
    }

    async createAgreement(ctx, equipmentId) {
        this.requireOrg(ctx, ['Org1MSP', 'Org2MSP']);

        const equipment = await this.getEquipment(ctx, equipmentId);
        if (!equipment.purchaseOrderId) {
            throw new Error('Create a purchase order before the agreement');
        }

        // Read confidential prices from transient data.
        const transientData = ctx.stub.getTransient();
        const agreementBytes = transientData.get('agreement');

        if (!agreementBytes) {
            throw new Error('Confidential agreement data is missing');
        }

        let privateInput;
        try {
            privateInput = JSON.parse(agreementBytes.toString());
        } catch (error) {
            throw new Error('Invalid confidential agreement data');
        }

        const original = Number(privateInput.originalPrice);
        const reduction = Number(privateInput.discount);
        const final = Number(privateInput.finalPrice);

        if (![original, reduction, final].every(Number.isFinite) ||
            original <= 0 || reduction < 0 || final <= 0 ||
            Math.abs(original - reduction - final) > 0.001) {
            throw new Error('Invalid agreement amounts');
        }

        const existing = await ctx.stub.getPrivateData(
            'CommercialAgreementCollection',
            equipmentId
        );

        if (existing && existing.length > 0) {
            throw new Error('Commercial agreement already exists');
        }

        const agreement = {
            equipmentId,
            originalPrice: original,
            discount: reduction,
            finalPrice: final,
            currency: 'INR'
        };

        await ctx.stub.putPrivateData(
            'CommercialAgreementCollection',
            equipmentId,
            Buffer.from(JSON.stringify(agreement))
        );

        return 'Confidential commercial agreement saved';
    }

    async readAgreement(ctx, equipmentId) {
        this.requireOrg(ctx, ['Org1MSP', 'Org2MSP']);

        const data = await ctx.stub.getPrivateData(
            'CommercialAgreementCollection',
            equipmentId
        );

        if (!data || data.length === 0) {
            throw new Error('Agreement not found or access denied');
        }
        return data.toString();
    }

    async dispatchEquipment(ctx, equipmentId) {
        this.requireOrg(ctx, ['Org1MSP']);

        const equipment = await this.getEquipment(ctx, equipmentId);
        if (!equipment.purchaseOrderId) {
            throw new Error('Purchase order is required before dispatch');
        }
        if (equipment.status !== 'REGISTERED') {
            throw new Error('Equipment cannot be dispatched in its current status');
        }

        equipment.status = 'DISPATCHED';
        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));
        return JSON.stringify(equipment);
    }

    async inspectEquipment(ctx, equipmentId, result, remarks) {
        this.requireOrg(ctx, ['Org3MSP']);

        const equipment = await this.getEquipment(ctx, equipmentId);
        if (equipment.status !== 'DISPATCHED') {
            throw new Error('Inspection is allowed only after dispatch');
        }

        const normalized = String(result).toUpperCase();
        if (!['APPROVED', 'REJECTED'].includes(normalized)) {
            throw new Error('Inspection result must be APPROVED or REJECTED');
        }

        equipment.inspectionStatus = normalized;
        equipment.inspectionRemarks = remarks;
        equipment.status = normalized === 'APPROVED'
            ? 'INSPECTED_APPROVED'
            : 'INSPECTED_REJECTED';

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));
        return JSON.stringify(equipment);
    }

    async recordPayment(ctx, equipmentId, paymentReference) {
        this.requireOrg(ctx, ['Org2MSP']);

        const equipment = await this.getEquipment(ctx, equipmentId);
        if (equipment.inspectionStatus !== 'APPROVED') {
            throw new Error('Payment requires an approved inspection');
        }
        if (equipment.paymentStatus === 'PAID') {
            throw new Error('Payment has already been recorded');
        }
        if (!paymentReference) {
            throw new Error('Payment reference is required');
        }

        equipment.paymentStatus = 'PAID';
        equipment.paymentReference = paymentReference;
        equipment.status = 'PAID';

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));
        return JSON.stringify(equipment);
    }

    async transferOwnership(ctx, equipmentId) {
        this.requireOrg(ctx, ['Org1MSP']);

        const equipment = await this.getEquipment(ctx, equipmentId);
        if (equipment.paymentStatus !== 'PAID') {
            throw new Error('Ownership can transfer only after payment');
        }
        if (equipment.owner !== 'Org1MSP') {
            throw new Error('Ownership has already been transferred');
        }

        equipment.owner = 'Org2MSP';
        equipment.status = 'TRANSFERRED';

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));
        return JSON.stringify(equipment);
    }

    async readEquipment(ctx, equipmentId) {
        return JSON.stringify(await this.getEquipment(ctx, equipmentId));
    }

    async readPurchaseOrder(ctx, poId) {
        const data = await ctx.stub.getState(poId);
        if (!data || data.length === 0) {
            throw new Error('Purchase order not found');
        }
        return data.toString();
    }

    async getHistory(ctx, equipmentId) {
        const iterator = await ctx.stub.getHistoryForKey(equipmentId);
        const history = [];

        while (true) {
            const result = await iterator.next();
            if (result.value) {
                history.push({
                    txId: result.value.tx_id,
                    timestamp: result.value.timestamp,
                    isDelete: result.value.is_delete,
                    value: result.value.value.toString()
                });
            }
            if (result.done) {
                await iterator.close();
                break;
            }
        }
        return JSON.stringify(history);
    }
}

module.exports = ProcurementContract;
