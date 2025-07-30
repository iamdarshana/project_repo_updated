const { User, Specimen, Storage, Project, Inventory } = require('../models');
const { Op } = require('sequelize');

const getDashboardStats = async (req, res) => {
  try {
    
    const totalUsers = await User.count();
    const totalSpecimens = await Specimen.count();
    const totalStorages = await Storage.count();
    const totalProjects = await Project.count();
    const totalInventory = await Inventory.count();

    
    const specimenStats = await Specimen.findAll({
      attributes: [
        'type',
        'status',
        [Specimen.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['type', 'status']
    });

    
    const projectStats = await Project.findAll({
      attributes: [
        'status',
        [Project.sequelize.fn('COUNT', '*'), 'count']
      ],
      group: ['status']
    });

    
    const storageStats = await Storage.findAll({
      attributes: [
        [Storage.sequelize.fn('SUM', Storage.sequelize.col('capacity')), 'totalCapacity'],
        [Storage.sequelize.fn('SUM', Storage.sequelize.col('currentOccupancy')), 'totalOccupancy']
      ]
    });

    
    const lowStockCount = await Inventory.count({
      where: {
        quantity: { [Op.lte]: { [Op.col]: 'minThreshold' } }
      }
    });

    
    const recentDate = new Date();
    recentDate.setDate(recentDate.getDate() - 7);

    const recentSpecimens = await Specimen.count({
      where: {
        createdAt: { [Op.gte]: recentDate }
      }
    });

    const recentProjects = await Project.count({
      where: {
        createdAt: { [Op.gte]: recentDate }
      }
    });

    
    const monthlyTrends = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      const monthSpecimens = await Specimen.count({
        where: {
          createdAt: {
            [Op.between]: [startOfMonth, endOfMonth]
          }
        }
      });

      const monthProjects = await Project.count({
        where: {
          createdAt: {
            [Op.between]: [startOfMonth, endOfMonth]
          }
        }
      });

      monthlyTrends.push({
        month: date.toLocaleString('default', { month: 'short', year: 'numeric' }),
        specimens: monthSpecimens,
        projects: monthProjects
      });
    }

    
    const specimensByType = {};
    const specimensByStatus = {};
    
    specimenStats.forEach(stat => {
      const { type, status, count } = stat.dataValues;
      
      if (!specimensByType[type]) specimensByType[type] = 0;
      if (!specimensByStatus[status]) specimensByStatus[status] = 0;
      
      specimensByType[type] += parseInt(count);
      specimensByStatus[status] += parseInt(count);
    });

    const projectsByStatus = {};
    projectStats.forEach(stat => {
      const { status, count } = stat.dataValues;
      projectsByStatus[status] = parseInt(count);
    });

    const storageUtilization = storageStats[0] ? {
      total: parseInt(storageStats[0].dataValues.totalCapacity || 0),
      used: parseInt(storageStats[0].dataValues.totalOccupancy || 0),
      percentage: storageStats[0].dataValues.totalCapacity > 0 
        ? Math.round((storageStats[0].dataValues.totalOccupancy / storageStats[0].dataValues.totalCapacity) * 100)
        : 0
    } : { total: 0, used: 0, percentage: 0 };

    const dashboardData = {
      overview: {
        totalUsers,
        totalSpecimens,
        totalStorages,
        totalProjects,
        totalInventory,
        lowStockItems: lowStockCount
      },
      specimens: {
        byType: specimensByType,
        byStatus: specimensByStatus
      },
      projects: {
        byStatus: projectsByStatus
      },
      storage: {
        utilization: storageUtilization
      },
      recentActivity: {
        specimens: recentSpecimens,
        projects: recentProjects
      },
      trends: monthlyTrends
    };

    res.json({
      message: 'Dashboard statistics retrieved successfully',
      data: dashboardData
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error retrieving dashboard statistics' });
  }
};

const getQuickStats = async (req, res) => {
  try {
    const activeProjects = await Project.count({ where: { status: 'active' } });
    const availableSpecimens = await Specimen.count({ where: { status: 'available' } });
    const activeStorages = await Storage.count({ where: { status: 'active' } });
    const criticalStock = await Inventory.count({
      where: {
        quantity: { [Op.lte]: { [Op.col]: 'minThreshold' } }
      }
    });

    res.json({
      message: 'Quick statistics retrieved successfully',
      data: {
        activeProjects,
        availableSpecimens,
        activeStorages,
        criticalStock
      }
    });
  } catch (error) {
    console.error('Get quick stats error:', error);
    res.status(500).json({ message: 'Server error retrieving quick statistics' });
  }
};

module.exports = {
  getDashboardStats,
  getQuickStats
};
