const AWS = require('aws-sdk');
const crypto = require('crypto');

class AuthService {
  constructor() {
    this.cognito = new AWS.CognitoIdentityServiceProvider({
      region: process.env.AWS_REGION || 'ap-south-1'
    });
    
    this.userPoolId = process.env.COGNITO_USER_POOL_ID || 'ap-south-1_QntFxqDq4';
    this.clientId = process.env.COGNITO_CLIENT_ID || '3u1bg75ouhlp04onh4hj7a1jq3';
    this.clientSecret = process.env.COGNITO_CLIENT_SECRET;
    
    console.log('Cognito Config:', {
      userPoolId: this.userPoolId,
      clientId: this.clientId,
      hasClientSecret: !!this.clientSecret
    });
  }

  generateSecretHash(username) {
    if (!this.clientSecret) {
      console.log('No client secret configured, skipping SECRET_HASH');
      return undefined;
    }
    
    const message = username + this.clientId;
    return crypto.createHmac('SHA256', this.clientSecret)
                 .update(message)
                 .digest('base64');
  }

  async authenticate(username, password) {
    try {
      console.log('Attempting authentication for user:', username);
      console.log('Using UserPoolId:', this.userPoolId);
      console.log('Using ClientId:', this.clientId);
      
      const params = {
        AuthFlow: 'ADMIN_USER_PASSWORD_AUTH', // Updated auth flow
        UserPoolId: this.userPoolId,
        ClientId: this.clientId,
        AuthParameters: {
          USERNAME: username,
          PASSWORD: password
        }
      };

      // Add SECRET_HASH if client secret is configured
      if (this.clientSecret) {
        params.AuthParameters.SECRET_HASH = this.generateSecretHash(username);
        console.log('Added SECRET_HASH to authentication request');
      }

      console.log('Auth params:', JSON.stringify(params, null, 2));
      
      const result = await this.cognito.adminInitiateAuth(params).promise();
      
      // Log the complete response to see what we're getting
      console.log('Cognito response:', JSON.stringify(result, null, 2));
      
      // Check if we have AuthenticationResult
      if (!result.AuthenticationResult) {
        console.error('No AuthenticationResult in response. Full response:', result);
        
        // Handle different response types
        if (result.ChallengeName) {
          return {
            success: false,
            error: `Authentication challenge required: ${result.ChallengeName}`,
            challengeName: result.ChallengeName,
            challengeParameters: result.ChallengeParameters,
            session: result.Session
          };
        }
        
        return {
          success: false,
          error: 'Unexpected authentication response format'
        };
      }
      
      // Extract tokens safely
      const authResult = result.AuthenticationResult;
      
      return {
        success: true,
        accessToken: authResult.AccessToken,
        idToken: authResult.IdToken,
        refreshToken: authResult.RefreshToken,
        tokenType: authResult.TokenType,
        expiresIn: authResult.ExpiresIn,
        user: {
          username: username,
        }
      };
      
    } catch (error) {
      console.error('Authentication error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      return {
        success: false,
        error: this.getErrorMessage(error),
        errorCode: error.code
      };
    }
  }

  getErrorMessage(error) {
    switch (error.code) {
      case 'NotAuthorizedException':
        return 'Invalid username or password';
      case 'UserNotFoundException':
        return 'User not found';
      case 'UserNotConfirmedException':
        return 'User account not confirmed';
      case 'PasswordResetRequiredException':
        return 'Password reset required';
      case 'TooManyFailedAttemptsException':
        return 'Too many failed attempts. Please try again later';
      case 'InvalidParameterException':
        return 'Invalid authentication parameters';
      default:
        return 'Authentication failed';
    }
  }

  async validateToken(token) {
    try {
      // Use the same logic as verifyToken for consistency
      const result = await this.verifyToken(token);
      
      if (result.success) {
        return {
          valid: true,
          userId: result.user.username,
          username: result.user.username,
          user: result.user
        };
      } else {
        return { 
          valid: false,
          error: result.error
        };
      }
    } catch (error) {
      console.error('Token validation error:', error);
      return { 
        valid: false,
        error: 'Token validation failed'
      };
    }
  }

  async register(username, password, role) {
    try {
      console.log('Attempting registration for user:', username, 'with role:', role);
      
      // Validate role
      const validRoles = ['stall_vendor', 'top_up_counter'];
      if (!validRoles.includes(role)) {
        return {
          success: false,
          error: 'Invalid role. Must be one of: ' + validRoles.join(', ')
        };
      }
      
      // Create user in Cognito
      const createUserParams = {
        UserPoolId: this.userPoolId,
        Username: username,
        TemporaryPassword: password,
        MessageAction: 'SUPPRESS', // Don't send welcome email
        UserAttributes: [
          {
            Name: 'email',
            Value: username + '@example.com' // Using username as email for now
          }
        ]
      };
      
      console.log('Creating user with params:', JSON.stringify(createUserParams, null, 2));
      
      const createResult = await this.cognito.adminCreateUser(createUserParams).promise();
      console.log('User created successfully:', createResult);
      
      // Set permanent password
      const setPasswordParams = {
        UserPoolId: this.userPoolId,
        Username: username,
        Password: password,
        Permanent: true
      };
      
      await this.cognito.adminSetUserPassword(setPasswordParams).promise();
      console.log('Password set successfully');
      
      // Add user to appropriate group
      const addToGroupParams = {
        UserPoolId: this.userPoolId,
        Username: username,
        GroupName: role
      };
      
      await this.cognito.adminAddUserToGroup(addToGroupParams).promise();
      console.log('User added to group:', role);
      
      return {
        success: true,
        message: 'User registered successfully',
        user: {
          username: username,
          role: role,
          groups: [role]
        }
      };
      
    } catch (error) {
      console.error('Registration error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      return {
        success: false,
        error: this.getRegistrationErrorMessage(error),
        errorCode: error.code
      };
    }
  }

  getRegistrationErrorMessage(error) {
    switch (error.code) {
      case 'UsernameExistsException':
        return 'Username already exists';
      case 'InvalidPasswordException':
        return 'Password does not meet requirements';
      case 'InvalidParameterException':
        return 'Invalid registration parameters';
      case 'LimitExceededException':
        return 'Registration limit exceeded. Please try again later';
      case 'NotAuthorizedException':
        return 'Not authorized to create users';
      default:
        return 'Registration failed: ' + error.message;
    }
  }

  async verifyToken(token) {
    try {
      console.log('Verifying access token...');
      
      // Decode the JWT directly since access token contains username
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        return {
          success: false,
          error: 'Invalid JWT format'
        };
      }
      
      // Decode the payload (base64)
      const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
      console.log('Access token payload:', payload);
      
      // Check if token is expired
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        return {
          success: false,
          error: 'Token expired'
        };
      }
      
      // Check if this is an access token
      if (payload.token_use !== 'access') {
        return {
          success: false,
          error: 'Expected access token'
        };
      }
      
      // Extract username - it's directly in the payload for access tokens
      const username = payload.username;
      if (!username) {
        return {
          success: false,
          error: 'Username not found in access token'
        };
      }
      
      // Extract groups from cognito:groups
      const groups = payload['cognito:groups'] || [];
      
      return {
        success: true,
        user: {
          username: username,
          groups: groups,
          role: groups.length > 0 ? groups[0] : 'user'
        }
      };
      
    } catch (error) {
      console.error('Access token verification error:', error);
      
      return {
        success: false,
        error: 'Invalid access token'
      };
    }
  }
}

module.exports = AuthService;