const AuthService = require('../services/AuthService');
const AWS = require('aws-sdk');
const { 
  validateLogin,
  validateRegister
} = require('../utils/validation');
const { 
  successResponse, 
  errorResponse, 
  validationErrorResponse 
} = require('../utils/response');

class AuthController {
  constructor() {
    this.authService = new AuthService();
  }

  // User login
  async login(event) {
    try {
      const requestBody = JSON.parse(event.body);
      const validation = validateLogin(requestBody);
      if (!validation.isValid) {
        return validationErrorResponse(validation.errors);
      }
      const { username, password } = requestBody;
      const authResult = await this.authService.authenticate(username, password);
      if (authResult.success) {
        // Get user role from Cognito Groups  
        let userRole = 'user'; // default role
        let userGroups = [];
        try {
          const cognito = new AWS.CognitoIdentityServiceProvider({
            region: process.env.AWS_REGION || 'ap-south-1'
          });
          // Get user's groups
          const groupsResult = await cognito.adminListGroupsForUser({
            UserPoolId: process.env.COGNITO_USER_POOL_ID || 'ap-south-1_QntFxqDq4',
            Username: username
          }).promise();
          userGroups = groupsResult.Groups.map(group => group.GroupName);
          // Determine role based on group membership (highest precedence wins)
          if (userGroups.includes('admin')) {
            userRole = 'admin';
          } else if (userGroups.includes('stall_vendor')) {
            userRole = 'stall_vendor';
          } else if (userGroups.includes('top_up_counter')) {
            userRole = 'top_up_counter';
          }
          console.log(`User ${username} belongs to groups:`, userGroups, `Role: ${userRole}`);
        } catch (cognitoError) {
          console.error('Error fetching user groups:', cognitoError);
          // Continue with default role
        }
        return successResponse({
          message: 'Login successful',
          accessToken: authResult.accessToken, // Use access token for both auth and user info
          refreshToken: authResult.refreshToken,
          user: {
            ...authResult.user,
            role: userRole,
            groups: userGroups
          }
        });
      } else {
        return errorResponse(authResult.error, 401);
      }
    } catch (error) {
      console.error('Login error:', error);
      return errorResponse('Login failed', 500);
    }
  }

  // User registration
  async register(event) {
    try {
      const requestBody = JSON.parse(event.body);
      const validation = validateRegister(requestBody);
      if (!validation.isValid) {
        return validationErrorResponse(validation.errors);
      }
      
      const { username, password, role } = requestBody;
      const registerResult = await this.authService.register(username, password, role);
      
      if (registerResult.success) {
        return successResponse({
          message: registerResult.message,
          user: registerResult.user
        });
      } else {
        return errorResponse(registerResult.error, 400);
      }
    } catch (error) {
      console.error('Registration error:', error);
      return errorResponse('Registration failed', 500);
    }
  }
}

module.exports = AuthController;
