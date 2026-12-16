require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { connectToDatabase } = require('../src/config/database');
const ProjectFaq = require('../src/models/admin/projectFaqModel');
const { seedDefaults } = require('../src/services/admin/projectFaqService');

async function main() {
    try {
        await connectToDatabase();
        await ProjectFaq.createIndexes();
        await seedDefaults();
        console.log('Default project FAQs are available.');
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error(`Project FAQ seed failed: ${error.message}`);
    process.exitCode = 1;
});
