/**
 * Future Payment Gateway Integration Stub (Razorpay / Stripe)
 * Mounts at /api/payments
 */
const express = require("express");
const router = express.Router();

router.post("/create-order", async (req, res) => {
  if (process.env.PAYMENT_GATEWAY_ENABLED !== "true") {
    return res.status(501).json({
      error: "Online payment gateway is not enabled yet. Use WhatsApp or Email enquiry."
    });
  }

  // Example Razorpay integration point:
  // const { amountInr, orderId, designId } = req.body;
  // Create Razorpay order with amount: amountInr * 100 (paise), currency: "INR"
  return res.json({
    provider: "razorpay",
    status: "ready_for_keys",
    orderId: req.body.orderId
  });
});

router.post("/verify", async (req, res) => {
  // Verify Razorpay HMAC signature or Stripe webhook event here
  return res.status(501).json({ error: "Payment verification not configured." });
});

module.exports = router;
