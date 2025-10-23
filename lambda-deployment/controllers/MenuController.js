
const MenuService = require('../services/MenuService');
const AuthMiddleware = require('../middleware/auth');
const { 
  validateMenuItem,
  validateDeleteMenuItem,
  validateExcelUpload
} = require('../utils/validation');
const { 
  successResponse, 
  errorResponse,
  validationErrorResponse
} = require('../utils/response');
const Busboy = require('busboy');

class MenuController {
  constructor() {
    this.menuService = new MenuService();
    this.authMiddleware = new AuthMiddleware();
  }
    
    // Get menu items by username only - returns only food and price
  async getMenuItems(event) {
        try {
            console.log('MenuController.getMenuItems called');
            console.log('Event headers:', JSON.stringify(event.headers, null, 2));
            
            // Get username from query parameters (no authentication required)
            const username = event.queryStringParameters?.username || 'king';
            console.log('Using username for query:', username);
            
      const result = await this.menuService.getMenuItems(username);
      
      if (result.success) {
            return successResponse({
                success: true,
          data: result.data,
          count: result.count
            });
      } else {
        return errorResponse(result.error, 500);
      }
        } catch (error) {
            console.error('Error fetching menu items:', error);
            console.error('Error stack:', error.stack);
            if (error.message && error.message.startsWith('{')) {
                const errorObj = JSON.parse(error.message);
                return errorResponse(errorObj.error, errorObj.statusCode || 500);
            }
            return errorResponse(error.message, 500);
        }
    }

  // Add menu items (supports both individual items and Excel file uploads)
  async addMenuItem(event) {
    try {
      // Check if this is a multipart form data request (Excel upload)
      const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
      console.log('Content-Type:', contentType);
      console.log('Is multipart:', contentType.includes('multipart/form-data'));
      
      if (contentType.includes('multipart/form-data')) {
        console.log('Calling handleExcelUpload');
        // Handle Excel file upload - no authentication required
        return await this.handleExcelUpload(event);
      } else {
        // Handle JSON data (either individual item or bulk menu items)
        const body = JSON.parse(event.body || '{}');
        
        // Check if this is base64 Excel upload
        if (body.excelData && body.username) {
          // Handle base64 Excel upload - no authentication required
          console.log('Handling base64 Excel upload');
          return await this.handleBase64ExcelUpload(body);
        } else if (body.menuItems && Array.isArray(body.menuItems)) {
          // Handle bulk menu items from preview - no authentication required
          console.log('Handling bulk menu items from preview');
          return await this.handleBulkMenuItems(event, body);
        } else {
          // Handle individual menu item - authentication required
          const user = await this.authMiddleware.requireAuth(event);
            const username = user.username;
          
            // Validate required fields
          const validation = validateMenuItem(body);
          if (!validation.isValid) {
            return validationErrorResponse(validation.errors);
          }
          
          const result = await this.menuService.addMenuItem(username, body);
          
          if (result.success) {
            return successResponse(result);
          } else {
            return errorResponse(result.error, 400);
          }
        }
      }
        } catch (error) {
            console.error('Error adding menu item:', error);
            if (error.message && error.message.startsWith('{')) {
                return JSON.parse(error.message);
            }
      return errorResponse(error.message, 500);
    }
  }

  // Handle base64 Excel upload (alternative to multipart)
  async handleBase64ExcelUpload(body) {
    try {
      const { username, excelData } = body;
      
      if (!username) {
        return errorResponse('Username is required', 400);
      }
      
      if (!excelData) {
        return errorResponse('Excel data is required', 400);
      }
      
      console.log(`Processing base64 Excel file for user: ${username}`);
      
      // Convert base64 to buffer
      const buffer = Buffer.from(excelData, 'base64');
      
      // Process Excel file
      const result = await this.menuService.processExcelFile(buffer, username);
      
      if (result.success) {
        return successResponse('Excel file processed successfully', result.data);
      } else {
        return errorResponse(result.error, 400);
      }
    } catch (error) {
      console.error('Error processing base64 Excel file:', error);
      return errorResponse('Error processing Excel file: ' + error.message, 500);
    }
  }

