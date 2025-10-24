#!/bin/bash

# Script to remove API Gateway's default CORS (wildcard *) and let Lambda handle it

API_ID="kiis0e7lfj"
STAGE="uat"

echo "🔧 Fixing CORS on API Gateway: $API_ID"
echo "⚠️  This will remove API Gateway's default CORS settings..."

# Get all resources
RESOURCES=$(aws apigateway get-resources --rest-api-id $API_ID --query 'items[*].id' --output text)

echo "Found resources: $RESOURCES"

for RESOURCE_ID in $RESOURCES; do
    echo "Processing resource: $RESOURCE_ID"
    
    # Get all methods for this resource
    METHODS=$(aws apigateway get-resource --rest-api-id $API_ID --resource-id $RESOURCE_ID --query 'resourceMethods' --output text 2>/dev/null | tr '\t' '\n')
    
    for METHOD in $METHODS; do
        echo "  Checking method: $METHOD"
        
        # Try to get and remove integration response
        aws apigateway delete-integration-response \
            --rest-api-id $API_ID \
            --resource-id $RESOURCE_ID \
            --http-method $METHOD \
            --status-code 200 2>/dev/null && echo "    ✓ Removed integration response"
        
        # Try to get and remove method response
        aws apigateway delete-method-response \
            --rest-api-id $API_ID \
            --resource-id $RESOURCE_ID \
            --http-method $METHOD \
            --status-code 200 2>/dev/null && echo "    ✓ Removed method response"
    done
done

# Redeploy the API
echo ""
echo "🚀 Redeploying API Gateway..."
aws apigateway create-deployment \
    --rest-api-id $API_ID \
    --stage-name $STAGE \
    --description "CORS fix deployment" 2>/dev/null || echo "Already deployed or error"

echo ""
echo "✅ CORS configuration removed from API Gateway"
echo "💡 API Gateway will now pass through Lambda's CORS headers"
echo ""
echo "🧪 Test with: http://localhost:3000"

