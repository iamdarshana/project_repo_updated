const express = require('express');
const { body } = require('express-validator');
const {
  getInventoryItems,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  updateStock,
  getLowStockItems,
  getInventoryStats
} = require('../controllers/inventoryController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();


const inventoryValidation = [
  body('itemName')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Item name must be between 2 and 200 characters'),
  body('category')
    .isIn(['equipment', 'reagent', 'chemical', 'consumable', 'instrument', 'software'])
    .withMessage('Invalid category'),
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('Quantity must be a non-negative integer'),
  body('minThreshold')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Minimum threshold must be a non-negative integer'),
  body('unit')
    .trim()
    .notEmpty()
    .withMessage('Unit is required'),
  body('purchaseDate')
    .optional()
    .isISO8601()
    .withMessage('Purchase date must be a valid date'),
  body('expiryDate')
    .optional()
    .isISO8601()
    .withMessage('Expiry date must be a valid date'),
  body('cost')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Cost must be a positive number'),
  body('condition')
    .optional()
    .isIn(['new', 'good', 'fair', 'poor', 'damaged'])
    .withMessage('Invalid condition value'),
  body('status')
    .optional()
    .isIn(['available', 'in_use', 'maintenance', 'retired'])
    .withMessage('Invalid status value')
];


const stockUpdateValidation = [
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('Quantity must be a non-negative integer'),
  body('operation')
    .optional()
    .isIn(['set', 'add', 'subtract'])
    .withMessage('Invalid operation. Must be set, add, or subtract')
];


router.use(authenticateToken);


router.get('/stats', getInventoryStats);


router.get('/low-stock', getLowStockItems);


router.get('/', getInventoryItems);


router.get('/:id', getInventoryItem);


router.post('/', requireRole(['admin', 'labworker']), inventoryValidation, createInventoryItem);


router.put('/:id', requireRole(['admin', 'labworker']), inventoryValidation, updateInventoryItem);


router.patch('/:id/stock', requireRole(['admin', 'labworker']), stockUpdateValidation, updateStock);


router.delete('/:id', requireRole(['admin', 'labworker']), deleteInventoryItem);

module.exports = router;
