require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });

const { randomBytes, randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/user/userModel');
const userService = require('../src/services/user/userService');
const { connectToDatabase } = require('../src/config/database');

async function seedAdmin() {
    const email = (process.env.ADMIN_EMAIL || 'admin@engineersmp.com').trim().toLowerCase();
    const fullName = process.env.ADMIN_NAME || 'Marketplace Administrator';
    const resetExistingPassword = process.argv.includes('--reset-password');
    const password = process.env.ADMIN_INITIAL_PASSWORD || `Aa!${randomBytes(24).toString('hex')}`;
    const passwordHash = await bcrypt.hash(userService.hashPasswordInput(password), 12);
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        if (!resetExistingPassword) {
            throw new Error(`An account already exists for ${email}; use --reset-password to reset its password.`);
        }
        if (existingUser.role !== 'admin') {
            throw new Error(`The existing account for ${email} is not an admin; its password was not changed.`);
        }

        existingUser.passwordHash = passwordHash;
        await existingUser.save();
        console.log('Admin account password reset. Save this password securely:');
        console.log(`Email: ${email}`);
        console.log(`Password: ${password}`);
        return;
    }

    await User.create({
        uid: randomUUID(),
        email,
        passwordHash,
        authProvider: 'local',
        fullName,
        role: 'admin',
        status: 'active',
        emailVerified: true,
    });

    console.log('Admin account created. Save this generated password securely:');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
}

async function main() {
    try {
        await connectToDatabase();
        await seedAdmin();
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
});
