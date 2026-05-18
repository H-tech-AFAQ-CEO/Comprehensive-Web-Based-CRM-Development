# 🚀 Nexus CRM 2.0 — Comprehensive Web-Based CRM Development

A full-featured, enterprise-grade Customer Relationship Management (CRM) system built with **Node.js**, **Express**, and **SQLite**. Designed to streamline sales, inventory, and invoice management with role-based access control and advanced analytics.

**Developer:** *Afaq Ahmad*

---

## 📋 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture & Components](#architecture--components)
- [Installation](#installation)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [User Roles & Permissions](#user-roles--permissions)
- [Database Schema](#database-schema)
- [Security Features](#security-features)
- [Deployment](#deployment)
- [Development](#development)
- [File Structure](#file-structure)
- [Contributing](#contributing)
- [License](#license)

---

## 🎯 Overview

**Nexus CRM 2.0** is a comprehensive CRM solution designed for modern businesses. It provides complete tools for:
- **Sales Management**: Track leads through multiple pipeline stages
- **Customer Management**: Maintain detailed customer information
- **Inventory Management**: Track product stock with low-stock alerts
- **Invoice Generation**: Create and manage invoices with PDF export
- **Dashboard Analytics**: Real-time insights into sales pipeline and performance

The system emphasizes **security**, **scalability**, and **user-friendly** operations with SQLite as the embedded database for ease of deployment.

---

## ✨ Key Features

### 1. **Authentication & Authorization**
- JWT-based authentication with secure token management
- Role-based access control (RBAC) with 3 user types:
  - **Admin**: Full system access
  - **Sales**: Lead and invoice management
  - **Warehouse**: Inventory and product management
- Password hashing with bcryptjs
- Session timeout configuration (default: 8 hours)

### 2. **User Management**
- Create, read, update, and delete user accounts
- Role assignment and permission management
- Admin-only user management endpoints
- Secure password hashing and storage

### 3. **Customer Management**
- Complete customer database with contact information
- Store: Name, Email, Phone, Company, Address
- Search and filter capabilities
- Linked to leads and invoices

### 4. **Sales Pipeline Management**
- Lead tracking with 6 pipeline stages:
  - New → Qualified → Proposal → Negotiation → Closed Won/Lost
- Lead value tracking and forecasting
- Product-based lead segmentation
- Sales representative assignment
- Date-based filtering and reporting
- Individual sales rep dashboard views

### 5. **Inventory Management**
- SKU-based product tracking
- Real-time stock monitoring
- Automatic low-stock alerts
- Product categorization and unit tracking
- Stock adjustment functionality
- Min/Max stock level configuration

### 6. **Invoice Management**
- Auto-generated invoice numbering (INV-XXXX format)
- Multi-item invoice creation
- Automatic tax calculation (configurable rate)
- Invoice status tracking (Draft, Sent, Paid, Overdue)
- 30-day default due date calculation
- **PDF Export**: Generate professional invoices as PDF documents
- Per-sales-rep invoice isolation

### 7. **Dashboard & Analytics**
- Real-time sales pipeline metrics
- Pipeline value analysis by stage
- Product performance tracking
- Lead conversion metrics
- Won deal tracking and valuation
- Role-based dashboard customization

### 8. **System Settings**
- Configurable company information
- Tax rate management
- Currency selection (USD, EUR, GBP, AED, PKR, etc.)
- Company address and contact email
- Database and API configuration

### 9. **Security Features**
- **Helmet.js** security middleware
- **CORS** configuration for cross-origin requests
- **Password Hashing**: Bcryptjs with configurable rounds
- **JWT Tokens**: Secure API authentication
- **Environment Variables**: Sensitive data management
- **Role-Based Access Control**: Granular permission system

---

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js 18+ |
| **Framework** | Express.js 4.18+ |
| **Database** | SQLite 3 (better-sqlite3) |
| **Authentication** | JWT (jsonwebtoken) |
| **Password Security** | bcryptjs |
| **PDF Generation** | PDFKit |
| **Security** | Helmet.js, CORS |
| **Environment** | dotenv |
| **Dev Tools** | Nodemon |

---

## 🏗️ Architecture & Components

### Backend Structure
```
Project Root
├── server.js           # Main Express application
├── config.js           # Configuration management
├── deploy.js           # Production deployment setup
├── https-server.js     # HTTPS server for production
├── package.json        # Dependencies
├── db/                 # Database initialization
├── data/               # SQLite database files
├── public/             # Frontend static files
├── logs/               # Application logs
└── ssl/                # SSL certificates (production)
```

### Core Components

#### **server.js** (Main Application)
- Express server setup with middleware (Helmet, CORS, bodyParser)
- JWT authentication middleware
- Role-based authorization middleware
- 40+ API endpoints for all business operations
- Error handling and response formatting
- Static file serving for frontend

#### **config.js**
- Centralized configuration management
- Environment variable defaults
- JWT settings, database paths, company info
- Tax rate and bcrypt configuration

#### **deploy.js**
- Production deployment automation
- SSL certificate generation
- PM2 process management configuration
- Nginx reverse proxy configuration
- Deployment scripts and directory setup

#### **https-server.js**
- HTTPS/SSL server implementation
- Certificate loading and validation
- Production-ready secure connections

---

## 📦 Installation

### Prerequisites
- **Node.js** 18.0.0 or higher
- **npm** 8.0.0 or higher
- Git (for cloning)

### Steps

1. **Clone the Repository**
   ```bash
   git clone https://github.com/H-tech-AFAQ-CEO/Comprehensive-Web-Based-CRM-Development.git
   cd Comprehensive-Web-Based-CRM-Development
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Create Environment File**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration (see [Configuration](#configuration))

4. **Initialize Database** (automatic on first run)
   ```bash
   npm start
   ```

5. **Access the Application**
   ```
   http://localhost:3000
   ```

---

## ⚙️ Configuration

### Environment Variables (.env)

```env
# Server Configuration
NODE_ENV=development
PORT=3000

# JWT Configuration
JWT_SECRET=your_secret_key_here_change_in_production
JWT_EXPIRES_IN=8h

# Database
DATABASE_PATH=./data/nexus_crm.db

# Company Information
COMPANY_NAME=Nexus Technologies Ltd
COMPANY_ADDRESS=123 Business Street
COMPANY_EMAIL=info@nexus-crm.com
DEFAULT_CURRENCY=USD

# Tax Configuration
TAX_RATE=15

# Security
BCRYPT_ROUNDS=10

# For Production HTTPS
PORT=443
SSL_KEY_PATH=./ssl/private-key.pem
SSL_CERT_PATH=./ssl/certificate.pem
```

### Default Credentials
After initialization, create admin user:
```bash
# Use API endpoint to create first admin user
POST /api/users
{
  "name": "Admin User",
  "email": "admin@nexus-crm.com",
  "password": "secure_password",
  "role": "admin"
}
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get current user info |

### Users (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| POST | `/api/users` | Create new user |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |

### Customers (Admin, Sales)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers` | List all customers |
| POST | `/api/customers` | Create customer |
| PUT | `/api/customers/:id` | Update customer |
| DELETE | `/api/customers/:id` | Delete customer |

### Products (All Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | List all products |
| POST | `/api/products` | Create product |
| PUT | `/api/products/:id` | Update product |
| POST | `/api/products/:id/adjust` | Adjust stock level |

### Leads (Admin, Sales)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leads` | List leads (filtered by role) |
| POST | `/api/leads` | Create lead |
| PUT | `/api/leads/:id` | Update lead |
| DELETE | `/api/leads/:id` | Delete lead (admin only) |

### Invoices (Admin, Sales)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/invoices` | List invoices |
| POST | `/api/invoices` | Create invoice |
| PUT | `/api/invoices/:id` | Update invoice |
| GET | `/api/invoices/:id/pdf` | Download invoice as PDF |

### Dashboard (Admin, Sales)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/sales` | Sales analytics dashboard |

### Inventory
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/inventory/alerts` | Get low-stock alerts |

### Settings (Admin)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/settings` | Get system settings |
| PUT | `/api/settings` | Update system settings |

---

## 👥 User Roles & Permissions

### 1. **Admin**
- ✅ Full system access
- ✅ User management
- ✅ Customer management
- ✅ Leads management
- ✅ Invoices management
- ✅ Product management
- ✅ System settings
- ✅ Delete operations

### 2. **Sales**
- ✅ View customers
- ✅ View/create/update own leads
- ✅ View/create own invoices
- ✅ View products
- ✅ Dashboard (personal view)
- ❌ Cannot delete records
- ❌ Cannot manage users
- ❌ Cannot access system settings

### 3. **Warehouse**
- ✅ View products
- ✅ Create/update products
- ✅ Adjust stock levels
- ✅ View inventory alerts
- ❌ Cannot manage customers
- ❌ Cannot manage leads
- ❌ Cannot manage invoices

---

## 🗄️ Database Schema

### Tables

#### **users**
```sql
id (PK), name, email, password, role, created_at
```

#### **customers**
```sql
id (PK), name, email, phone, company, address, created_at
```

#### **products**
```sql
id (PK), name, sku, category, price, stock, min_stock, unit, created_at
```

#### **leads**
```sql
id (PK), customer_id (FK), title, value, stage, rep_id (FK), product, created_at
```

#### **invoices**
```sql
id (PK), number, customer_id (FK), items (JSON), subtotal, tax, total, 
status, created_at, due_at, rep_id (FK)
```

#### **settings**
```sql
key (PK), value
```

---

## 🔐 Security Features

### Password Security
- Passwords hashed with **bcryptjs** (default: 10 rounds)
- Configurable hash rounds via `BCRYPT_ROUNDS` env variable
- Never stored in plain text

### Token Security
- JWT with configurable expiration (default: 8 hours)
- Token required for all protected endpoints
- Automatic token validation and refresh capability

### API Security
- **Helmet.js** for HTTP headers security
- **CORS** configuration to prevent unauthorized access
- **Rate limiting ready** (can be added via middleware)
- **SQL injection prevention** via parameterized queries

### Data Protection
- Environment variables for sensitive data
- HTTPS support in production
- Role-based access control (RBAC)
- Audit trails via timestamps

---

## 🚀 Deployment

### Development
```bash
npm run dev
```
Starts server with nodemon auto-reload on file changes.

### Production

1. **Run Deployment Setup**
   ```bash
   node deploy.js
   ```
   This generates:
   - `.env.production` configuration
   - `ecosystem.config.json` for PM2
   - `deploy.sh` deployment script
   - `nginx.conf` reverse proxy config
   - SSL certificate generation script

2. **Generate SSL Certificates**
   ```bash
   chmod +x generate-ssl.sh
   ./generate-ssl.sh
   ```

3. **Deploy with PM2**
   ```bash
   chmod +x deploy.sh
   sudo ./deploy.sh
   ```

4. **Verify Deployment**
   ```bash
   pm2 status
   pm2 logs nexus-crm
   ```

### Docker (Optional)
Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:
```bash
docker build -t nexus-crm .
docker run -p 3000:3000 -e PORT=3000 nexus-crm
```

---

## 💻 Development

### Scripts
```bash
npm start        # Production server
npm run dev      # Development with nodemon
```

### Project Structure
```
├── server.js         # Main app (18KB) - 370 lines
├── config.js         # Config management (741B)
├── deploy.js         # Deployment setup (5.5KB)
├── https-server.js   # HTTPS server (1.7KB)
├── package.json      # Dependencies
├── .env              # Environment variables
├── db/               # Database initialization
├── data/             # SQLite database files
├── public/           # Frontend (HTML/CSS/JS)
├── logs/             # Application logs
├── ssl/              # SSL certificates
└── README.md         # This file
```

### Code Quality
- Consistent Express middleware pattern
- Parameterized SQL queries for safety
- Proper error handling and HTTP status codes
- RESTful API design principles
- Clean separation of concerns

---

## 🔍 Key Implementation Highlights

### 1. **Smart Lead Filtering**
- Admins see all leads
- Sales reps automatically see only their leads
- Query parameters for stage and product filtering
- Date range filtering for reporting

### 2. **Automatic Invoice Generation**
- Sequential numbering with padding (INV-0001)
- Auto tax calculation based on subtotal
- 30-day automatic due date
- Multi-item support with individual line items

### 3. **PDF Invoice Export**
- Professional PDF layout with company branding
- Itemized breakdown with calculations
- Customer details and dates
- Currency formatting
- Built-in PDFKit integration

### 4. **Low-Stock Alerts**
- Automatic identification of products below minimum stock
- Excludes license-type products
- Real-time inventory health monitoring
- Warehouse-focused alerts

### 5. **Role-Based Dashboard**
- Admin sees company-wide metrics
- Sales reps see personal performance
- Pipeline analytics by stage
- Product performance breakdown
- Win rate and conversion tracking

---

## 📊 Usage Examples

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'
```

### Create Lead
```bash
curl -X POST http://localhost:3000/api/leads \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": 1,
    "title": "Enterprise Package",
    "value": 50000,
    "stage": "proposal",
    "product": "Premium Suite"
  }'
```

### Download Invoice PDF
```bash
curl -X GET http://localhost:3000/api/invoices/1/pdf \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o invoice.pdf
```

---

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Code Guidelines
- Follow existing code style
- Add meaningful commit messages
- Test your changes locally
- Update documentation as needed

---

## 📄 License

This project is licensed under the MIT License - see LICENSE file for details.

---

## 📞 Support & Contact

**Developer:** Afaq Ahmad

For issues, questions, or suggestions:
- 📧 Email: Contact repository owner
- 🐛 Report bugs via GitHub Issues
- 💬 Discussions for feature requests

---

## 🎉 Quick Start Summary

```bash
# 1. Clone
git clone https://github.com/H-tech-AFAQ-CEO/Comprehensive-Web-Based-CRM-Development.git

# 2. Install
cd Comprehensive-Web-Based-CRM-Development
npm install

# 3. Configure
cp .env.example .env
# Edit .env with your settings

# 4. Run
npm start

# 5. Access
# Visit http://localhost:3000
```

---

## 🚦 Status

- ✅ Core CRM functionality complete
- ✅ Authentication & Authorization implemented
- ✅ PDF invoice generation working
- ✅ Production deployment scripts ready
- 🔄 Frontend UI (in public/ directory)
- 🔄 Unit tests and integration tests
- 🔄 API documentation (Swagger/OpenAPI)

---

**Last Updated:** May 18, 2026  
**Version:** 2.0  
**Developer:** Afaq Ahmad  
**Repository:** H-tech-AFAQ-CEO/Comprehensive-Web-Based-CRM-Development
