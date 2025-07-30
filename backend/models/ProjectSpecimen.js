const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ProjectSpecimen = sequelize.define('ProjectSpecimen', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  projectId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Projects',
      key: 'id'
    }
  },
  specimenId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Specimens',
      key: 'id'
    }
  },
  usageType: {
    type: DataTypes.ENUM('primary', 'control', 'backup', 'reference'),
    defaultValue: 'primary'
  },
  quantityUsed: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    validate: {
      min: 0
    }
  },
  dateAssigned: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  assignedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  }
}, {
  timestamps: true
});

module.exports = ProjectSpecimen;
