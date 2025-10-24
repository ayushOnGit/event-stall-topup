// services/MenuService.js
const MenuRepository = require('../repositories/MenuRepository');
const { validateMenuItem } = require('../utils/validation');
const XLSX = require('xlsx');

class MenuService {
  constructor() {
    this.menuRepository = new MenuRepository();
  }

  async getMenuItems(username) {
    try {
      console.log('MenuService.getMenuItems called for username:', username);
      
      const result = await this.menuRepository.findByUsername(username);
      
      return {
        success: true,
        data: result.Items,
        count: result.Count
      };
    } catch (error) {
      console.error('Error fetching menu items:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async addMenuItem(username, menuData) {
    try {
      console.log('MenuService.addMenuItem called for username:', username);
      console.log('Menu data:', menuData);

      // Validate menu item data
      const validation = validateMenuItem(menuData);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.errors.join(', ')
        };
      }

      const { food, price, vendor_name } = menuData;

      // Validate price is a positive number
      const numericPrice = parseFloat(price);
      if (isNaN(numericPrice) || numericPrice <= 0) {
        return {
          success: false,
          error: 'Price must be a positive number'
        };
      }

      // Generate unique menu_id
      const menuId = this.generateMenuId();

      // Create menu item object
      const menuItem = {
        username: username.trim(),
        menu_id: menuId,
        food: food.trim(),
        price: numericPrice,
        vendor_name: vendor_name.trim(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Check if item with same food name already exists for this user
      const existingItems = await this.menuRepository.findByUsernameAllFields(username);
      let result;
      
      if (existingItems.Items && existingItems.Items.length > 0) {
        const duplicate = existingItems.Items.find(item => 
          item.food.toLowerCase() === food.toLowerCase()
        );
        if (duplicate) {
          // Update existing item with new price
          const updateData = {
            price: numericPrice
          };
          result = await this.menuRepository.update(username, duplicate.menu_id, updateData);
        } else {
          // Insert new item into DynamoDB
          result = await this.menuRepository.create(menuItem);
        }
      } else {
        // Insert new item into DynamoDB
        result = await this.menuRepository.create(menuItem);
      }

      https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat/sync-batch
      return {
        success: true,
        message: 'Menu item added successfully',
        data: {
          menu_id: menuId,
          username: username,
          food: food,
          price: numericPrice,
          vendor_name: vendor_name,
          created_at: menuItem.created_at
        }
      };
    } catch (error) {
      console.error('Error adding menu item:', error);
      
      if (error.code === 'ConditionalCheckFailedException') {
        return {
          success: false,
          error: 'Menu item ID already exists. Please try again.'
        };
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  async deleteMenuItem(username, deleteData) {
    try {
      console.log('MenuService.deleteMenuItem called for username:', username);
      console.log('Delete data:', deleteData);

      const { food, vendor_name, username: reqUsername } = deleteData;

      // Validate required fields
      if (!food || !vendor_name || !(reqUsername || username)) {
        return {
          success: false,
          error: 'Missing required fields: username, vendor_name, food'
        };
      }

      // Use username from body if provided, else from token
      const searchUsername = (reqUsername || username).trim();

      // Find the item by username, vendor_name, and food
      const queryResult = await this.menuRepository.findByUsernameAndFilters(searchUsername, {
        food: food.trim(),
        vendor_name: vendor_name.trim()
      });

      if (!queryResult.Items || queryResult.Items.length === 0) {
        return {
          success: false,
          error: `Menu item "${food}" for vendor "${vendor_name}" not found for user "${searchUsername}"`
        };
      }

      const itemToDelete = queryResult.Items[0];

      // Delete the item using username and menu_id
      const result = await this.menuRepository.delete(searchUsername, itemToDelete.menu_id);

      return {
        success: true,
        message: 'Menu item deleted successfully',
        deleted_item: {
          menu_id: result.Attributes.menu_id,
          username: result.Attributes.username,
          food: result.Attributes.food,
          vendor_name: result.Attributes.vendor_name,
          price: result.Attributes.price,
          deleted_at: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Error deleting menu item:', error);
      
      if (error.code === 'ConditionalCheckFailedException') {
        return {
          success: false,
          error: 'Menu item not found or already deleted'
        };
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  async getAllMenuItemsForUser(username) {
    try {
      console.log('MenuService.getAllMenuItemsForUser called for username:', username);
      
      const result = await this.menuRepository.findByUsername(username);
      
      return {
        success: true,
        data: result.Items,
        count: result.Count
      };
    } catch (error) {
      console.error('Error fetching all menu items for user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  generateMenuId() {
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0];
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `menu_${timestamp}_${random}`;
  }

  // Process Excel file and add menu items
  async processExcelFile(fileData, username) {
    try {
      console.log('Processing Excel file for user:', username);
      console.log('File data type:', typeof fileData);
      console.log('File data length:', fileData ? fileData.length : 'null');
      console.log('Is Buffer:', Buffer.isBuffer(fileData));
      
      // Ensure we have valid file data
      if (!fileData) {
        return {
          success: false,
          error: 'No file data received'
        };
      }
      
      // Convert to buffer if needed
      let buffer;
      if (Buffer.isBuffer(fileData)) {
        buffer = fileData;
      } else {
        buffer = Buffer.from(fileData);
      }
      
      console.log('Buffer length:', buffer.length);
      console.log('Buffer first few bytes:', buffer.slice(0, 10));
      
      // Convert buffer to workbook
      let workbook;
      try {
        // Try base64 reading first as it's most reliable for corrupted data
        const base64String = buffer.toString('base64');
        workbook = XLSX.read(base64String, { type: 'base64' });
      } catch (error) {
        console.error('XLSX base64 read error:', error);
        try {
          // Try binary reading as fallback
          const binaryString = buffer.toString('binary');
          workbook = XLSX.read(binaryString, { type: 'binary' });
        } catch (error2) {
          console.error('XLSX binary read error:', error2);
          try {
            // Last resort: buffer reading
            workbook = XLSX.read(buffer, { type: 'buffer' });
          } catch (error3) {
            console.error('XLSX buffer read error:', error3);
            console.error('Buffer first 20 bytes:', buffer.slice(0, 20));
            console.error('Buffer last 20 bytes:', buffer.slice(-20));
            return {
              success: false,
              error: 'Invalid Excel file format. Please ensure the file is a valid .xlsx or .xls file and not corrupted.'
            };
          }
        }
      }
      
      // Get the first worksheet
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        return {
          success: false,
          error: 'No worksheets found in Excel file'
        };
      }
      
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert worksheet to JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (jsonData.length < 2) {
        return {
          success: false,
          error: 'Excel file must have at least a header row and one data row'
        };
      }
      
      // Extract headers (first row)
      const headers = jsonData[0];
      const itemsIndex = headers.findIndex(h => h && h.toLowerCase().includes('item'));
      const priceIndex = headers.findIndex(h => h && h.toLowerCase().includes('price'));
      
      if (itemsIndex === -1 || priceIndex === -1) {
        return {
          success: false,
          error: 'Excel file must have "Items" and "Price" columns'
        };
      }
      
      // Process data rows
      const processedItems = [];
      const errors = [];
      let totalItems = 0;
      
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        
        // Skip empty rows
        if (!row[itemsIndex] || !row[priceIndex]) {
          continue;
        }
        
        totalItems++;
        
        const food = String(row[itemsIndex]).trim();
        const priceStr = String(row[priceIndex]).trim();
        const price = parseFloat(priceStr);
        
        // Validate data
        if (!food) {
          errors.push(`Row ${i + 1}: Item name is required`);
          continue;
        }
        
        if (isNaN(price) || price <= 0) {
          errors.push(`Row ${i + 1}: Invalid price "${priceStr}"`);
          continue;
        }
        
        // Create menu item
        const menuItem = {
          username: username.trim(),
          menu_id: this.generateMenuId(),
          food: food,
          price: price,
          vendor_name: username.trim(), // Using username as vendor_name
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        try {
          // Check for duplicates
          const existingItems = await this.menuRepository.findByUsernameAllFields(username);
          if (existingItems.Items && existingItems.Items.length > 0) {
            const duplicate = existingItems.Items.find(item => 
              item.food.toLowerCase() === food.toLowerCase()
            );
            if (duplicate) {
              errors.push(`Row ${i + 1}: Item "${food}" already exists`);
              continue;
            }
          }
          
          // Insert item
          await this.menuRepository.create(menuItem);
          processedItems.push({
            food: food,
            price: price,
            menu_id: menuItem.menu_id
          });
          
        } catch (error) {
          console.error(`Error processing row ${i + 1}:`, error);
          errors.push(`Row ${i + 1}: ${error.message}`);
        }
      }
      
      return {
        success: true,
        processedItems: processedItems,
        totalItems: totalItems,
        errors: errors
      };
      
    } catch (error) {
      console.error('Error processing Excel file:', error);
      return {
        success: false,
        error: 'Error processing Excel file: ' + error.message
      };
    }
  }
}

module.exports = MenuService;
 