# 🚀 AWS Lambda Deployment Guide

## Prerequisites

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured
3. **Node.js** (v18.x recommended)
4. **Razorpay Account** with API keys
5. **AWS Cognito User Pool** set up

## Step 1: Set Up AWS CLI

### Install AWS CLI
```bash
# macOS
brew install awscli

# Windows
# Download from: https://aws.amazon.com/cli/

# Linux
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

### Configure AWS CLI
```bash
aws configure
# Enter your:
# - AWS Access Key ID
# - AWS Secret Access Key  
# - Default region (ap-south-1)
# - Default output format (json)
```

### Verify Configuration
```bash
aws sts get-caller-identity
```

## Step 2: Set Up Environment Variables

1. Copy the environment template:
```bash
cp env.example .env
```

2. Edit `.env` with your actual values:
```bash
# AWS Configuration
AWS_REGION=ap-south-1

# Cognito Configuration (get from AWS Console)
COGNITO_USER_POOL_ID=ap-south-1_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_CLIENT_SECRET=your_secret_here

# Razorpay Configuration (get from Razorpay Dashboard)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

# DynamoDB Table Names
DYNAMODB_TABLE_NAME=rfid-transactions
DYNAMODB_SYNC_TABLE_NAME=hive-flutter-sync-transactions
```

## Step 3: Create DynamoDB Tables

### Option A: Using CloudFormation (Recommended)
```bash
aws cloudformation deploy \
  --template-file dynamodb-cloudformation.yaml \
  --stack-name pinelabs-services-stack \
  --capabilities CAPABILITY_NAMED_IAM
```

### Option B: Using Node.js Script
```bash
npm run setup-db
```

### Option C: Manual Creation
```bash
# Create tables manually using AWS Console or CLI
aws dynamodb create-table --table-name menu_details --cli-input-json file://menu-table.json
aws dynamodb create-table --table-name rfid-transactions --cli-input-json file://transactions-table.json
aws dynamodb create-table --table-name hive-flutter-sync-transactions --cli-input-json file://sync-table.json
```

## Step 4: Build and Deploy Lambda Function

### Build the Deployment Package
```bash
# Using npm script (recommended)
npm run build

# Or manually:
chmod +x build-lambda.sh
./build-lambda.sh

# For Windows:
build-lambda.bat
```

### Create Lambda Function (First Time)
```bash
aws lambda create-function \
  --function-name PinelabsServicesHandler \
  --runtime nodejs18.x \
  --role arn:aws:iam::YOUR_ACCOUNT_ID:role/lambda-execution-role \
  --handler index.handler \
  --zip-file fileb://lambda-deployment.zip \
  --memory-size 512 \
  --timeout 30 \
  --environment Variables='{
    "AWS_REGION":"ap-south-1",
    "COGNITO_USER_POOL_ID":"ap-south-1_xxxxxxxxx",
    "COGNITO_CLIENT_ID":"xxxxxxxxxxxxxxxxxxxxxxxxxx",
    "RAZORPAY_KEY_ID":"rzp_test_xxxxxxxxxxxxx",
    "RAZORPAY_KEY_SECRET":"your_secret",
    "DYNAMODB_TABLE_NAME":"rfid-transactions"
  }'
```

### Update Existing Lambda Function
```bash
npm run deploy
```

## Step 5: Set Up API Gateway

### Create API Gateway
```bash
aws apigateway create-rest-api \
  --name pinelabs-services-api \
  --description "Pinelabs Services API"
```

### Create Resources and Methods
```bash
# Get API ID
API_ID=$(aws apigateway get-rest-apis --query 'items[?name==`pinelabs-services-api`].id' --output text)

# Create resources
aws apigateway create-resource --rest-api-id $API_ID --parent-id $(aws apigateway get-resources --rest-api-id $API_ID --query 'items[?path==`/`].id' --output text) --path-part login
aws apigateway create-resource --rest-api-id $API_ID --parent-id $(aws apigateway get-resources --rest-api-id $API_ID --query 'items[?path==`/`].id' --output text) --path-part menu
aws apigateway create-resource --rest-api-id $API_ID --parent-id $(aws apigateway get-resources --rest-api-id $API_ID --query 'items[?path==`/`].id' --output text) --path-part create-order
```

### Deploy API
```bash
aws apigateway create-deployment \
  --rest-api-id $API_ID \
  --stage-name prod
```

## Step 6: Configure Lambda Permissions

### Add API Gateway Permission
```bash
aws lambda add-permission \
  --function-name PinelabsServicesHandler \
  --statement-id apigateway-invoke \
  --action lambda:InvokeFunction \
  --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:ap-south-1:YOUR_ACCOUNT_ID:$API_ID/*/*"
```

### Add DynamoDB Permissions
```bash
# Create IAM policy for DynamoDB access
aws iam create-policy \
  --policy-name PinelabsServicesDynamoDBPolicy \
  --policy-document file://dynamodb-policy.json

# Attach policy to Lambda execution role
aws iam attach-role-policy \
  --role-name lambda-execution-role \
  --policy-arn arn:aws:iam::YOUR_ACCOUNT_ID:policy/PinelabsServicesDynamoDBPolicy
```

## Step 7: Test Deployment

### Test Lambda Function Directly
```bash
aws lambda invoke \
  --function-name PinelabsServicesHandler \
  --payload '{"httpMethod":"GET","path":"/menu","headers":{"Authorization":"Bearer your_token"}}' \
  response.json

cat response.json
```

### Test API Gateway
```bash
# Get API Gateway URL
API_URL="https://$API_ID.execute-api.ap-south-1.amazonaws.com/prod"

# Test endpoints
curl -X POST "$API_URL/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}'

curl -X GET "$API_URL/menu" \
  -H "Authorization: Bearer your_token"
```

## Step 8: Monitoring and Logs

### View Lambda Logs
```bash
aws logs describe-log-groups --log-group-name-prefix /aws/lambda/PinelabsServicesHandler
aws logs tail /aws/lambda/PinelabsServicesHandler --follow
```

### Monitor Performance
- Check AWS CloudWatch for metrics
- Set up CloudWatch alarms for errors
- Monitor DynamoDB performance

## Troubleshooting

### Common Issues

1. **Permission Denied**
   - Check IAM roles and policies
   - Verify Lambda execution role has DynamoDB access

2. **Cold Start Issues**
   - Increase memory allocation
   - Use provisioned concurrency for production

3. **Timeout Errors**
   - Increase Lambda timeout
   - Optimize database queries
   - Use connection pooling

4. **CORS Issues**
   - Verify CORS headers in response
   - Check API Gateway CORS configuration

### Debug Commands
```bash
# Check Lambda function configuration
aws lambda get-function --function-name PinelabsServicesHandler

# Check API Gateway configuration
aws apigateway get-rest-api --rest-api-id $API_ID

# Check DynamoDB tables
aws dynamodb describe-table --table-name menu_details
```

## Production Considerations

1. **Security**
   - Use AWS Secrets Manager for sensitive data
   - Enable VPC for Lambda if needed
   - Use API Gateway throttling

2. **Performance**
   - Enable DynamoDB auto-scaling
   - Use Lambda provisioned concurrency
   - Implement caching strategies

3. **Monitoring**
   - Set up CloudWatch alarms
   - Use AWS X-Ray for tracing
   - Implement structured logging

4. **Cost Optimization**
   - Use DynamoDB on-demand billing
   - Optimize Lambda memory allocation
   - Monitor API Gateway usage

## Next Steps

1. Set up CI/CD pipeline
2. Implement automated testing
3. Add monitoring and alerting
4. Set up backup and disaster recovery
5. Implement security best practices
