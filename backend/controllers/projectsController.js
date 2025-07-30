const { Project, User, Specimen, ProjectSpecimen } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const getProjects = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      priority,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { projectCode: { [Op.like]: `%${search}%` } },
        { principalInvestigator: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Project.findAndCountAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
        { 
          model: Specimen, 
          as: 'specimens', 
          attributes: ['id', 'specimenId', 'type'],
          required: false,
          through: { attributes: ['usageType', 'quantityUsed'] }
        }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      message: 'Projects retrieved successfully',
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Server error retrieving projects' });
  }
};

const getProject = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findByPk(id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
        { 
          model: Specimen, 
          as: 'specimens', 
          attributes: ['id', 'specimenId', 'type', 'quantity', 'unit'],
          through: { 
            attributes: ['usageType', 'quantityUsed', 'dateAssigned', 'notes']
          }
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({
      message: 'Project retrieved successfully',
      data: project
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ message: 'Server error retrieving project' });
  }
};

const createProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const projectData = {
      ...req.body,
      createdBy: req.user.id
    };

    const project = await Project.create(projectData);

    const createdProject = await Project.findByPk(project.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.status(201).json({
      message: 'Project created successfully',
      data: createdProject
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: 'Server error creating project' });
  }
};

const updateProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    
    if (project.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to update this project' });
    }

    await project.update(req.body);

    const updatedProject = await Project.findByPk(project.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.json({
      message: 'Project updated successfully',
      data: updatedProject
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ message: 'Server error updating project' });
  }
};

const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await Project.findByPk(id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    
    if (project.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to delete this project' });
    }

    await project.destroy();

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ message: 'Server error deleting project' });
  }
};

const assignSpecimen = async (req, res) => {
  try {
    const { projectId, specimenId } = req.params;
    const { usageType = 'primary', quantityUsed, notes } = req.body;

    const project = await Project.findByPk(projectId);
    const specimen = await Specimen.findByPk(specimenId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    if (!specimen) {
      return res.status(404).json({ message: 'Specimen not found' });
    }

    
    if (!['admin', 'labworker', 'researcher'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to assign specimens' });
    }

    const existingAssignment = await ProjectSpecimen.findOne({
      where: { projectId, specimenId }
    });

    if (existingAssignment) {
      return res.status(400).json({ message: 'Specimen already assigned to this project' });
    }

    const assignment = await ProjectSpecimen.create({
      projectId,
      specimenId,
      usageType,
      quantityUsed,
      notes,
      assignedBy: req.user.id
    });

    res.status(201).json({
      message: 'Specimen assigned to project successfully',
      data: assignment
    });
  } catch (error) {
    console.error('Assign specimen error:', error);
    res.status(500).json({ message: 'Server error assigning specimen' });
  }
};

const removeSpecimen = async (req, res) => {
  try {
    const { projectId, specimenId } = req.params;

    const assignment = await ProjectSpecimen.findOne({
      where: { projectId, specimenId }
    });

    if (!assignment) {
      return res.status(404).json({ message: 'Specimen assignment not found' });
    }

    
    if (!['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to remove specimen assignments' });
    }

    await assignment.destroy();

    res.json({ message: 'Specimen removed from project successfully' });
  } catch (error) {
    console.error('Remove specimen error:', error);
    res.status(500).json({ message: 'Server error removing specimen from project' });
  }
};

const getProjectStats = async (req, res) => {
  try {
    const stats = await Project.findAll({
      attributes: [
        'status',
        'priority',
        [Project.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['status', 'priority']
    });

    const summary = {
      total: await Project.count(),
      byStatus: {},
      byPriority: {}
    };

    stats.forEach(stat => {
      const { status, priority, count } = stat.dataValues;
      
      if (!summary.byStatus[status]) summary.byStatus[status] = 0;
      if (!summary.byPriority[priority]) summary.byPriority[priority] = 0;
      
      summary.byStatus[status] += parseInt(count);
      summary.byPriority[priority] += parseInt(count);
    });

    res.json({
      message: 'Project statistics retrieved successfully',
      data: summary
    });
  } catch (error) {
    console.error('Get project stats error:', error);
    res.status(500).json({ message: 'Server error retrieving project statistics' });
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  assignSpecimen,
  removeSpecimen,
  getProjectStats
};
