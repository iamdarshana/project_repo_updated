const express = require('express');
const { body } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  assignSpecimen,
  removeSpecimen,
  getProjectStats
} = require('../controllers/projectsController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();


const uploadsDir = 'uploads/projects';
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}


const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, Word, and CSV files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB default
  }
});


const projectValidation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Project title must be between 3 and 200 characters'),
  body('projectCode')
    .trim()
    .notEmpty()
    .withMessage('Project code is required'),
  body('principalInvestigator')
    .trim()
    .notEmpty()
    .withMessage('Principal investigator is required'),
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),
  body('status')
    .optional()
    .isIn(['planning', 'active', 'completed', 'suspended', 'cancelled'])
    .withMessage('Invalid status value'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority value'),
  body('budget')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Budget must be a positive number')
];


router.use(authenticateToken);


router.get('/stats', getProjectStats);


router.get('/', getProjects);


router.get('/:id', getProject);


router.post('/', requireRole(['admin', 'labworker', 'researcher']), projectValidation, createProject);


router.post('/:id/upload', requireRole(['admin', 'labworker', 'researcher']), upload.array('documents', 10), async (req, res) => {
  try {
    const { id } = req.params;
    const project = await require('../models').Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    
    if (project.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to upload to this project' });
    }

    const documents = project.documents || [];
    const newDocuments = req.files.map(file => ({
      originalName: file.originalname,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
      uploadedAt: new Date(),
      uploadedBy: req.user.id
    }));

    documents.push(...newDocuments);
    await project.update({ documents });

    res.json({
      message: 'Documents uploaded successfully',
      documents: newDocuments
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Server error uploading documents' });
  }
});


router.put('/:id', requireRole(['admin', 'labworker', 'researcher']), projectValidation, updateProject);


router.delete('/:id', requireRole(['admin', 'labworker']), deleteProject);


router.post('/:projectId/specimens/:specimenId', requireRole(['admin', 'labworker', 'researcher']), assignSpecimen);


router.delete('/:projectId/specimens/:specimenId', requireRole(['admin', 'labworker']), removeSpecimen);


router.get('/:id/documents/:filename', async (req, res) => {
  try {
    const { id, filename } = req.params;
    const project = await require('../models').Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    
    if (project.createdBy !== req.user.id && !['admin', 'labworker', 'researcher'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to access this project' });
    }

    
    const document = project.documents?.find(doc => doc.filename === filename);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const filePath = path.join(uploadsDir, filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);
    res.setHeader('Content-Type', document.mimetype);
    res.sendFile(path.resolve(filePath));
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ message: 'Server error downloading document' });
  }
});


router.delete('/:id/documents/:filename', requireRole(['admin', 'labworker', 'researcher']), async (req, res) => {
  try {
    const { id, filename } = req.params;
    const project = await require('../models').Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

   
    if (project.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to delete documents from this project' });
    }

    
    const documents = project.documents || [];
    const documentIndex = documents.findIndex(doc => doc.filename === filename);

    if (documentIndex === -1) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const document = documents[documentIndex];
    documents.splice(documentIndex, 1);

    await project.update({ documents });

    
    const filePath = path.join(uploadsDir, filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ message: 'Server error deleting document' });
  }
});

module.exports = router;
