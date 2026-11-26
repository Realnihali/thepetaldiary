/**
 * The Petal Diary — Payment Gateway Architecture (Future-Ready)
 * Prepared for Razorpay / Stripe / Cashfree integration.
 * Currently operates in Enquiry-First mode (WhatsApp & Email) until enabled in Studio Settings.
 */
window.PetalPayment = {
  async initiateCheckout({ design, customer, orderId }) {
    const settings = await window.PetalStorage.getSettings();
    if (!settings.paymentGatewayEnabled) {
      return {
        mode: "enquiry",
        message: "Online payment gateway is currently disabled. Proceeding via studio enquiry."
      };
    }

    // Future Razorpay / Stripe integration hook:
    // 1. Call POST /api/payments/create-order with { designId: design.id, orderId }
    // 2. Open Razorpay Checkout modal or redirect to Stripe Checkout
    // 3. Verify signature via POST /api/payments/verify
    const res = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        designId: design.id,
        amountInr: design.price,
        orderId,
        customer
      })
    });

    if (!res.ok) {
      throw new Error("Payment gateway is not yet configured on the server.");
    }
    return await res.json();
  }
};
