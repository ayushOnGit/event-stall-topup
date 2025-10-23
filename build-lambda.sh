#!/bin/bash
# build-lambda.sh - Build script for Lambda deployment

echo "Building Lambda deployment package..."

# Create deployment directory
mkdir -p lambda-deployment

# Copy source files
cp -r controllers lambda-deployment/
cp -r services lambda-deployment/
cp -r repositories lambda-deployment/
cp -r middleware lambda-deployment/
cp -r utils lambda-deployment/
cp index.js lambda-deployment/
cp package.json lambda-deployment/

# Install production dependencies
cd lambda-deployment
npm install --production

# Create deployment zip
cd ..
zip -r lambda-deployment.zip lambda-deployment/

# Clean up
rm -rf lambda-deployment

echo "Build complete! lambda-deployment.zip is ready for deployment."
