'use strict';

const { connectToFabric } = require('./connection');

async function main() {
    let gateway;

    try {
        // Connect to Hyperledger Fabric
        const connection = connectToFabric('org3');

        gateway = connection.gateway;
        const procurement = connection.procurement;

        console.log('Connecting to Hyperledger Fabric...');

        // Read equipment details from blockchain
        const result = await procurement.evaluateTransaction(
            'readEquipment',
            'EQ001'
        );

        // Convert blockchain response into readable JSON
        const equipment = JSON.parse(
            Buffer.from(result).toString('utf8')
        );

        console.log('\nFabric connection successful!');
        console.log('\nEquipment details:');
        console.log(JSON.stringify(equipment, null, 2));

    } catch (error) {
        console.error('\nConnection test failed:');
        console.error(error.message);

    } finally {
        if (gateway) {
            gateway.close();
            console.log('\nFabric Gateway connection closed.');
        }
    }
}

main();