  // Handle bulk menu items from preview
  async handleBulkMenuItems(event, body) {
    try {
      const username = body.username;
      const menuItems = body.menuItems;
      
      if (!username) {
        return errorResponse('Username is required', 400);
      }
      
      if (!menuItems || !Array.isArray(menuItems) || menuItems.length === 0) {
        return errorResponse('Menu items array is required and cannot be empty', 400);
      }
      
      console.log(`Processing ${menuItems.length} menu items for user: ${username}`);
      
      // Process each menu item
      const results = [];
      for (const item of menuItems) {
        if (item.name && item.price !== undefined) {
          const result = await this.menuService.addMenuItem(username, {
            food: item.name,           // Map 'name' to 'food'
            price: parseFloat(item.price) || 0,
            vendor_name: username      // Use username as vendor_name
          });
          results.push(result);
        }
      }
      
      console.log('Results array:', results);
      const successCount = results.filter(r => r.success).length;
      console.log(`Success count: ${successCount}, Total items: ${menuItems.length}`);
      
      const response = successResponse({
        message: `Successfully processed ${successCount} out of ${menuItems.length} menu items`,
        processedItems: successCount,
        totalItems: menuItems.length,
        username: username
      });
      
      console.log('Returning response:', response);
      return response;
      
    } catch (error) {
      console.error('Error processing bulk menu items:', error);
      return errorResponse('Failed to process menu items', 500);
    }
  }

  // Handle Excel file upload using busboy
  // async handleExcelUpload(event) {
  //   return new Promise((resolve) => {
  //     try {
  //       console.log('Handling Excel upload with busboy');
        
  //       const contentType = event.headers['content-type'] || event.headers['Content-Type'];
  //       if (!contentType || !contentType.includes('multipart/form-data')) {
  //         resolve(errorResponse('Invalid content type', 400));
  //         return;
  //       }
        
  //       const busboy = Busboy({ headers: { 'content-type': contentType } });
  //       let fileBuffer = null;
  //       let username = null;
  //       let filename = null;
        
  //       busboy.on('file', (fieldname, file, info) => {
  //         console.log(`File field: ${fieldname}, filename: ${info.filename}`);
  //         filename = info.filename;
          
  //         const chunks = [];
  //         file.on('data', (chunk) => {
  //           chunks.push(chunk);
  //         });
          
  //         file.on('end', () => {
  //           fileBuffer = Buffer.concat(chunks);
  //           console.log(`File received: ${filename}, size: ${fileBuffer.length} bytes`);
  //         });
  //       });
        
  //       busboy.on('field', (fieldname, value) => {
  //         console.log(`Field ${fieldname}: ${value}`);
  //         if (fieldname === 'username') {
  //           username = value.trim();
  //         }
  //       });
        
  //       busboy.on('finish', async () => {
  //         try {
  //           if (!fileBuffer) {
  //             resolve(errorResponse('No file found in request', 400));
  //             return;
  //           }
            
  //           if (!username) {
  //             resolve(errorResponse('Username is required', 400));
  //             return;
  //           }
            
  //           if (!filename.toLowerCase().endsWith('.xlsx') && !filename.toLowerCase().endsWith('.xls')) {
  //             resolve(errorResponse('Only Excel files (.xlsx, .xls) are allowed', 400));
  //             return;
  //           }
            
  //           console.log('Processing Excel file with busboy data');
  //           console.log('File buffer length:', fileBuffer.length);
  //           console.log('File buffer first 10 bytes:', fileBuffer.slice(0, 10));
            
  //           // Process Excel file
  //           const result = await this.menuService.processExcelFile(fileBuffer, username);
            
  //           if (result.success) {
  //             resolve(successResponse({
  //               message: 'Excel file processed successfully',
  //               processedItems: result.processedItems,
  //               totalItems: result.totalItems,
  //               errors: result.errors || []
  //             }));
  //           } else {
  //             resolve(errorResponse(result.error, 400));
  //           }
  //         } catch (error) {
  //           console.error('Error processing Excel file:', error);
  //           resolve(errorResponse('Error processing Excel file: ' + error.message, 500));
  //         }
  //       });
        
  //       busboy.on('error', (error) => {
  //         console.error('Busboy error:', error);
  //         resolve(errorResponse('Error parsing multipart data: ' + error.message, 400));
  //       });
        
