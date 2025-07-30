const express = require('express');
const { body } = require('express-validator');
const {
  getStorages,
  getStorage,
  createStorage,
  updateStorage,
  deleteStorage,
  getStorageStats
} = require('../controllers/storageController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();


const storageValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Storage name must be between 2 and 100 characters'),
  body('type')
    .isIn(['freezer', 'refrigerator', 'room_temperature', 'incubator', 'liquid_nitrogen'])
    .withMessage('Invalid storage type'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required'),
  body('capacity')
    .isInt({ min: 1 })
    .withMessage('Capacity must be a positive integer'),
  body('temperature')
    .optional()
    .isFloat()
    .withMessage('Temperature must be a number'),
  body('compartments')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Compartments must be a positive integer'),
  body('status')
    .optional()
    .isIn(['active', 'maintenance', 'inactive'])
    .withMessage('Invalid status value')
];


router.use(authenticateToken);


router.get('/stats', getStorageStats);


router.get('/', getStorages);


router.get('/:id', getStorage);


router.post('/', requireRole(['admin', 'labworker']), storageValidation, createStorage);


router.put('/:id', requireRole(['admin', 'labworker']), storageValidation, updateStorage);


router.delete('/:id', requireRole(['admin', 'labworker']), deleteStorage);

module.exports = router;
