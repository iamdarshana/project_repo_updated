const User = require('./User');
const Specimen = require('./Specimen');
const Storage = require('./Storage');
const Project = require('./Project');
const Inventory = require('./Inventory');
const ProjectSpecimen = require('./ProjectSpecimen');


User.hasMany(Specimen, { foreignKey: 'createdBy', as: 'specimens' });
User.hasMany(Storage, { foreignKey: 'createdBy', as: 'storages' });
User.hasMany(Project, { foreignKey: 'createdBy', as: 'projects' });
User.hasMany(Inventory, { foreignKey: 'createdBy', as: 'inventoryItems' });
User.hasMany(ProjectSpecimen, { foreignKey: 'assignedBy', as: 'assignedSpecimens' });


Specimen.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
Specimen.belongsTo(Storage, { foreignKey: 'storageId', as: 'storage' });
Specimen.belongsToMany(Project, { 
  through: ProjectSpecimen, 
  foreignKey: 'specimenId',
  otherKey: 'projectId',
  as: 'projects'
});


Storage.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
Storage.hasMany(Specimen, { foreignKey: 'storageId', as: 'specimens' });


Project.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
Project.belongsToMany(Specimen, { 
  through: ProjectSpecimen, 
  foreignKey: 'projectId',
  otherKey: 'specimenId',
  as: 'specimens'
});


Inventory.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });


ProjectSpecimen.belongsTo(User, { foreignKey: 'assignedBy', as: 'assigner' });
ProjectSpecimen.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
ProjectSpecimen.belongsTo(Specimen, { foreignKey: 'specimenId', as: 'specimen' });

module.exports = {
  User,
  Specimen,
  Storage,
  Project,
  Inventory,
  ProjectSpecimen
};
