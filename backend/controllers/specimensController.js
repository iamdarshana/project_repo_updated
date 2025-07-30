const { Specimen, User, Storage } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const getSpecimens = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      type, 
      status, 
      quality,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    if (type) where.type = type;
    if (status) where.status = status;
    if (quality) where.quality = quality;
    if (search) {
      where[Op.or] = [
        { specimenId: { [Op.like]: `%${search}%` } },
        { donorId: { [Op.like]: `%${search}%` } },
        { notes: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Specimen.findAndCountAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
        { model: Storage, as: 'storage', attributes: ['id', 'name', 'location'] }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      message: 'Specimens retrieved successfully',
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Get specimens error:', error);
    res.status(500).json({ message: 'Server error retrieving specimens' });
  }
};

const getSpecimen = async (req, res) => {
  try {
    const { id } = req.params;

    const specimen = await Specimen.findByPk(id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
        { model: Storage, as: 'storage', attributes: ['id', 'name', 'location', 'type'] }
      ]
    });

    if (!specimen) {
      return res.status(404).json({ message: 'Specimen not found' });
    }

    res.json({
      message: 'Specimen retrieved successfully',
      data: specimen
    });
  } catch (error) {
    console.error('Get specimen error:', error);
    res.status(500).json({ message: 'Server error retrieving specimen' });
  }
};

const createSpecimen = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const specimenData = {
      ...req.body,
      createdBy: req.user.id
    };

    
    const transaction = await Specimen.sequelize.transaction();

    try {
      const specimen = await Specimen.create(specimenData, { transaction });

      
      if (specimen.storageId) {
        const storage = await Storage.findByPk(specimen.storageId, { transaction });
        if (storage) {
          const newOccupancy = storage.currentOccupancy + 1;
          if (newOccupancy > storage.capacity) {
            await transaction.rollback();
            return res.status(400).json({
              message: 'Storage unit is at full capacity'
            });
          }
          await storage.update({ currentOccupancy: newOccupancy }, { transaction });
        }
      }

      await transaction.commit();

      const createdSpecimen = await Specimen.findByPk(specimen.id, {
        include: [
          { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
          { model: Storage, as: 'storage', attributes: ['id', 'name', 'location'] }
        ]
      });

      res.status(201).json({
        message: 'Specimen created successfully',
        data: createdSpecimen
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Create specimen error:', error);
    res.status(500).json({ message: 'Server error creating specimen' });
  }
};

const updateSpecimen = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const specimen = await Specimen.findByPk(id);

    if (!specimen) {
      return res.status(404).json({ message: 'Specimen not found' });
    }

    
    if (specimen.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to update this specimen' });
    }

    const transaction = await Specimen.sequelize.transaction();

    try {
      const oldStorageId = specimen.storageId;
      const newStorageId = req.body.storageId;

     
      if (oldStorageId !== newStorageId) {
        
        if (oldStorageId) {
          const oldStorage = await Storage.findByPk(oldStorageId, { transaction });
          if (oldStorage) {
            await oldStorage.update({
              currentOccupancy: Math.max(0, oldStorage.currentOccupancy - 1)
            }, { transaction });
          }
        }

       
        if (newStorageId) {
          const newStorage = await Storage.findByPk(newStorageId, { transaction });
          if (newStorage) {
            const newOccupancy = newStorage.currentOccupancy + 1;
            if (newOccupancy > newStorage.capacity) {
              await transaction.rollback();
              return res.status(400).json({
                message: 'Target storage unit is at full capacity'
              });
            }
            await newStorage.update({ currentOccupancy: newOccupancy }, { transaction });
          }
        }
      }

      await specimen.update(req.body, { transaction });
      await transaction.commit();

      const updatedSpecimen = await Specimen.findByPk(specimen.id, {
        include: [
          { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] },
          { model: Storage, as: 'storage', attributes: ['id', 'name', 'location'] }
        ]
      });

      res.json({
        message: 'Specimen updated successfully',
        data: updatedSpecimen
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Update specimen error:', error);
    res.status(500).json({ message: 'Server error updating specimen' });
  }
};

const deleteSpecimen = async (req, res) => {
  try {
    const { id } = req.params;
    const specimen = await Specimen.findByPk(id);

    if (!specimen) {
      return res.status(404).json({ message: 'Specimen not found' });
    }

    
    if (specimen.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to delete this specimen' });
    }

    const transaction = await Specimen.sequelize.transaction();

    try {
      
      if (specimen.storageId) {
        const storage = await Storage.findByPk(specimen.storageId, { transaction });
        if (storage) {
          await storage.update({
            currentOccupancy: Math.max(0, storage.currentOccupancy - 1)
          }, { transaction });
        }
      }

      await specimen.destroy({ transaction });
      await transaction.commit();

      res.json({ message: 'Specimen deleted successfully' });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Delete specimen error:', error);
    res.status(500).json({ message: 'Server error deleting specimen' });
  }
};

const getSpecimenStats = async (req, res) => {
  try {
    const stats = await Specimen.findAll({
      attributes: [
        'type',
        'status',
        'quality',
        [Specimen.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['type', 'status', 'quality']
    });

    const summary = {
      total: await Specimen.count(),
      byType: {},
      byStatus: {},
      byQuality: {}
    };

    stats.forEach(stat => {
      const { type, status, quality, count } = stat.dataValues;
      
      if (!summary.byType[type]) summary.byType[type] = 0;
      if (!summary.byStatus[status]) summary.byStatus[status] = 0;
      if (!summary.byQuality[quality]) summary.byQuality[quality] = 0;
      
      summary.byType[type] += parseInt(count);
      summary.byStatus[status] += parseInt(count);
      summary.byQuality[quality] += parseInt(count);
    });

    res.json({
      message: 'Specimen statistics retrieved successfully',
      data: summary
    });
  } catch (error) {
    console.error('Get specimen stats error:', error);
    res.status(500).json({ message: 'Server error retrieving specimen statistics' });
  }
};

module.exports = {
  getSpecimens,
  getSpecimen,
  createSpecimen,
  updateSpecimen,
  deleteSpecimen,
  getSpecimenStats
};
