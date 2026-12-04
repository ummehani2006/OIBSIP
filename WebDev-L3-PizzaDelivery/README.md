# Web Development & Designing — Level 3, Task 1: Pizza Delivery Full-Stack Application

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) pizza ordering and kitchen inventory management platform with **JWT authentication**, **Razorpay test-mode checkout**, **real-time Socket.IO status updates**, and **automated low-stock email alerts (`node-cron` + `nodemailer`)**.

## Features Implemented

### User Side
- Registration with email verification (`POST /api/auth/register`, `GET /api/auth/verify-email/:token`).
- Login with JWT authorization (`POST /api/auth/login`).
- Forgot Password & Reset Password email flow.
- Customer dashboard showing signature pizza varieties.
- **4-Step Custom Pizza Builder**:
  1. Choose a pizza base (**5 options**)
  2. Choose a sauce (**5 options**)
  3. Choose a cheese type
  4. Choose vegetables (multiple select)
- Order summary page with itemized pricing and delivery address before checkout.
- **Razorpay Test Mode** checkout integration (`POST /api/payments/create-order`, `POST /api/payments/verify`).
- Real-time order status updates (`Order Received → In Kitchen → Sent to Delivery`) via Socket.IO + polling fallback.

### Admin Side
- Dedicated Admin Login (`/admin/login`, `POST /api/auth/admin-login`), isolated from public user registration.
- Inventory dashboard displaying stock levels across bases, sauces, cheeses, and vegetables.
- Automatic stock deduction upon confirmed payment and manual stock updates from the admin panel.
- Automated `node-cron` background job (`jobs/stockMonitor.js`) that emails the admin when any ingredient drops below `LOW_STOCK_THRESHOLD` (default `20` units).
- Incoming order management panel with live status updates pushed to customer dashboards.

## Setup Instructions

### 1. Backend
```bash
cd backend
cp .env.example .env   # Configure MONGO_URI, JWT_SECRET, SMTP, and Razorpay test keys
npm install
npm run seed           # Seeds 5 bases, 5 sauces, 4 cheeses, 6 vegetables, 4 pizzas, and Admin user
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

## Author
**Umm-e-hani** · [GitHub](https://github.com/ummehani2006)
