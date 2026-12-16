const express = require('express');
const userRoutes = require('./user/userRoutes');
const adminRoutes = require('./admin/adminRoutes');
const projectRoutes = require('./projectRoutes');
const engineerRoutes = require('./engineerRoutes');

const router = express.Router();

router.use('/auth', userRoutes);
router.use('/admin', adminRoutes);
router.use('/projects', projectRoutes);
router.use('/engineers', engineerRoutes);

module.exports = router;
