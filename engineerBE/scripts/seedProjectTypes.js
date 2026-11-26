require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { connectToDatabase } = require('../src/config/database');
const ProjectType = require('../src/models/admin/projectTypeModel');
const { seedDefaults } = require('../src/services/admin/projectTypeService');

async function main() {
    try {
        await connectToDatabase();
        await ProjectType.createIndexes();
        await seedDefaults();
        console.log('Default project types are available.');
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error(`Project type seed failed: ${error.message}`);
    process.exitCode = 1;
});
