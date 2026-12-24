
'use strict';

const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const grpc = require('@grpc/grpc-js');

const { connect, signers } = require('@hyperledger/fabric-gateway');

const projectRoot = path.resolve(__dirname, '..');

const testNetwork = path.join(
    projectRoot,
    'fabric-samples',
    'test-network'
);

// Configuration for all three organizations
const organizations = {
    org1: {
        mspId: 'Org1MSP',
        domain: 'org1.example.com',
        peerAddress: 'localhost:7051',
        peerName: 'peer0.org1.example.com'
    },

    org2: {
        mspId: 'Org2MSP',
        domain: 'org2.example.com',
        peerAddress: 'localhost:9051',
        peerName: 'peer0.org2.example.com'
    },

    org3: {
        mspId: 'Org3MSP',
        domain: 'org3.example.com',
        peerAddress: 'localhost:11051',
        peerName: 'peer0.org3.example.com'
    }
};

function connectToFabric(orgName = 'org1') {

    const org = organizations[orgName];

    if (!org) {
        throw new Error('Invalid organization selected');
    }

    const orgPath = path.join(
        testNetwork,
        'organizations',
        'peerOrganizations',
        org.domain
    );

    const userPath = path.join(
        orgPath,
        'users',
        `Admin@${org.domain}`,
        'msp'
    );

    const certDirectory = path.join(userPath, 'signcerts');

    const certificateFile = fs.readdirSync(certDirectory)[0];

    const certificate = fs.readFileSync(
    path.join(certDirectory, certificateFile)
    );

    const keyDirectory = path.join(userPath, 'keystore');

    const privateKeyFile = fs.readdirSync(keyDirectory)[0];

    const privateKey = fs.readFileSync(
        path.join(keyDirectory, privateKeyFile)
    );

    const tlsCertificate = fs.readFileSync(
        path.join(
            orgPath,
            'peers',
            org.peerName,
            'tls',
            'ca.crt'
        )
    );

    const client = new grpc.Client(
        org.peerAddress,
        grpc.credentials.createSsl(tlsCertificate),
        {
            'grpc.ssl_target_name_override': org.peerName,
            'grpc.default_authority': org.peerName
        }
    );

    const gateway = connect({
        client,

        identity: {
            mspId: org.mspId,
            credentials: certificate
        },

        signer: signers.newPrivateKeySigner(
            crypto.createPrivateKey(privateKey)
        )
    });

    const network = gateway.getNetwork('procurementchannel');

    return {
        gateway,
        procurement: network.getContract('procurement'),
        token: network.getContract('idcToken')
    };
}

module.exports = { connectToFabric };
