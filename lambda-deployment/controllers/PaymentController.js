// controllers/PaymentController.js
const AWS = require('aws-sdk');
const Razorpay = require('razorpay');
const { v4: uuidv4 } = require('uuid');
const TransactionRepository = require('../repositories/TransactionRepository');
const PaymentService = require('../services/PaymentService');
const AuthService = require('../services/AuthService');
const AuthMiddleware = require('../middleware/auth');
const { 
  validateCreateOrder, 
  validateVerifyPayment, 
  validateRefund, 
  validateLogin 
} = require('../utils/validation');
const { 
  successResponse, 
  errorResponse, 
  validationErrorResponse 
} = require('../utils/response');

class PaymentController {
  constructor() {
    this.transactionRepo = new TransactionRepository();
    this.paymentService = new PaymentService();
    this.authService = new AuthService();
    this.authMiddleware = new AuthMiddleware();
    
    // Add DynamoDB client
    this.dynamodb = new AWS.DynamoDB.DocumentClient({
      region: process.env.AWS_REGION || 'ap-south-1'
    });
    
    // Initialize Razorpay
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || 'your_test_key_id',
      key_secret: process.env.RAZORPAY_KEY_SECRET || 'your_test_key_secret'
    });
    
    this.tableName = process.env.DYNAMODB_TABLE_NAME || 'rfid-transactions';
  }


  // Create a new order
  async createOrder(event) {
    try {
      console.log('Create order request:', JSON.stringify(event, null, 2));
      
      // Validate authentication
      const authHeader = event.headers?.Authorization || event.headers?.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return this.errorResponse('Authorization token required', 401);
      }
      
      const token = authHeader.split(' ')[1];
      const authResult = await this.authService.validateToken(token);
      
      if (!authResult.valid) {
        return this.errorResponse('Invalid or expired token', 401);
      }
      
      // Parse request body
      const requestBody = JSON.parse(event.body || '{}');
      console.log('Request body:', requestBody);
      
      // Validate required fields
      const { amount, currency = 'INR', receipt, notes = {} } = requestBody;
      
      if (!amount || amount <= 0) {
        return this.errorResponse('Amount is required and must be greater than 0', 400);
      }
      
      if (!receipt) {
        return this.errorResponse('Receipt is required', 400);
      }
      
      // Create Razorpay order
      const orderOptions = {
        amount: parseInt(amount), // Amount in paise
        currency: currency,
        receipt: receipt,
        notes: {
          ...notes,
          user_id: authResult.userId || 'test_user',
          created_by: authResult.username || 'test'
        }
      };
      
      console.log('Creating Razorpay order with options:', orderOptions);
      
      // Create actual Razorpay order
      let razorpayOrder;
      try {
        razorpayOrder = await this.razorpay.orders.create(orderOptions);
        console.log('Razorpay order created:', razorpayOrder);
      } catch (razorpayError) {
        console.error('Razorpay API error:', razorpayError);
        return this.errorResponse(`Failed to create order: ${razorpayError.message}`, 500);
      }
      
      // Save transaction to DynamoDB
      const transactionId = uuidv4();
      const transaction = {
        transactionId: transactionId,  // Primary key
        razorpay_order_id: razorpayOrder.id,
        userId: authResult.userId || 'test_user',  // GSI key for querying by user
        username: authResult.username || 'test',
        amount: parseInt(amount),
        currency: currency,
        receipt: receipt,
        status: 'created',
        notes: orderOptions.notes,
        createdAt: new Date().toISOString(),  // GSI range key for sorting
        updatedAt: new Date().toISOString()
      };
      
      console.log('Saving transaction to DynamoDB:', transaction);
      
      // Save to DynamoDB (with error handling)
      try {
        await this.dynamodb.put({
          TableName: this.tableName,
          Item: transaction
        }).promise();
        
        console.log('Transaction saved successfully');
      } catch (dynamoError) {
        console.error('DynamoDB error:', dynamoError);
        // Continue even if DynamoDB fails (for testing)
      }
      
      return this.successResponse({
        message: 'Order created successfully',
        order: {
          id: razorpayOrder.id,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          receipt: razorpayOrder.receipt,
          status: razorpayOrder.status,
          created_at: razorpayOrder.created_at
        },
        transaction_id: transactionId
      });
      
    } catch (error) {
      console.error('Create order error:', error);
      return this.errorResponse(`Order creation failed: ${error.message}`, 500);
    }
  }

  // Mock Razorpay order for testing
  async createMockRazorpayOrder(options) {
    // Simulate Razorpay response for testing
    return {
      id: `order_${Date.now()}${Math.random().toString(36).substr(2, 9)}`,
      entity: 'order',
      amount: options.amount,
      amount_paid: 0,
      amount_due: options.amount,
      currency: options.currency,
      receipt: options.receipt,
      status: 'created',
      attempts: 0,
      notes: options.notes,
      created_at: Math.floor(Date.now() / 1000)
    };
  }

  // Helper methods
  successResponse(data) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
      },
      body: JSON.stringify({
        success: true,
        data: data
      })
    };
  }

  errorResponse(message, statusCode = 400) {
    return {
      statusCode: statusCode,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
      },
      body: JSON.stringify({
        success: false,
        error: message
      })
    };
  }

  // Verify payment
  async verifyPayment(event) {
    try {
      // Validate authentication using same pattern as createOrder
      const authHeader = event.headers?.Authorization || event.headers?.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return this.errorResponse('Authorization token required', 401);
      }
      
      const token = authHeader.split(' ')[1];
      const authResult = await this.authService.validateToken(token);
      
      if (!authResult.valid) {
        return this.errorResponse('Invalid or expired token', 401);
      }

      const requestBody = JSON.parse(event.body);
      
      const validation = validateVerifyPayment(requestBody);
      if (!validation.isValid) {
        return validationErrorResponse(validation.errors);
      }

      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = requestBody;

      // Verify signature
      const isAuthentic = this.paymentService.verifyPaymentSignature(
        razorpay_order_id, 
        razorpay_payment_id, 
        razorpay_signature
      );

      if (isAuthentic) {
        // Update transaction in DynamoDB directly
        try {
          const updateParams = {
            TableName: this.tableName,
            Key: { razorpay_order_id: razorpay_order_id },
            UpdateExpression: 'SET #status = :status, razorpay_payment_id = :paymentId, razorpay_signature = :signature, completedAt = :completedAt, updatedAt = :updatedAt',
            ExpressionAttributeNames: {
              '#status': 'status'
            },
            ExpressionAttributeValues: {
              ':status': 'completed',
              ':paymentId': razorpay_payment_id,
              ':signature': razorpay_signature,
              ':completedAt': new Date().toISOString(),
              ':updatedAt': new Date().toISOString()
            },
            ReturnValues: 'ALL_NEW'
          };

          // First try to find by razorpay_order_id
          const queryParams = {
            TableName: this.tableName,
            FilterExpression: 'razorpay_order_id = :orderId',
            ExpressionAttributeValues: {
              ':orderId': razorpay_order_id
            }
          };

          const queryResult = await this.dynamodb.scan(queryParams).promise();
          
          if (queryResult.Items && queryResult.Items.length > 0) {
            const transaction = queryResult.Items[0];
            
            // Update using transactionId as primary key
            const updateParams = {
              TableName: this.tableName,
              Key: { transactionId: transaction.transactionId },
              UpdateExpression: 'SET #status = :status, razorpay_payment_id = :paymentId, razorpay_signature = :signature, completedAt = :completedAt, updatedAt = :updatedAt',
              ExpressionAttributeNames: {
                '#status': 'status'
              },
              ExpressionAttributeValues: {
                ':status': 'completed',
                ':paymentId': razorpay_payment_id,
                ':signature': razorpay_signature,
                ':completedAt': new Date().toISOString(),
                ':updatedAt': new Date().toISOString()
              },
              ReturnValues: 'ALL_NEW'
            };

            const updateResult = await this.dynamodb.update(updateParams).promise();
            
            return this.successResponse({
              message: 'Payment verified successfully',
              paymentId: razorpay_payment_id,
              transaction: updateResult.Attributes
            });
          } else {
            return this.errorResponse('Transaction not found', 404);
          }

        } catch (dynamoError) {
          console.error('DynamoDB update error:', dynamoError);
          return this.errorResponse('Failed to update transaction', 500);
        }
      } else {
        // Update transaction as failed
        try {
          const queryParams = {
            TableName: this.tableName,
            FilterExpression: 'razorpay_order_id = :orderId',
            ExpressionAttributeValues: {
              ':orderId': razorpay_order_id
            }
          };

          const queryResult = await this.dynamodb.scan(queryParams).promise();
          
          if (queryResult.Items && queryResult.Items.length > 0) {
            const transaction = queryResult.Items[0];
            
            const updateParams = {
              TableName: this.tableName,
              Key: { transactionId: transaction.transactionId },
              UpdateExpression: 'SET #status = :status, failedAt = :failedAt, updatedAt = :updatedAt',
              ExpressionAttributeNames: {
                '#status': 'status'
              },
              ExpressionAttributeValues: {
                ':status': 'failed',
                ':failedAt': new Date().toISOString(),
                ':updatedAt': new Date().toISOString()
              }
            };

            await this.dynamodb.update(updateParams).promise();
          }
        } catch (dynamoError) {
          console.error('DynamoDB failed update error:', dynamoError);
        }

        return this.errorResponse('Payment verification failed', 400);
      }
    } catch (error) {
      console.error('Verify payment error:', error);
      return this.errorResponse('Payment verification failed', 500);
    }
  }

  // Get payment details
  async getPaymentDetails(event) {
    try {
      const user = await this.authMiddleware.requireAuth(event);
      const paymentId = event.pathParameters?.paymentId;
      
      if (!paymentId) {
        return errorResponse('Payment ID is required', 400);
      }

      // Get payment from Razorpay
      const paymentResult = await this.paymentService.getPaymentDetails(paymentId);
      if (!paymentResult.success) {
        return errorResponse(paymentResult.error, 500);
      }

      // Get transaction from database
      const transaction = await this.transactionRepo.findByPaymentId(paymentId);

      // Check if user owns this transaction
      if (transaction && transaction.userId !== user.userId) {
        return errorResponse('Access denied', 403);
      }

      return successResponse({
        payment: paymentResult.payment,
        transaction,
      });
    } catch (error) {
      console.error('Get payment details error:', error);
      if (error.message.startsWith('{')) {
        return JSON.parse(error.message);
      }
      return errorResponse('Failed to fetch payment details', 500);
    }
  }

  // Get user transactions using UserIdIndex GSI
  async getUserTransactions(event) {
    try {
      // Validate authentication
      const authHeader = event.headers?.Authorization || event.headers?.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return this.errorResponse('Authorization token required', 401);
      }
      
      const token = authHeader.split(' ')[1];
      const authResult = await this.authService.validateToken(token);
      
      if (!authResult.valid) {
        return this.errorResponse('Invalid or expired token', 401);
      }

      const queryParams = event.queryStringParameters || {};
      const { status, limit = 20, lastEvaluatedKey } = queryParams;
      
      // Build query parameters for UserIdIndex GSI
      const queryParams_db = {
        TableName: this.tableName,
        IndexName: 'UserIdIndex',
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: {
          ':userId': authResult.userId
        },
        ScanIndexForward: false, // Sort by createdAt in descending order (newest first)
        Limit: parseInt(limit)
      };

      // Add status filter if provided
      if (status) {
        queryParams_db.FilterExpression = '#status = :status';
        queryParams_db.ExpressionAttributeNames = { '#status': 'status' };
        queryParams_db.ExpressionAttributeValues[':status'] = status;
      }

      // Add pagination if provided
      if (lastEvaluatedKey) {
        queryParams_db.ExclusiveStartKey = JSON.parse(decodeURIComponent(lastEvaluatedKey));
      }

      console.log('Querying transactions for userId:', authResult.userId);
      
      try {
        const result = await this.dynamodb.query(queryParams_db).promise();
        
        return this.successResponse({
          transactions: result.Items,
          count: result.Count,
          lastEvaluatedKey: result.LastEvaluatedKey ? encodeURIComponent(JSON.stringify(result.LastEvaluatedKey)) : null,
          hasMore: !!result.LastEvaluatedKey
        });
      } catch (dynamoError) {
        console.error('DynamoDB query error:', dynamoError);
        return this.errorResponse('Failed to fetch transactions from database', 500);
      }

    } catch (error) {
      console.error('Get user transactions error:', error);
      return this.errorResponse('Failed to fetch transactions', 500);
    }
  }

  // Get all transactions (admin only)
  async getAllTransactions(event) {
    try {
      // Note: Add proper admin authentication here
      const queryParams = event.queryStringParameters || {};
      const { status, limit = 50, offset = 0 } = queryParams;
      
      const filters = status ? { status } : {};
      const transactions = await this.transactionRepo.findAll(filters);

      // Simple pagination
      const startIndex = parseInt(offset);
      const endIndex = startIndex + parseInt(limit);
      const paginatedTransactions = transactions.slice(startIndex, endIndex);

      return successResponse({
        transactions: paginatedTransactions,
        pagination: {
          total: transactions.length,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: endIndex < transactions.length
        }
      });
    } catch (error) {
      console.error('Get all transactions error:', error);
      return errorResponse('Failed to fetch transactions', 500);
    }
  }

  // Handle webhook
  async handleWebhook(event) {
    try {
      const signature = event.headers['x-razorpay-signature'] || event.headers['X-Razorpay-Signature'];
      
      const isValidSignature = this.paymentService.verifyWebhookSignature(event.body, signature);
      
      if (!isValidSignature) {
        return errorResponse('Invalid signature', 400);
      }

      const { event: webhookEvent, payload } = JSON.parse(event.body);
      
      // Handle different webhook events
      switch (webhookEvent) {
        case 'payment.captured':
          await this.transactionRepo.update(
            { paymentId: payload.payment.entity.id },
            { status: 'captured', capturedAt: new Date().toISOString() }
          );
          break;
        case 'payment.failed':
          await this.transactionRepo.update(
            { paymentId: payload.payment.entity.id },
            { status: 'failed', failedAt: new Date().toISOString() }
          );
          break;
        case 'order.paid':
          await this.transactionRepo.update(
            { orderId: payload.order.entity.id },
            { status: 'paid', paidAt: new Date().toISOString() }
          );
          break;
        default:
          console.log('Unhandled webhook event:', webhookEvent);
      }

      return successResponse({ status: 'ok' });
    } catch (error) {
      console.error('Webhook error:', error);
      return errorResponse('Webhook processing failed', 500);
    }
  }

  // Refund payment
  async refundPayment(event) {
    try {
      const user = await this.authMiddleware.requireAuth(event);
      const paymentId = event.pathParameters?.paymentId;
      const requestBody = JSON.parse(event.body || '{}');
      
      if (!paymentId) {
        return errorResponse('Payment ID is required', 400);
      }

      const validation = validateRefund(requestBody);
      if (!validation.isValid) {
        return validationErrorResponse(validation.errors);
      }

      // Check if user owns this transaction
      const transaction = await this.transactionRepo.findByPaymentId(paymentId);
      if (!transaction || transaction.userId !== user.userId) {
        return errorResponse('Access denied', 403);
      }

      // Process refund
      const refundResult = await this.paymentService.refundPayment(paymentId, requestBody);
      
      if (!refundResult.success) {
        return errorResponse(refundResult.error, 500);
      }

      // Update transaction
      const updatedTransaction = await this.transactionRepo.update(
        { paymentId },
        { 
          status: 'refunded', 
          refundId: refundResult.refund.id,
          refundedAt: new Date().toISOString(),
          refundAmount: requestBody.amount 
        }
      );

      return successResponse({
        refund: refundResult.refund,
        transaction: updatedTransaction
      });
    } catch (error) {
      console.error('Refund error:', error);
      if (error.message.startsWith('{')) {
        return JSON.parse(error.message);
      }
      return errorResponse('Refund failed', 500);
    }
  }
}

module.exports = PaymentController;
