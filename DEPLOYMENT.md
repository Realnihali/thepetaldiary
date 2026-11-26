# The Petal Diary – Invitations | Deployment & Owner Guide

## Quick Overview
This project is a complete, responsive e-commerce & studio management website for **The Petal Diary – Invitations**.

It supports **two seamless operating modes**:
1. **Full-Stack Node.js Server Mode (Recommended for Production Hosting)**:
   - Serves the website, stores uploaded images in `server/uploads/`, persists all designs, prices, orders, enquiries, and settings in `server/data/db.json`, secures Admin routes with `scrypt` + HMAC-SHA256 tokens, and sends automated emails via SMTP (`nodemailer`).
2. **Static / Offline Mode**:
   - Works out-of-the-box on any static host (Netlify, Vercel, GitHub Pages) or local preview using **IndexedDB** (`ThePetalDiaryDB`) so uploaded designs, images, and price edits still persist across browser refreshes.

---

## Default Admin Login
- **URL:** `/admin.html`
- **Initial Password:** `admin123`
- **Important:** Immediately change the password in **Studio Admin → Studio Settings → Change Admin Password** (or set `ADMIN_PASSWORD` in `.env` when running the Node.js server).

---

## Deploying to a Hosting Provider (Render, Railway, VPS, or cPanel Node.js)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env` from `.env.example`:**
   - Set `PORT=3000` (or your host's assigned port)
   - Set `ADMIN_PASSWORD` to a strong password
   - Set `TOKEN_SECRET` to a long random string
   - Set `WHATSAPP_NUMBER` (e.g. `919876543210` without `+`)
   - Set `BUSINESS_EMAIL` (e.g. `hello@thepetaldiary.in`)
   - Optionally configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` for automated email delivery.
3. **Start the server:**
   ```bash
   npm start
   ```
   > **Note for Render / Railway:** Attach a persistent disk/volume to `server/data` and `server/uploads` so uploaded designs and images are preserved across redeploys.

---

## Future Payment Gateway Integration (Razorpay / Stripe)
- Frontend hook: `js/payment.js` (`window.PetalPayment.initiateCheckout`)
- Backend route stub: `server/routes/payments.js` (`/api/payments/create-order` and `/api/payments/verify`)
- Set `PAYMENT_GATEWAY_ENABLED=true` and add your Razorpay/Stripe keys in `.env` when ready to enable online checkout.
