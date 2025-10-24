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

const dynamodb = new AWS.DynamoDB.DocumentClient({
  region: process.env.AWS_REGION || 'ap-south-1'
});

const cognitoIdp = new AWS.CognitoIdentityServiceProvider({
  region: process.env.AWS_REGION || 'ap-south-1'
});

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

  // Simplified user registration with event assignment
  async register(event) {
    try {
      const requestBody = JSON.parse(event.body);
      
      // Simplified validation
      const validation = this.validateSimpleRegistration(requestBody);
      if (!validation.isValid) {
        return validationErrorResponse(validation.errors);
      }
      
      const { username, password, eventId, role } = requestBody;

      // Create user in Cognito with minimal attributes
      const cognitoResult = await cognitoIdp.adminCreateUser({
        UserPoolId: process.env.COGNITO_USER_POOL_ID,
        Username: username,
        UserAttributes: [
          { Name: 'email', Value: `${username}@event.local` }, // Auto-generated email
          { Name: 'name', Value: username }
        ],
        TemporaryPassword: password,
        MessageAction: 'SUPPRESS'
      }).promise();

      // Add user to appropriate Cognito group
      try {
        await cognitoIdp.adminAddUserToGroup({
          UserPoolId: process.env.COGNITO_USER_POOL_ID,
          Username: username,
          GroupName: role
        }).promise();
      } catch (groupError) {
        console.warn('Could not add user to group:', groupError.message);
      }

      // Store user-event mapping in DynamoDB
      await dynamodb.put({
        TableName: 'user-events',
        Item: {
          userId: username,
          eventId: eventId,
          role: role,
          createdAt: new Date().toISOString(),
          isActive: true,
          lastLogin: null
        }
      }).promise();

      return successResponse({
        message: 'User registered successfully',
        user: {
          userId: username,
          eventId: eventId,
          role: role
        }
      });

    } catch (error) {
      console.error('Registration error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      // Handle specific Cognito errors
      if (error.code === 'UsernameExistsException') {
        return errorResponse('Username already exists', 400);
      } else if (error.code === 'InvalidPasswordException') {
        return errorResponse('Password does not meet requirements', 400);
      } else if (error.code === 'InvalidParameterException') {
        console.error('Invalid parameter details:', error);
        // Provide more helpful error message
        if (error.message && error.message.includes('Username')) {
          return errorResponse('Username format is invalid. Use only alphanumeric characters, underscores, and hyphens (no consecutive special characters)', 400);
        }
        return errorResponse('Invalid registration parameters: ' + error.message, 400);
      }
      
      return errorResponse('Registration failed: ' + error.message, 500);
    }
  }

  // Validate simplified registration payload
  validateSimpleRegistration(data) {
    const errors = [];
    
    if (!data.username || data.username.trim().length < 3) {
      errors.push('Username must be at least 3 characters long');
    }
    
    if (!data.password || data.password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    
    if (!data.eventId || data.eventId.trim().length === 0) {
      errors.push('Event ID is required');
    }
    
    if (!data.role || !['stall_vendor', 'top_up_counter'].includes(data.role)) {
      errors.push('Valid role is required (stall_vendor or top_up_counter)');
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  // Check if event exists (optional helper method)
  async checkEventExists(eventId) {
    try {
      // You can implement event validation here
      // For now, we'll assume all events are valid
      return true;
    } catch (error) {
      console.error('Error checking event:', error);
      return false;
    }
  }
}

module.exports = AuthController;
