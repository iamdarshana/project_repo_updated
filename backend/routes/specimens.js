const express = require('express');
const { body } = require('express-validator');
const {
  getSpecimens,
  getSpecimen,
  createSpecimen,
  updateSpecimen,
  deleteSpecimen,
  getSpecimenStats
} = require('../controllers/specimensController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();


const specimenValidation = [
  body('specimenId')
    .trim()
    .notEmpty()
    .withMessage('Specimen ID is required'),
  body('type')
    .isIn(['blood', 'tissue', 'urine', 'saliva', 'dna', 'rna', 'serum', 'plasma', 'other'])
    .withMessage('Invalid specimen type'),
  body('quantity')
    .isFloat({ min: 0 })
    .withMessage('Quantity must be a positive number'),
  body('unit')
    .isIn(['ml', 'ul', 'mg', 'ug', 'g', 'vials', 'tubes'])
    .withMessage('Invalid unit'),
  body('collectionDate')
    .isISO8601()
    .withMessage('Collection date must be a valid date'),
  body('quality')
    .optional()
    .isIn(['excellent', 'good', 'fair', 'poor'])
    .withMessage('Invalid quality value'),
  body('status')
    .optional()
    .isIn(['available', 'in_use', 'depleted', 'contaminated'])
    .withMessage('Invalid status value')
];


router.use(authenticateToken);


router.get('/stats', getSpecimenStats);


router.get('/', getSpecimens);


router.get('/:id', getSpecimen);


router.post('/', requireRole(['admin', 'labworker', 'researcher']), specimenValidation, createSpecimen);


router.put('/:id', requireRole(['admin', 'labworker', 'researcher']), specimenValidation, updateSpecimen);


router.delete('/:id', requireRole(['admin', 'labworker']), deleteSpecimen);

module.exports = router;
