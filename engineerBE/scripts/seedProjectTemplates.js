require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { connectToDatabase } = require('../src/config/database');
const ProjectTemplate = require('../src/models/admin/projectTemplateModel');
const { seedDefaults } = require('../src/services/admin/projectTemplateService');

async function main() {
    try {
        await connectToDatabase();
        await ProjectTemplate.createIndexes();
        await seedDefaults();
        console.log('Default project templates are available.');
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error(`Project template seed failed: ${error.message}`);
    process.exitCode = 1;
});
