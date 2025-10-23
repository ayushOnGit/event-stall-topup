// services/PaymentService.js
const Razorpay = require('razorpay');
const crypto = require('crypto');

class PaymentService {
  constructor() {
    this.razorpay = this.initializeRazorpay();
  }

  initializeRazorpay() {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables are required');
    }
    
    return new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  async createOrder(orderData) {
    try {
      const { amount, currency = 'INR', receipt, notes = {} } = orderData;

      const options = {
        amount: Math.round(amount * 100), // Convert to paise
        currency,
        receipt: receipt || `receipt_${Date.now()}`,
        notes,
      };

      const order = await this.razorpay.orders.create(options);
      
      return {
        success: true,
        order: {
          orderId: order.id,
          key: process.env.RAZORPAY_KEY_ID,
          amount: order.amount / 100,
          amountInPaise: order.amount,
          currency: order.currency,
          receipt: order.receipt,
          status: order.status
        }
      };
    } catch (error) {
      console.error('Create order error:', error);
      return {
        success: false,
        error: 'Failed to create order',
        details: error.message
      };
    }
  }

  verifyPaymentSignature(orderId, paymentId, signature) {
    try {
      const body = orderId + "|" + paymentId;
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest("hex");

      return expectedSignature === signature;
    } catch (error) {
      console.error('Signature verification error:', error);
      return false;
    }
  }

  async getPaymentDetails(paymentId) {
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return {
        success: true,
        payment
      };
    } catch (error) {
      console.error('Get payment details error:', error);
      return {
        success: false,
        error: 'Failed to fetch payment details',
        details: error.message
      };
    }
  }

  async getOrderDetails(orderId) {
    try {
      const order = await this.razorpay.orders.fetch(orderId);
      return {
        success: true,
        order
      };
    } catch (error) {
      console.error('Get order details error:', error);
      return {
        success: false,
        error: 'Failed to fetch order details',
        details: error.message
      };
    }
  }

  async refundPayment(paymentId, refundData = {}) {
    try {
      const { amount, notes = {} } = refundData;

      const refundOptions = { notes };

      if (amount) {
        refundOptions.amount = Math.round(amount * 100); // Convert to paise
      }

      const refund = await this.razorpay.payments.refund(paymentId, refundOptions);
      
      return {
        success: true,
        refund
      };
    } catch (error) {
      console.error('Refund error:', error);
      return {
        success: false,
        error: 'Refund failed',
        details: error.message
      };
    }
  }

  verifyWebhookSignature(body, signature) {
    try {
      const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!secret) {
        throw new Error('Webhook secret not configured');
      }

      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Webhook signature verification error:', error);
      return false;
    }
  }
}

module.exports = PaymentService;
