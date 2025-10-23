// repositories/MenuRepository.js
const AWS = require('aws-sdk');

class MenuRepository {
  constructor() {
    this.dynamodb = new AWS.DynamoDB.DocumentClient({
      region: process.env.AWS_REGION || 'ap-south-1'
    });
    
    this.tableName = 'menu_details';
    this.gsiName = 'VendorIndex';
  }

  async create(menuItem) {
    try {
      const params = {
        TableName: this.tableName,
        Item: menuItem,
        ConditionExpression: 'attribute_not_exists(menu_id)'
      };

      const result = await this.dynamodb.put(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.create error:', error);
      throw error;
    }
  }

  async findByUsername(username) {
    try {
      const params = {
        TableName: this.tableName,
        KeyConditionExpression: 'username = :username',
        ExpressionAttributeValues: {
          ':username': username
        },
        ProjectionExpression: 'food, price'
      };

      const result = await this.dynamodb.query(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.findByUsername error:', error);
      throw error;
    }
  }

  async findByUsernameAndFilters(username, filters) {
    try {
      const params = {
        TableName: this.tableName,
        KeyConditionExpression: 'username = :username',
        FilterExpression: 'food = :food AND vendor_name = :vendor_name',
        ExpressionAttributeValues: {
          ':username': username,
          ':food': filters.food,
          ':vendor_name': filters.vendor_name
        }
      };

      const result = await this.dynamodb.query(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.findByUsernameAndFilters error:', error);
      throw error;
    }
  }

  async findByUsernameAllFields(username) {
    try {
      const params = {
        TableName: this.tableName,
        KeyConditionExpression: 'username = :username',
        ExpressionAttributeValues: {
          ':username': username
        }
      };

      const result = await this.dynamodb.query(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.findByUsernameAllFields error:', error);
      throw error;
    }
  }

  async delete(username, menuId) {
    try {
      const params = {
        TableName: this.tableName,
        Key: {
          username: username,
          menu_id: menuId
        },
        ConditionExpression: 'attribute_exists(menu_id)',
        ReturnValues: 'ALL_OLD'
      };

      const result = await this.dynamodb.delete(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.delete error:', error);
      throw error;
    }
  }

  async findByVendor(vendorName) {
    try {
      const params = {
        TableName: this.tableName,
        IndexName: this.gsiName,
        KeyConditionExpression: 'vendor_name = :vendor_name',
        ExpressionAttributeValues: {
          ':vendor_name': vendorName
        }
      };

      const result = await this.dynamodb.query(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.findByVendor error:', error);
      throw error;
    }
  }

  async update(username, menuId, updateData) {
    try {
      const updateExpression = [];
      const expressionAttributeNames = {};
      const expressionAttributeValues = {};

      Object.keys(updateData).forEach(key => {
        updateExpression.push(`#${key} = :${key}`);
        expressionAttributeNames[`#${key}`] = key;
        expressionAttributeValues[`:${key}`] = updateData[key];
      });

      // Add updated_at
      updateExpression.push('#updated_at = :updated_at');
      expressionAttributeNames['#updated_at'] = 'updated_at';
      expressionAttributeValues[':updated_at'] = new Date().toISOString();

      const params = {
        TableName: this.tableName,
        Key: {
          username: username,
          menu_id: menuId
        },
        UpdateExpression: `SET ${updateExpression.join(', ')}`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW'
      };

      const result = await this.dynamodb.update(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.update error:', error);
      throw error;
    }
  }

  async scan(filters = {}) {
    try {
      const params = {
        TableName: this.tableName
      };

      if (Object.keys(filters).length > 0) {
        const filterExpressions = [];
        const expressionAttributeNames = {};
        const expressionAttributeValues = {};

        Object.keys(filters).forEach((key, index) => {
          filterExpressions.push(`#${key} = :${key}`);
          expressionAttributeNames[`#${key}`] = key;
          expressionAttributeValues[`:${key}`] = filters[key];
        });

        params.FilterExpression = filterExpressions.join(' AND ');
        params.ExpressionAttributeNames = expressionAttributeNames;
        params.ExpressionAttributeValues = expressionAttributeValues;
      }

      const result = await this.dynamodb.scan(params).promise();
      return result;
    } catch (error) {
      console.error('MenuRepository.scan error:', error);
      throw error;
    }
  }
}

module.exports = MenuRepository;
