#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Nexus CRM Production Deployment Setup\n');

// Create production environment file
const envContent = `
NODE_ENV=production
PORT=443
HTTP_PORT=80
JWT_SECRET=your_secure_jwt_secret_change_this_in_production
SESSION_SECRET=your_session_secret_change_this_in_production

# Database Configuration (if using external database)
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=nexus_crm
# DB_USER=nexus_user
# DB_PASS=secure_password

# Email Configuration (for future integrations)
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your_email@gmail.com
# SMTP_PASS=your_app_password

# SSL Certificate Paths
SSL_KEY_PATH=./ssl/private-key.pem
SSL_CERT_PATH=./ssl/certificate.pem
SSL_CA_PATH=./ssl/ca-bundle.pem
`;

fs.writeFileSync(path.join(__dirname, '.env.production'), envContent);
console.log('✅ Created .env.production file');

// Create SSL certificate generation script
const sslScript = `#!/bin/bash
echo "🔒 Generating SSL certificates for development..."

# Create SSL directory if it doesn't exist
mkdir -p ssl

# Generate self-signed certificate for development
openssl req -x509 -newkey rsa:4096 -keyout ssl/private-key.pem \\
  -out ssl/certificate.pem -days 365 -nodes \\
  -subj "/C=US/ST=State/L=City/O=Nexus CRM/OU=IT/CN=localhost"

# Generate CA bundle (empty for self-signed)
touch ssl/ca-bundle.pem

echo "✅ SSL certificates generated in ./ssl/"
echo "⚠️  For production, replace with certificates from your CA"
`;

fs.writeFileSync(path.join(__dirname, 'generate-ssl.sh'), sslScript);
execSync('chmod +x generate-ssl.sh', { cwd: __dirname });
console.log('✅ Created SSL generation script');

// Create PM2 configuration
const pm2Config = {
  apps: [
    {
      name: 'nexus-crm',
      script: './https-server.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 443,
        HTTP_PORT: 80
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      max_memory_restart: '1G',
      node_args: '--max-old-space-size=1024'
    }
  ]
};

fs.writeFileSync(
  path.join(__dirname, 'ecosystem.config.json'),
  JSON.stringify(pm2Config, null, 2)
);
console.log('✅ Created PM2 configuration');

// Create logs directory
if (!fs.existsSync(path.join(__dirname, 'logs'))) {
  fs.mkdirSync(path.join(__dirname, 'logs'));
}
console.log('✅ Created logs directory');

// Create nginx configuration template
const nginxConfig = `
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    ssl_certificate /path/to/your/certificate.pem;
    ssl_certificate_key /path/to/your/private-key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    client_max_body_size 20M;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
}
`;

fs.writeFileSync(path.join(__dirname, 'nginx.conf'), nginxConfig);
console.log('✅ Created nginx configuration template');

// Create deployment script
const deployScript = `#!/bin/bash
echo "🚀 Nexus CRM Production Deployment"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo "Please run as root for production deployment"
    exit 1
fi

# Install dependencies
npm ci --production

# Generate SSL certificates if they don't exist
if [ ! -f "./ssl/private-key.pem" ]; then
    ./generate-ssl.sh
fi

# Set up PM2
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
fi

# Start application with PM2
pm2 start ecosystem.config.json --env production
pm2 save
pm2 startup

echo "✅ Nexus CRM deployed successfully!"
echo "🌐 Access at: https://your-domain.com"
echo "📊 PM2 status: pm2 status"
echo "📝 Logs: pm2 logs nexus-crm"
`;

fs.writeFileSync(path.join(__dirname, 'deploy.sh'), deployScript);
execSync('chmod +x deploy.sh', { cwd: __dirname });
console.log('✅ Created deployment script');

console.log('\n🎉 Production deployment setup complete!');
console.log('\n📋 Next steps:');
console.log('1. Update .env.production with your actual secrets');
console.log('2. Replace SSL certificates with production ones');
console.log('3. Update nginx.conf with your domain and paths');
console.log('4. Run: ./deploy.sh');
console.log('\n📖 See ADMIN_GUIDE.md for detailed instructions');
