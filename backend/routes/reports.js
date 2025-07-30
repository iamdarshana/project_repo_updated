const express = require('express');
const {
  generateSpecimensReport,
  generateStorageReport,
  generateProjectsReport,
  generateInventoryReport
} = require('../controllers/reportsController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();


router.use(authenticateToken);



router.get('/specimens', requireRole(['admin', 'labworker', 'researcher']), generateSpecimensReport);


router.get('/storage', requireRole(['admin', 'labworker', 'researcher']), generateStorageReport);


router.get('/projects', requireRole(['admin', 'labworker', 'researcher']), generateProjectsReport);


router.get('/inventory', requireRole(['admin', 'labworker', 'researcher']), generateInventoryReport);

module.exports = router;
