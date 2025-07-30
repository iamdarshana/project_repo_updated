const express = require('express');
const { getDashboardStats, getQuickStats } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();


router.use(authenticateToken);


router.get('/stats', getDashboardStats);


router.get('/quick', getQuickStats);

module.exports = router;