  //       // Write the body to busboy
  //       if (event.isBase64Encoded) {
  //         busboy.write(Buffer.from(event.body, 'base64'));
  //       } else {
  //         // Convert to buffer first to preserve binary data
  //         const bodyBuffer = Buffer.from(event.body, 'binary');
  //         busboy.write(bodyBuffer);
  //       }
  //       busboy.end();
        
  //     } catch (error) {
  //       console.error('Error setting up Excel upload:', error);
  //       resolve(errorResponse('Error processing Excel file: ' + error.message, 500));
  //     }
  //   });
  // }


  // Handle Excel file upload using busboy - CORRECTED VERSION
async handleExcelUpload(event) {
  return new Promise((resolve) => {
    try {
      console.log('Handling Excel upload with busboy');
      
      const contentType = event.headers['content-type'] || event.headers['Content-Type'];
      if (!contentType || !contentType.includes('multipart/form-data')) {
        resolve(errorResponse('Invalid content type', 400));
        return;
      }
      
      const busboy = Busboy({ 
        headers: { 
          'content-type': contentType 
        } 
      });
      
      let fileBuffer = null;
      let username = null;
      let filename = null;
      
      busboy.on('file', (fieldname, file, info) => {
        console.log(`File field: ${fieldname}, filename: ${info.filename}`);
        filename = info.filename;
        
        const chunks = [];
        file.on('data', (chunk) => {
          chunks.push(chunk);
        });
        
        file.on('end', () => {
          fileBuffer = Buffer.concat(chunks);
          console.log(`File received: ${filename}, size: ${fileBuffer.length} bytes`);
        });
      });
      
      busboy.on('field', (fieldname, value) => {
        console.log(`Field ${fieldname}: ${value}`);
        if (fieldname === 'username') {
          username = value.trim();
        }
      });
      
      busboy.on('finish', async () => {
        try {
          if (!fileBuffer) {
            resolve(errorResponse('No file found in request', 400));
            return;
          }
          
          if (!username) {
            resolve(errorResponse('Username is required', 400));
            return;
          }
          
          if (!filename.toLowerCase().endsWith('.xlsx') && !filename.toLowerCase().endsWith('.xls')) {
            resolve(errorResponse('Only Excel files (.xlsx, .xls) are allowed', 400));
            return;
          }
          
          console.log('Processing Excel file with busboy data');
          console.log('File buffer length:', fileBuffer.length);
          
          // Process Excel file
          const result = await this.menuService.processExcelFile(fileBuffer, username);
          
          if (result.success) {
            resolve(successResponse({
              message: 'Excel file processed successfully',
              processedItems: result.processedItems,
              totalItems: result.totalItems,
              errors: result.errors || []
            }));
          } else {
            resolve(errorResponse(result.error, 400));
          }
        } catch (error) {
          console.error('Error processing Excel file:', error);
          resolve(errorResponse('Error processing Excel file: ' + error.message, 500));
        }
      });
      
      busboy.on('error', (error) => {
        console.error('Busboy error:', error);
        resolve(errorResponse('Error parsing multipart data: ' + error.message, 400));
      });
      
      // Write the body to busboy - CORRECTED
      if (event.isBase64Encoded) {
        const bodyBuffer = Buffer.from(event.body, 'base64');
        busboy.write(bodyBuffer);
      } else {
        // For non-base64 encoded, write the raw body
        busboy.write(event.body);
      }
      busboy.end();
      
    } catch (error) {
      console.error('Error setting up Excel upload:', error);
      resolve(errorResponse('Error processing Excel file: ' + error.message, 500));
    }
  });
}

  // Extract boundary from content-type header
  extractBoundary(contentType) {
    const match = contentType.match(/boundary=([^;]+)/);
    return match ? match[1] : null;
  }

