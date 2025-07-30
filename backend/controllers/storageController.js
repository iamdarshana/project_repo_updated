const { Storage, User, Specimen } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const getStorages = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      type, 
      status,
      location,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    if (type) where.type = type;
    if (status) where.status = status;
    if (location) where.location = { [Op.like]: `%${location}%` };
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { location: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Storage.findAndCountAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
        { 
          model: Specimen, 
          as: 'specimens', 
          attributes: ['id', 'specimenId', 'type'],
          required: false
        }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      message: 'Storage units retrieved successfully',
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Get storages error:', error);
    res.status(500).json({ message: 'Server error retrieving storage units' });
  }
};

const getStorage = async (req, res) => {
  try {
    const { id } = req.params;

    const storage = await Storage.findByPk(id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
        { 
          model: Specimen, 
          as: 'specimens', 
          attributes: ['id', 'specimenId', 'type', 'quantity', 'unit', 'status']
        }
      ]
    });

    if (!storage) {
      return res.status(404).json({ message: 'Storage unit not found' });
    }

    res.json({
      message: 'Storage unit retrieved successfully',
      data: storage
    });
  } catch (error) {
    console.error('Get storage error:', error);
    res.status(500).json({ message: 'Server error retrieving storage unit' });
  }
};

const createStorage = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const storageData = {
      ...req.body,
      createdBy: req.user.id
    };

    const storage = await Storage.create(storageData);

    const createdStorage = await Storage.findByPk(storage.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.status(201).json({
      message: 'Storage unit created successfully',
      data: createdStorage
    });
  } catch (error) {
    console.error('Create storage error:', error);
    res.status(500).json({ message: 'Server error creating storage unit' });
  }
};

const updateStorage = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const storage = await Storage.findByPk(id);

    if (!storage) {
      return res.status(404).json({ message: 'Storage unit not found' });
    }

    
    if (storage.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to update this storage unit' });
    }

    await storage.update(req.body);

    const updatedStorage = await Storage.findByPk(storage.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.json({
      message: 'Storage unit updated successfully',
      data: updatedStorage
    });
  } catch (error) {
    console.error('Update storage error:', error);
    res.status(500).json({ message: 'Server error updating storage unit' });
  }
};

const deleteStorage = async (req, res) => {
  try {
    const { id } = req.params;
    const storage = await Storage.findByPk(id, {
      include: [{ model: Specimen, as: 'specimens' }]
    });

    if (!storage) {
      return res.status(404).json({ message: 'Storage unit not found' });
    }

    
    if (storage.specimens && storage.specimens.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete storage unit with specimens. Please relocate specimens first.' 
      });
    }

    
    if (storage.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to delete this storage unit' });
    }

    await storage.destroy();

    res.json({ message: 'Storage unit deleted successfully' });
  } catch (error) {
    console.error('Delete storage error:', error);
    res.status(500).json({ message: 'Server error deleting storage unit' });
  }
};

const getStorageStats = async (req, res) => {
  try {
    const stats = await Storage.findAll({
      attributes: [
        'type',
        'status',
        [Storage.sequelize.fn('COUNT', '*'), 'count'],
        [Storage.sequelize.fn('SUM', Storage.sequelize.col('capacity')), 'totalCapacity'],
        [Storage.sequelize.fn('SUM', Storage.sequelize.col('currentOccupancy')), 'totalOccupancy']
      ],
      group: ['type', 'status']
    });

    const summary = {
      total: await Storage.count(),
      byType: {},
      byStatus: {},
      capacityUtilization: {
        total: 0,
        used: 0,
        percentage: 0
      }
    };

    let totalCapacity = 0;
    let totalOccupancy = 0;

    stats.forEach(stat => {
      const { type, status, count, totalCapacity: cap, totalOccupancy: occ } = stat.dataValues;
      
      if (!summary.byType[type]) summary.byType[type] = 0;
      if (!summary.byStatus[status]) summary.byStatus[status] = 0;
      
      summary.byType[type] += parseInt(count);
      summary.byStatus[status] += parseInt(count);
      
      totalCapacity += parseInt(cap || 0);
      totalOccupancy += parseInt(occ || 0);
    });

    summary.capacityUtilization = {
      total: totalCapacity,
      used: totalOccupancy,
      percentage: totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0
    };

    res.json({
      message: 'Storage statistics retrieved successfully',
      data: summary
    });
  } catch (error) {
    console.error('Get storage stats error:', error);
    res.status(500).json({ message: 'Server error retrieving storage statistics' });
  }
};

module.exports = {
  getStorages,
  getStorage,
  createStorage,
  updateStorage,
  deleteStorage,
  getStorageStats
};
