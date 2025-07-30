const { execSync } = require('child_process');

console.log('🧪 Starting Bio Specimen Portal API Tests...\n');

try {
  // Set test environment
  process.env.NODE_ENV = 'test';
  process.env.DB_NAME = 'bio_specimen_test_db';
  
  console.log('📋 Running test suite...');
  
  // Run tests with coverage
  execSync('npx jest --coverage --verbose --forceExit', {
    stdio: 'inherit',
    cwd: process.cwd()
  });
  
  console.log('\n✅ All tests completed successfully!');
  
} catch (error) {
  console.error('\n❌ Tests failed:', error.message);
  process.exit(1);
}
