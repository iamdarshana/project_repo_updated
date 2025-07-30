const { sequelize } = require('../config/database');

// Increase timeout for database operations
jest.setTimeout(30000);

beforeAll(async () => {
  try {
    await sequelize.authenticate();
    console.log('Test database connection established.');
    
    // Force sync to reset tables for testing
    await sequelize.sync({ force: true });
    console.log('Test database synced.');
  } catch (error) {
    console.error('Unable to connect to test database:', error);
    process.exit(1);
  }
});

afterAll(async () => {
  try {
    await sequelize.close();
    console.log('Test database connection closed.');
  } catch (error) {
    console.error('Error closing test database:', error);
  }
});
