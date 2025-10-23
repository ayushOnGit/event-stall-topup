// repositories/TransactionRepository.js
const AWS = require('aws-sdk');

class TransactionRepository {
  constructor() {
    this.dynamodb = new AWS.DynamoDB.DocumentClient();
    this.tableName = process.env.TRANSACTIONS_TABLE || 'rfid-transactions';
  }

  async create(transactionData) {
    const item = {
      transactionId: transactionData.transactionId || `txn_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      orderId: transactionData.orderId,
      userId: transactionData.userId,
      amount: transactionData.amount,
      currency: transactionData.currency,
      receipt: transactionData.receipt,
      status: transactionData.status,
      notes: transactionData.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...transactionData
    };

    await this.dynamodb.put({
      TableName: this.tableName,
      Item: item
    }).promise();

    return item;
  }

  async update(query, updateData) {
    const updateExpression = [];
    const expressionAttributeNames = {};
    const expressionAttributeValues = {};

    Object.keys(updateData).forEach(key => {
      updateExpression.push(`#${key} = :${key}`);
      expressionAttributeNames[`#${key}`] = key;
      expressionAttributeValues[`:${key}`] = updateData[key];
    });

    // Add updatedAt
    updateExpression.push('#updatedAt = :updatedAt');
    expressionAttributeNames['#updatedAt'] = 'updatedAt';
    expressionAttributeValues[':updatedAt'] = new Date().toISOString();

    const params = {
      TableName: this.tableName,
      Key: query,
      UpdateExpression: `SET ${updateExpression.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    };

    const result = await this.dynamodb.update(params).promise();
    return result.Attributes;
  }

  async findById(transactionId) {
    const params = {
      TableName: this.tableName,
      Key: { transactionId }
    };

    const result = await this.dynamodb.get(params).promise();
    return result.Item || null;
  }

  async findByOrderId(orderId) {
    const params = {
      TableName: this.tableName,
      Key: { orderId }
    };

    const result = await this.dynamodb.get(params).promise();
    return result.Item || null;
  }

  async findByPaymentId(paymentId) {
    const params = {
      TableName: this.tableName,
      IndexName: 'PaymentIdIndex', // GSI on paymentId
      KeyConditionExpression: 'paymentId = :paymentId',
      ExpressionAttributeValues: {
        ':paymentId': paymentId
      }
    };

    const result = await this.dynamodb.query(params).promise();
    return result.Items?.[0] || null;
  }

  async findByUserId(userId, filters = {}) {
    const params = {
      TableName: this.tableName,
      IndexName: 'UserIdIndex', // GSI on userId
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      }
    };

    if (filters.status) {
      params.FilterExpression = '#status = :status';
      params.ExpressionAttributeNames = { '#status': 'status' };
      params.ExpressionAttributeValues[':status'] = filters.status;
    }

    const result = await this.dynamodb.query(params).promise();
    return result.Items || [];
  }

  async findAll(filters = {}) {
    const params = {
      TableName: this.tableName
    };

    if (filters.status) {
      params.FilterExpression = '#status = :status';
      params.ExpressionAttributeNames = { '#status': 'status' };
      params.ExpressionAttributeValues = { ':status': filters.status };
    }

    const result = await this.dynamodb.scan(params).promise();
    return result.Items || [];
  }

  async findByDateRange(startDate, endDate, userId = null) {
    const params = {
      TableName: this.tableName,
      FilterExpression: 'createdAt BETWEEN :startDate AND :endDate',
      ExpressionAttributeValues: {
        ':startDate': startDate,
        ':endDate': endDate
      }
    };

    if (userId) {
      params.FilterExpression += ' AND userId = :userId';
      params.ExpressionAttributeValues[':userId'] = userId;
    }

    const result = await this.dynamodb.scan(params).promise();
    return result.Items || [];
  }
}

module.exports = TransactionRepository;
