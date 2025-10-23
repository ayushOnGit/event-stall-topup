// build-script.js - Node.js build script for Lambda deployment
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('Building Lambda deployment package...');

// Create deployment directory
const deploymentDir = 'lambda-deployment';
if (fs.existsSync(deploymentDir)) {
  fs.rmSync(deploymentDir, { recursive: true });
}
fs.mkdirSync(deploymentDir);

// Copy source files
const filesToCopy = [
  'controllers',
  'services', 
  'repositories',
  'middleware',
  'utils',
  'index.js',
  'package.json'
];

filesToCopy.forEach(file => {
  const srcPath = file;
  const destPath = path.join(deploymentDir, file);
  
  if (fs.statSync(srcPath).isDirectory()) {
    fs.cpSync(srcPath, destPath, { recursive: true });
  } else {
    fs.copyFileSync(srcPath, destPath);
  }
});

// Install production dependencies
console.log('Installing production dependencies...');
process.chdir(deploymentDir);
execSync('npm install --production', { stdio: 'inherit' });
process.chdir('..');

// Create deployment zip
console.log('Creating deployment package...');
execSync('zip -r lambda-deployment.zip lambda-deployment/', { stdio: 'inherit' });

// Clean up
fs.rmSync(deploymentDir, { recursive: true });

console.log('Build complete! lambda-deployment.zip is ready for deployment.');
