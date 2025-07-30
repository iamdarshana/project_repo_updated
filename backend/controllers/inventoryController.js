const { Inventory, User } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const getInventoryItems = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      category, 
      status,
      condition,
      lowStock,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    const where = {};

    if (category) where.category = category;
    if (status) where.status = status;
    if (condition) where.condition = condition;
    if (lowStock === 'true') {
      where[Op.and] = [
        { quantity: { [Op.lte]: { [Op.col]: 'minThreshold' } } }
      ];
    }
    if (search) {
      where[Op.or] = [
        { itemName: { [Op.like]: `%${search}%` } },
        { brand: { [Op.like]: `%${search}%` } },
        { model: { [Op.like]: `%${search}%` } },
        { serialNumber: { [Op.like]: `%${search}%` } },
        { location: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Inventory.findAndCountAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ],
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      message: 'Inventory items retrieved successfully',
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Get inventory items error:', error);
    res.status(500).json({ message: 'Server error retrieving inventory items' });
  }
};

const getInventoryItem = async (req, res) => {
  try {
    const { id } = req.params;

    const item = await Inventory.findByPk(id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    res.json({
      message: 'Inventory item retrieved successfully',
      data: item
    });
  } catch (error) {
    console.error('Get inventory item error:', error);
    res.status(500).json({ message: 'Server error retrieving inventory item' });
  }
};

const createInventoryItem = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const itemData = {
      ...req.body,
      createdBy: req.user.id
    };

    const item = await Inventory.create(itemData);

    const createdItem = await Inventory.findByPk(item.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.status(201).json({
      message: 'Inventory item created successfully',
      data: createdItem
    });
  } catch (error) {
    console.error('Create inventory item error:', error);
    res.status(500).json({ message: 'Server error creating inventory item' });
  }
};

const updateInventoryItem = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const item = await Inventory.findByPk(id);

    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    
    if (item.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to update this inventory item' });
    }

    await item.update(req.body);

    const updatedItem = await Inventory.findByPk(item.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.json({
      message: 'Inventory item updated successfully',
      data: updatedItem
    });
  } catch (error) {
    console.error('Update inventory item error:', error);
    res.status(500).json({ message: 'Server error updating inventory item' });
  }
};

const deleteInventoryItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Inventory.findByPk(id);

    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    
    if (item.createdBy !== req.user.id && !['admin', 'labworker'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized to delete this inventory item' });
    }

    await item.destroy();

    res.json({ message: 'Inventory item deleted successfully' });
  } catch (error) {
    console.error('Delete inventory item error:', error);
    res.status(500).json({ message: 'Server error deleting inventory item' });
  }
};

const updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation = 'set' } = req.body; // 'set', 'add', 'subtract'

    if (!quantity || quantity < 0) {
      return res.status(400).json({ message: 'Valid quantity is required' });
    }

    const item = await Inventory.findByPk(id);
    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    let newQuantity;
    switch (operation) {
      case 'add':
        newQuantity = item.quantity + parseInt(quantity);
        break;
      case 'subtract':
        newQuantity = Math.max(0, item.quantity - parseInt(quantity));
        break;
      default:
        newQuantity = parseInt(quantity);
    }

    await item.update({ quantity: newQuantity });

    const updatedItem = await Inventory.findByPk(item.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.json({
      message: 'Stock updated successfully',
      data: updatedItem
    });
  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({ message: 'Server error updating stock' });
  }
};

const getLowStockItems = async (req, res) => {
  try {
    const lowStockItems = await Inventory.findAll({
      where: {
        quantity: { [Op.lte]: { [Op.col]: 'minThreshold' } }
      },
      include: [
        { model: User, as: 'creator', attributes: ['id', 'firstName', 'lastName'] }
      ],
      order: [['quantity', 'ASC']]
    });

    res.json({
      message: 'Low stock items retrieved successfully',
      data: lowStockItems,
      count: lowStockItems.length
    });
  } catch (error) {
    console.error('Get low stock items error:', error);
    res.status(500).json({ message: 'Server error retrieving low stock items' });
  }
};

const getInventoryStats = async (req, res) => {
  try {
    const stats = await Inventory.findAll({
      attributes: [
        'category',
        'status',
        'condition',
        [Inventory.sequelize.fn('COUNT', '*'), 'count'],
        [Inventory.sequelize.fn('SUM', Inventory.sequelize.col('quantity')), 'totalQuantity']
      ],
      group: ['category', 'status', 'condition']
    });

    const lowStockCount = await Inventory.count({
      where: {
        quantity: { [Op.lte]: { [Op.col]: 'minThreshold' } }
      }
    });

    const summary = {
      total: await Inventory.count(),
      lowStock: lowStockCount,
      byCategory: {},
      byStatus: {},
      byCondition: {}
    };

    stats.forEach(stat => {
      const { category, status, condition, count, totalQuantity } = stat.dataValues;
      
      if (!summary.byCategory[category]) summary.byCategory[category] = { count: 0, quantity: 0 };
      if (!summary.byStatus[status]) summary.byStatus[status] = 0;
      if (!summary.byCondition[condition]) summary.byCondition[condition] = 0;
      
      summary.byCategory[category].count += parseInt(count);
      summary.byCategory[category].quantity += parseInt(totalQuantity || 0);
      summary.byStatus[status] += parseInt(count);
      summary.byCondition[condition] += parseInt(count);
    });

    res.json({
      message: 'Inventory statistics retrieved successfully',
      data: summary
    });
  } catch (error) {
    console.error('Get inventory stats error:', error);
    res.status(500).json({ message: 'Server error retrieving inventory statistics' });
  }
};

module.exports = {
  getInventoryItems,
  getInventoryItem,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  updateStock,
  getLowStockItems,
  getInventoryStats
};
