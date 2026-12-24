'use strict';

const { Contract } = require('fabric-contract-api');

class IDCToken extends Contract {

    async InitLedger(ctx) {
        const admin = ctx.clientIdentity.getMSPID();

        if (admin !== 'Org2MSP') {
            throw new Error('Only Org2 can initialize IDC tokens');
        }

        const existing = await ctx.stub.getState('TOTAL_SUPPLY');

        if (existing && existing.length > 0) {
            throw new Error('Token ledger already initialized');
        }

        await ctx.stub.putState('TOTAL_SUPPLY', Buffer.from('3000000'));

        await ctx.stub.putState(
            'BALANCE_Org2MSP',
            Buffer.from('3000000')
        );

        await ctx.stub.putState(
            'BALANCE_Org1MSP',
            Buffer.from('0')
        );

        return 'IDC token initialized successfully';
    }

    async balanceOf(ctx, owner) {
        const balance = await ctx.stub.getState(`BALANCE_${owner}`);
        return balance.length ? balance.toString() : '0';
    }

    async totalSupply(ctx) {
        const supply = await ctx.stub.getState('TOTAL_SUPPLY');
        return supply.toString();
    }

    async mint(ctx, amount) {
        if (ctx.clientIdentity.getMSPID() !== 'Org2MSP') {
            throw new Error('Only Org2 can mint IDC tokens');
        }

        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid mint amount');
        }

        const supply = Number(await this.totalSupply(ctx));
        const balance = Number(await this.balanceOf(ctx, 'Org2MSP'));

        await ctx.stub.putState(
            'TOTAL_SUPPLY',
            Buffer.from(String(supply + value))
        );

        await ctx.stub.putState(
            'BALANCE_Org2MSP',
            Buffer.from(String(balance + value))
        );

        return 'IDC minted successfully';
    }

    async transfer(ctx, recipient, amount) {
        const sender = ctx.clientIdentity.getMSPID();
        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid transfer amount');
        }

        const senderBalance = Number(await this.balanceOf(ctx, sender));
        const receiverBalance = Number(await this.balanceOf(ctx, recipient));

        if (senderBalance < value) {
            throw new Error('Insufficient IDC balance');
        }

        await ctx.stub.putState(
            `BALANCE_${sender}`,
            Buffer.from(String(senderBalance - value))
        );

        await ctx.stub.putState(
            `BALANCE_${recipient}`,
            Buffer.from(String(receiverBalance + value))
        );
               const transferEvent = {
            sender,
            recipient,
            amount: value,
            transactionType: 'IDC_TRANSFER'
        };

        ctx.stub.setEvent(
            'IDCTransfer',
            Buffer.from(JSON.stringify(transferEvent))
        );

        return 'IDC transfer successful';

    }

    async approve(ctx, spender, amount) {
        const owner = ctx.clientIdentity.getMSPID();
        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value < 0) {
            throw new Error('Invalid allowance amount');
        }

        await ctx.stub.putState(
            `ALLOWANCE_${owner}_${spender}`,
            Buffer.from(String(value))
        );

        return 'Allowance approved';
    }

    async allowance(ctx, owner, spender) {
        const value = await ctx.stub.getState(
            `ALLOWANCE_${owner}_${spender}`
        );

        return value.length ? value.toString() : '0';
    }

    async transferFrom(ctx, owner, recipient, amount) {
        const spender = ctx.clientIdentity.getMSPID();
        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid transfer amount');
        }

        const allowed = Number(
            await this.allowance(ctx, owner, spender)
        );

        const balance = Number(await this.balanceOf(ctx, owner));

        if (allowed < value || balance < value) {
            throw new Error('Insufficient allowance or balance');
        }

        const recipientBalance = Number(
            await this.balanceOf(ctx, recipient)
        );

        await ctx.stub.putState(
            `BALANCE_${owner}`,
            Buffer.from(String(balance - value))
        );

        await ctx.stub.putState(
            `BALANCE_${recipient}`,
            Buffer.from(String(recipientBalance + value))
        );

        await ctx.stub.putState(
            `ALLOWANCE_${owner}_${spender}`,
            Buffer.from(String(allowed - value))
        );

        return 'Delegated transfer successful';
    }

    async burn(ctx, amount) {
        const owner = ctx.clientIdentity.getMSPID();
        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid burn amount');
        }

        const balance = Number(await this.balanceOf(ctx, owner));
        const supply = Number(await this.totalSupply(ctx));

        if (balance < value) {
            throw new Error('Insufficient balance to burn');
        }

        await ctx.stub.putState(
            `BALANCE_${owner}`,
            Buffer.from(String(balance - value))
        );

        await ctx.stub.putState(
            'TOTAL_SUPPLY',
            Buffer.from(String(supply - value))
        );

        return 'IDC burned successfully';
    }
}

module.exports = IDCToken;
