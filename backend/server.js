require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { sequelize } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL
    : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5174'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));


const limiter = rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);


app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));


app.use('/uploads', express.static('uploads'));


app.get('/api/health', (req, res) => {
  res.json({
    message: 'Backend is running!',
    timestamp: new Date().toISOString(),
    cors: 'enabled'
  });
});


app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/specimens', require('./routes/specimens'));
app.use('/api/storage', require('./routes/storage'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/dashboard', require('./routes/dashboard'));


app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});


app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});


async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
    console.log(`Connected to database: ${process.env.DB_NAME || 'project'}`);

    await sequelize.sync({ force: false });
    console.log('Database synced successfully.');

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API available at: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);

   
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\nDatabase Error: Access denied');
      console.error('Please check:');
      console.error('1. MySQL server is running');
      console.error('2. Username and password are correct');
      console.error('3. User has necessary privileges');
      console.error(`4. Trying to connect to: ${process.env.DB_HOST}:${process.env.DB_PORT}`);
      console.error(`5. Using credentials: ${process.env.DB_USER} / [password provided: ${!!process.env.DB_PASSWORD}]`);
      console.error(`6. Database name: ${process.env.DB_NAME || 'project'}`);
    } else if (error.code === 'ECONNREFUSED') {
      console.error('\nConnection Error: MySQL server not responding');
      console.error('Please ensure MySQL server is running on the specified host and port');
    }

    process.exit(1);
  }
}

startServer();

module.exports = app;
