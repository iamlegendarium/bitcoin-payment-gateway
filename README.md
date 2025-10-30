# Bitcoin Payment Gateway (Node.js + Bitcoin Knots + Sequelize)

A production-ready **Bitcoin payment gateway** built with **Node.js**, **Express**, **Sequelize (MySQL)**, and **Bitcoin Knots RPC**.  
It allows merchants or developers to **generate unique BTC payment addresses**, **track confirmations**, and **automate webhook notifications** (via **n8n**, Discord, or any service).

---

## Features
- Create Bitcoin payment requests dynamically  
- Bitcoin RPC integration with Bitcoin Knots or Bitcoin Core  
- Webhook notifications to n8n or any endpoint  
- Automatic payment status tracking (via background watcher)  
- Validation for addresses and amounts  
- Retry + exponential backoff for failed webhook sends  
- Extensible modular structure  
- Sequelize ORM with MySQL database  
- RESTful API ready for Render, ngrok, or any cloud platform  

---

## Tech Stack
| Layer | Technology |
|-------|-------------|
| Backend | Node.js (ES Modules) |
| Framework | Express.js |
| Database | MySQL (via Sequelize ORM) |
| Bitcoin Node | Bitcoin Knots / Bitcoin Core |
| Background Jobs | Custom Payment Watcher |
| Notifications | Webhooks (n8n, Discord, etc.) |
| Environment Management | dotenv |
| HTTP Client | Axios |

## Setup Instructions

### Clone the Repository
```bash
git clone https://github.com/iamlegendarium/bitcoin-payment-gateway.git
cd bitcoin-payment-gateway
```

### Install Dependencies
```bash
npm install
npm install express axios mysql2 dotenv bitcoinjs-lib body-parser bitcoin-core

```

### Configure Environment Variables
Create a .env file in the project root:
PORT=4000
NODE_ENV=development

# MySQL Database
DB_HOST=localhost
DB_NAME=crypto_gateway
DB_USER=root
DB_PASS=your_password

# Bitcoin RPC
RPC_HOST=127.0.0.1
RPC_PORT=8332
RPC_WALLET_NAME=wallet_name
COOKIE_PATH=your_cookie_path

# n8n Webhook
N8N_WEBHOOK_URL=https://your-n8n-link/webhook/payment-confirmed

## API Endpoints
# Create Payment
POST /api/payments/create
```bash
{
  "amount": 0.001
}
#RESPONSE
{
  "success": true,
  "message": "Payment created successfully",
  "data": {
    "id": 1,
    "address": "bc1qexampleaddress",
    "amount": "0.00100000",
    "status": "pending",
    "expiresAt": "2025-11-01T12:00:00Z",
    "qrCode": "bitcoin:bc1qexampleaddress?amount=0.001"
  }
}
```
# Get Payment Status
GET /api/payments/:id
```bash
{
  "success": true,
  "data": {
    "id": 1,
    "address": "bc1qexampleaddress",
    "amount": "0.00100000",
    "status": "confirmed",
    "txid": "f0a12b...",
    "confirmations": 3
  }
}
```