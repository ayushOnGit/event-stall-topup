// middleware/auth.js
const AuthService = require('../services/AuthService');
const { errorResponse } = require('../utils/response');

class AuthMiddleware {
  constructor() {
    this.authService = new AuthService();
  }

  async authenticate(event) {
    const token = event.headers['x-access-token'] || 
                  event.headers['Authorization']?.replace('Bearer ', '') ||
                  event.headers['authorization']?.replace('Bearer ', '');
    
    if (!token) {
      return { 
        success: false, 
        error: 'Access token required',
        response: errorResponse('Access token required', 401)
      };
    }

    const result = await this.authService.verifyToken(token);
    
    if (!result.success) {
      return {
        success: false,
        error: result.error,
        response: errorResponse(result.error, 401)
      };
    }

    return {
      success: true,
      user: result.user
    };
  }

  async requireAuth(event) {
    const authResult = await this.authenticate(event);
    if (!authResult.success) {
      throw new Error(JSON.stringify(authResult.response));
    }
    
    // Return user data with username for SyncController
    return {
      ...authResult.user,
      username: authResult.user.username || authResult.user.sub || authResult.user['cognito:username']
    };
  }
}

module.exports = AuthMiddleware;
