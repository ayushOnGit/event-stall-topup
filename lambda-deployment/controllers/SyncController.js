const AWS = require('aws-sdk');
const { successResponse, errorResponse } = require('../utils/response');
const AuthMiddleware = require('../middleware/auth');

const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || 'ap-south-1'
});

const TABLE_NAME = process.env.DYNAMODB_SYNC_TABLE_NAME || 'hive-flutter-sync-transactions';
const TOPUP_TABLE_NAME = process.env.DYNAMODB_TOPUP_TABLE_NAME || 'hive-flutter-sync-topups';
const USER_EVENTS_TABLE = 'user-events';
const authMiddleware = new AuthMiddleware();

class SyncController {
  // Helper method to get user's eventId
  async getUserEventId(username) {
    try {
      const result = await dynamodb.get({
        TableName: USER_EVENTS_TABLE,
        Key: { userId: username }
      }).promise();
      
      return result.Item?.eventId || null;
    } catch (error) {
      console.error('Error fetching user eventId:', error);
      return null;
    }
  }

  // Batch sync endpoint: expects a list of transaction objects with nested items
  async batchSync(event) {
    try {
      // Authenticate user and get username from token
      const authResult = await authMiddleware.requireAuth(event);
      const username = authResult.username;
      
      // Get user's eventId automatically
      const eventId = await this.getUserEventId(username);
      if (!eventId) {
        return errorResponse('User not assigned to any event', 400);
      }

      const body = JSON.parse(event.body || '{}');
      const { transactions, vendorUsername, deviceId, totalTransactions } = body;
      
      if (!Array.isArray(transactions) || transactions.length === 0) {
        return errorResponse('No transactions to sync', 400);
      }

      let syncedCount = 0;
      let failedCount = 0;
      const failedTransactionIds = [];
      const errors = [];

      // Process each transaction
      for (const txn of transactions) {
        try {
          // Create transaction record with auto-assigned eventId
          const transactionItem = {
            transaction_id: txn.id, // Map id to transaction_id for DynamoDB primary key
            eventId: eventId, // Auto-assigned from user's event
            username: username, // Auto-assigned from authenticated user
            id: txn.id,
            cardUID: txn.cardUID,
            totalAmount: Number(txn.totalAmount),
            timestamp: txn.timestamp,
            vendorUsername: txn.vendorUsername || vendorUsername,
            deviceId: txn.deviceId || deviceId,
            isSynced: txn.isSynced || false,
            syncedAt: txn.syncedAt || new Date().toISOString(),
            billingRefNo: txn.billingRefNo,
            approvalCode: txn.approvalCode,
            cardBalanceAfter: Number(txn.cardBalanceAfter),
            items: txn.items || []
          };

          // Save transaction to DynamoDB
          await dynamodb.put({
            TableName: TABLE_NAME,
            Item: transactionItem
          }).promise();

          syncedCount++;
        } catch (txnError) {
          console.error(`Error syncing transaction ${txn.id}:`, txnError);
          failedCount++;
          failedTransactionIds.push(txn.id);
          errors.push({
            transactionId: txn.id,
            error: txnError.message
          });
        }
      }

      // Return response based on results
      const response = {
        success: failedCount === 0,
        message: `${syncedCount} transactions synced successfully`,
        syncedCount,
        failedCount,
        failedTransactionIds: failedCount > 0 ? failedTransactionIds : null,
        errors: failedCount > 0 ? errors : null,
        eventId: eventId, // Include eventId in response for confirmation
        username: username // Include username in response for confirmation
      };

      return successResponse(response);
    } catch (error) {
      console.error('Batch sync error:', error);
      return errorResponse('Failed to sync transactions', 500);
    }
  }

  // Topup batch sync endpoint: expects a list of topup transaction objects
  async topupBatchSync(event) {
    try {
      // Authenticate user and get username from token
      const authResult = await authMiddleware.requireAuth(event);
      const username = authResult.username;
      
      // Get user's eventId automatically
      const eventId = await this.getUserEventId(username);
      if (!eventId) {
        return errorResponse('User not assigned to any event', 400);
      }

      const body = JSON.parse(event.body || '{}');
      const { transactions, operatorUsername, deviceId, totalTransactions } = body;
      
      if (!Array.isArray(transactions) || transactions.length === 0) {
        return errorResponse('No transactions to sync', 400);
      }

      let syncedCount = 0;
      let failedCount = 0;
      const failedTransactionIds = [];
      const errors = {};

      // Process each transaction
      for (const txn of transactions) {
        try {
          // Create topup transaction record with auto-assigned eventId
          const topupItem = {
            transaction_id: txn.id, // Map id to transaction_id for DynamoDB primary key
            eventId: eventId, // Auto-assigned from user's event
            username: username, // Auto-assigned from authenticated user
            id: txn.id,
            cardUID: txn.cardUID,
            topUpAmount: Number(txn.topUpAmount),
            previousBalance: Number(txn.previousBalance),
            newBalance: Number(txn.newBalance),
            timestamp: txn.timestamp,
            operatorUsername: txn.operatorUsername || operatorUsername,
            deviceId: txn.deviceId || deviceId,
            isSynced: txn.isSynced || false,
            syncedAt: txn.syncedAt || new Date().toISOString(),
            billingRefNo: txn.billingRefNo,
            approvalCode: txn.approvalCode,
            paymentMethod: txn.paymentMethod,
            transactionRefNo: txn.transactionRefNo
          };

          // Save topup transaction to DynamoDB
          await dynamodb.put({
            TableName: TOPUP_TABLE_NAME,
            Item: topupItem
          }).promise();

          syncedCount++;
        } catch (txnError) {
          console.error(`Error syncing topup transaction ${txn.id}:`, txnError);
          failedCount++;
          failedTransactionIds.push(txn.id);
          errors[txn.id] = txnError.message;
        }
      }

      // Return response based on results
      const response = {
        success: failedCount === 0,
        message: failedCount === 0 
          ? `Successfully synced ${syncedCount} transactions`
          : `Partial sync completed`,
        syncedCount,
        failedCount,
        failedTransactionIds: failedCount > 0 ? failedTransactionIds : [],
        errors: failedCount > 0 ? errors : null,
        eventId: eventId, // Include eventId in response for confirmation
        username: username // Include username in response for confirmation
      };

      return successResponse(response);
    } catch (error) {
      console.error('Topup batch sync error:', error);
      return errorResponse('Failed to sync topup transactions', 500);
    }
  }
}

module.exports = SyncController;