  // Parse multipart form data
  parseMultipartData(body, boundary, isBase64Encoded = false) {
    const parts = [];
    const boundaryBuffer = Buffer.from(`--${boundary}`);
    const endBoundaryBuffer = Buffer.from(`--${boundary}--`);
    
    // Handle binary data properly
    let bodyBuffer;
    if (Buffer.isBuffer(body)) {
      bodyBuffer = body;
    } else if (isBase64Encoded) {
      // If the body is base64 encoded, decode it first
      bodyBuffer = Buffer.from(body, 'base64');
    } else {
      // For multipart data, we need to handle it as binary to preserve file data
      // Convert string to buffer using latin1 encoding to preserve binary data
      bodyBuffer = Buffer.from(body, 'latin1');
    }
    
    console.log('Body buffer type:', typeof bodyBuffer);
    console.log('Body buffer length:', bodyBuffer.length);
    console.log('Boundary:', boundary);
    
    // Find all boundary positions
    const boundaryPositions = [];
    let pos = 0;
    while (pos < bodyBuffer.length) {
      const found = bodyBuffer.indexOf(boundaryBuffer, pos);
      if (found === -1) break;
      boundaryPositions.push(found);
      pos = found + boundaryBuffer.length;
    }
    
    console.log('Found boundaries at positions:', boundaryPositions);
    
    // Parse parts between boundaries
    for (let i = 0; i < boundaryPositions.length - 1; i++) {
      const startPos = boundaryPositions[i] + boundaryBuffer.length;
      const endPos = boundaryPositions[i + 1];
      
      // Skip empty parts
      if (endPos <= startPos) continue;
      
      const partData = bodyBuffer.slice(startPos, endPos);
      const part = this.parsePart(partData);
      if (part) parts.push(part);
    }
    
    return parts;
  }

  // Parse individual part
  parsePart(partData) {
    // Find the header-body separator
    const headerSeparator = Buffer.from('\r\n\r\n');
    const headerEnd = partData.indexOf(headerSeparator);
    if (headerEnd === -1) return null;
    
    // Extract headers (text data)
    const headerData = partData.slice(0, headerEnd).toString('utf8');
    
    // Extract body data (binary data - keep as Buffer)
    const bodyData = partData.slice(headerEnd + headerSeparator.length);
    
    // Remove trailing \r\n from body data if present
    let cleanBodyData = bodyData;
    if (cleanBodyData.length >= 2 && 
        cleanBodyData[cleanBodyData.length - 2] === 0x0D && 
        cleanBodyData[cleanBodyData.length - 1] === 0x0A) {
      cleanBodyData = cleanBodyData.slice(0, -2);
    }
    
    // Parse headers
    const headers = {};
    headerData.split('\r\n').forEach(line => {
      const colonIndex = line.indexOf(':');
      if (colonIndex !== -1) {
        const key = line.slice(0, colonIndex).trim().toLowerCase();
        const value = line.slice(colonIndex + 1).trim();
        headers[key] = value;
      }
    });
    
    console.log('Part headers:', headers);
    console.log('Body data length:', cleanBodyData.length);
    console.log('Body data type:', typeof cleanBodyData);
    console.log('Body data first 10 bytes:', cleanBodyData.slice(0, 10));
    
    return {
      headers,
      data: cleanBodyData
    };
  }

  // Extract filename from content-disposition header
  extractFilename(contentDisposition) {
    const match = contentDisposition.match(/filename="([^"]+)"/);
    return match ? match[1] : 'unknown.xlsx';
    }

    // Delete a menu item by food name (menu_name)
  async deleteMenuItem(event) {
        try {
            // Authenticate user
      const user = await this.authMiddleware.requireAuth(event);
            const username = user.username;
            const body = JSON.parse(event.body || '{}');
      
            // Validate required fields
      const validation = validateDeleteMenuItem(body);
      if (!validation.isValid) {
        return validationErrorResponse(validation.errors);
      }
      
      const result = await this.menuService.deleteMenuItem(username, body);
      
      if (result.success) {
        return successResponse(result);
      } else {
        return errorResponse(result.error, 400);
      }
        } catch (error) {
            console.error('Error deleting menu item:', error);
            if (error.message && error.message.startsWith('{')) {
                return JSON.parse(error.message);
            }
      return errorResponse(error.message, 500);
        }
    }

    // Get all menu items for a user (helper method)
  async getAllMenuItemsForUser(event) {
        try {
            // Authenticate user
      const user = await this.authMiddleware.requireAuth(event);
            const username = user.username;
      
      const result = await this.menuService.getAllMenuItemsForUser(username);
      
      if (result.success) {
        return successResponse(result);
      } else {
        return errorResponse(result.error, 500);
      }
        } catch (error) {
            console.error('Error fetching all menu items for user:', error);
            if (error.message && error.message.startsWith('{')) {
                return JSON.parse(error.message);
            }
      return errorResponse(error.message, 500);
        }
    }
}

module.exports = MenuController;
