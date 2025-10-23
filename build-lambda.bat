@echo off
REM build-lambda.bat - Windows build script for Lambda deployment

echo Building Lambda deployment package...

REM Create deployment directory
if not exist lambda-deployment mkdir lambda-deployment

REM Copy source files
xcopy /E /I controllers lambda-deployment\controllers
xcopy /E /I services lambda-deployment\services
xcopy /E /I repositories lambda-deployment\repositories
xcopy /E /I middleware lambda-deployment\middleware
xcopy /E /I utils lambda-deployment\utils
copy index.js lambda-deployment\
copy package.json lambda-deployment\

REM Install production dependencies
cd lambda-deployment
call npm install --production
cd ..

REM Create deployment zip (requires PowerShell)
powershell -command "Compress-Archive -Path lambda-deployment\* -DestinationPath lambda-deployment.zip -Force"

REM Clean up
rmdir /S /Q lambda-deployment

echo Build complete! lambda-deployment.zip is ready for deployment.
