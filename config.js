const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  jwt: {
    secret: process.env.JWT_SECRET || 'nexus_crm_secret_2025_change_in_prod',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  },
  database: {
    path: process.env.DATABASE_PATH || './data/nexus_crm.db'
  },
  company: {
    name: process.env.COMPANY_NAME || 'Nexus Technologies Ltd',
    address: process.env.COMPANY_ADDRESS || '',
    email: process.env.COMPANY_EMAIL || '',
    currency: process.env.DEFAULT_CURRENCY || 'USD'
  },
  tax: {
    rate: parseFloat(process.env.TAX_RATE) || 15
  },
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 10
};
