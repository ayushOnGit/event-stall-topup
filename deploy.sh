#!/bin/bash
# deploy.sh - Complete deployment script

set -e

echo "🚀 Starting Pinelabs Services Deployment..."

# Check if AWS CLI is configured
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo "❌ AWS CLI not configured. Please run 'aws configure' first."
    exit 1
fi

echo "✅ AWS CLI configured"

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp env.example .env
    echo "📝 Please edit .env file with your actual values before continuing."
    echo "Press Enter when ready to continue..."
    read
fi

echo "✅ Environment variables configured"

# Create DynamoDB tables
echo "📊 Creating DynamoDB tables..."
if command -v aws cloudformation &> /dev/null; then
    echo "Using CloudFormation to create tables..."
    aws cloudformation deploy \
        --template-file dynamodb-cloudformation.yaml \
        --stack-name pinelabs-services-stack \
        --capabilities CAPABILITY_NAMED_IAM
else
    echo "Using Node.js script to create tables..."
    npm run setup-db
fi

echo "✅ DynamoDB tables created"

# Build Lambda package
echo "📦 Building Lambda deployment package..."
npm run build

echo "✅ Lambda package built"

# Deploy Lambda function
echo "🔧 Deploying Lambda function..."
if aws lambda get-function --function-name PinelabsServicesHandler > /dev/null 2>&1; then
    echo "Updating existing Lambda function..."
    npm run deploy
else
    echo "Creating new Lambda function..."
    
    # Get account ID
    ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    
    # Create Lambda function
    aws lambda create-function \
        --function-name PinelabsServicesHandler \
        --runtime nodejs18.x \
        --role arn:aws:iam::${ACCOUNT_ID}:role/lambda-execution-role \
        --handler index.handler \
        --zip-file fileb://lambda-deployment.zip \
        --memory-size 512 \
        --timeout 30 \
        --environment Variables='{
            "AWS_REGION":"ap-south-1",
            "COGNITO_USER_POOL_ID":"'${COGNITO_USER_POOL_ID}'",
            "COGNITO_CLIENT_ID":"'${COGNITO_CLIENT_ID}'",
            "RAZORPAY_KEY_ID":"'${RAZORPAY_KEY_ID}'",
            "RAZORPAY_KEY_SECRET":"'${RAZORPAY_KEY_SECRET}'",
            "DYNAMODB_TABLE_NAME":"rfid-transactions"
        }'
fi

echo "✅ Lambda function deployed"

# Create API Gateway (simplified)
echo "🌐 Setting up API Gateway..."
API_ID=$(aws apigateway get-rest-apis --query 'items[?name==`pinelabs-services-api`].id' --output text 2>/dev/null || echo "")

if [ -z "$API_ID" ]; then
    echo "Creating new API Gateway..."
    API_ID=$(aws apigateway create-rest-api \
        --name pinelabs-services-api \
        --description "Pinelabs Services API" \
        --query 'id' --output text)
    
    echo "API Gateway created with ID: $API_ID"
else
    echo "API Gateway already exists with ID: $API_ID"
fi

echo "✅ API Gateway configured"

# Add Lambda permission for API Gateway
echo "🔐 Setting up permissions..."
aws lambda add-permission \
    --function-name PinelabsServicesHandler \
    --statement-id apigateway-invoke-$(date +%s) \
    --action lambda:InvokeFunction \
    --principal apigateway.amazonaws.com \
    --source-arn "arn:aws:execute-api:ap-south-1:${ACCOUNT_ID}:${API_ID}/*/*" \
    2>/dev/null || echo "Permission already exists"

echo "✅ Permissions configured"

# Deploy API Gateway
echo "🚀 Deploying API Gateway..."
aws apigateway create-deployment \
    --rest-api-id $API_ID \
    --stage-name prod \
    2>/dev/null || echo "Deployment already exists"

echo "✅ API Gateway deployed"

# Disable API Gateway's default CORS (which adds wildcard *)
echo "🔧 Removing API Gateway's default CORS settings..."
RESOURCE_ID=$(aws apigateway get-resources --rest-api-id $API_ID --query 'items[0].id' --output text)

# Get all methods and remove CORS
for METHOD in GET POST PUT DELETE OPTIONS; do
    aws apigateway delete-integration-response \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method $METHOD \
        --status-code 200 2>/dev/null || true
done

echo "✅ API Gateway CORS disabled (Lambda will handle CORS)"

# Display final information
echo ""
echo "🎉 Deployment completed successfully!"
echo ""
echo "📋 Deployment Summary:"
echo "  Lambda Function: PinelabsServicesHandler"
echo "  API Gateway ID: $API_ID"
echo "  API URL: https://${API_ID}.execute-api.ap-south-1.amazonaws.com/prod"
echo ""
echo "🔗 Available Endpoints:"
echo "  POST /login"
echo "  GET /menu"
echo "  POST /menu"
echo "  DELETE /menu"
echo "  POST /create-order"
echo "  POST /verify-payment"
echo "  GET /my-transactions"
echo "  POST /sync-batch"
echo ""
echo "📊 Next Steps:"
echo "  1. Test your API endpoints"
echo "  2. Set up monitoring in CloudWatch"
echo "  3. Configure custom domain (optional)"
echo "  4. Set up CI/CD pipeline"
echo ""
echo "Happy coding! 🚀"


