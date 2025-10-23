// create-dynamodb-table.js - Script to create DynamoDB tables
const AWS = require('aws-sdk');

const dynamodb = new AWS.DynamoDB({
  region: process.env.AWS_REGION || 'ap-south-1'
});

const tables = [
  {
    TableName: 'menu_details',
    KeySchema: [
      { AttributeName: 'username', KeyType: 'HASH' },
      { AttributeName: 'menu_id', KeyType: 'RANGE' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'username', AttributeType: 'S' },
      { AttributeName: 'menu_id', AttributeType: 'S' },
      { AttributeName: 'vendor_name', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'VendorIndex',
        KeySchema: [
          { AttributeName: 'vendor_name', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },
  {
    TableName: 'rfid-transactions',
    KeySchema: [
      { AttributeName: 'transactionId', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'transactionId', AttributeType: 'S' },
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'createdAt', AttributeType: 'S' },
      { AttributeName: 'razorpay_order_id', AttributeType: 'S' },
      { AttributeName: 'paymentId', AttributeType: 'S' }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'UserIdIndex',
        KeySchema: [
          { AttributeName: 'userId', KeyType: 'HASH' },
          { AttributeName: 'createdAt', KeyType: 'RANGE' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'PaymentIdIndex',
        KeySchema: [
          { AttributeName: 'paymentId', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      },
      {
        IndexName: 'OrderIdIndex',
        KeySchema: [
          { AttributeName: 'razorpay_order_id', KeyType: 'HASH' }
        ],
        Projection: { ProjectionType: 'ALL' }
      }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  },
  {
    TableName: 'hive-flutter-sync-transactions',
    KeySchema: [
      { AttributeName: 'transaction_id', KeyType: 'HASH' }
    ],
    AttributeDefinitions: [
      { AttributeName: 'transaction_id', AttributeType: 'S' }
    ],
    BillingMode: 'PAY_PER_REQUEST'
  }
];

async function createTables() {
  console.log('Creating DynamoDB tables...');
  
  for (const table of tables) {
    try {
      console.log(`Creating table: ${table.TableName}`);
      await dynamodb.createTable(table).promise();
      console.log(`✅ Table ${table.TableName} created successfully`);
    } catch (error) {
      if (error.code === 'ResourceInUseException') {
        console.log(`⚠️  Table ${table.TableName} already exists`);
      } else {
        console.error(`❌ Error creating table ${table.TableName}:`, error.message);
      }
    }
  }
  
  console.log('Table creation process completed!');
}

createTables().catch(console.error);
