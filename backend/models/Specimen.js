const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Specimen = sequelize.define('Specimen', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  specimenId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true
    }
  },
  type: {
    type: DataTypes.ENUM('blood', 'tissue', 'urine', 'saliva', 'dna', 'rna', 'serum', 'plasma', 'other'),
    allowNull: false
  },
  subType: {
    type: DataTypes.STRING,
    allowNull: true
  },
  quantity: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  unit: {
    type: DataTypes.ENUM('ml', 'ul', 'mg', 'ug', 'g', 'vials', 'tubes'),
    allowNull: false
  },
  collectionDate: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  collectionTime: {
    type: DataTypes.TIME,
    allowNull: true
  },
  donorId: {
    type: DataTypes.STRING,
    allowNull: true
  },
  quality: {
    type: DataTypes.ENUM('excellent', 'good', 'fair', 'poor'),
    defaultValue: 'good'
  },
  temperature: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true
  },
  ph: {
    type: DataTypes.DECIMAL(4, 2),
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('available', 'in_use', 'depleted', 'contaminated'),
    defaultValue: 'available'
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  storageId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'Storages',
      key: 'id'
    }
  }
}, {
  timestamps: true
});

module.exports = Specimen;
