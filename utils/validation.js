// utils/validation.js
const validateCreateOrder = (data) => {
  const errors = [];
  
  if (!data.amount || data.amount <= 0) {
    errors.push('Amount must be a positive number');
  }
  
  if (data.amount && data.amount > 50000) {
    errors.push('Amount cannot exceed ₹50,000');
  }
  
  if (data.currency && !['INR', 'USD', 'EUR'].includes(data.currency)) {
    errors.push('Invalid currency. Supported: INR, USD, EUR');
  }

  if (data.receipt && data.receipt.length > 40) {
    errors.push('Receipt must be less than 40 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateVerifyPayment = (data) => {
  const errors = [];
  
  if (!data.razorpay_order_id) {
    errors.push('Order ID is required');
  }
  
  if (!data.razorpay_payment_id) {
    errors.push('Payment ID is required');
  }
  
  if (!data.razorpay_signature) {
    errors.push('Signature is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateRefund = (data) => {
  const errors = [];
  
  if (data.amount && data.amount <= 0) {
    errors.push('Refund amount must be positive');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateLogin = (data) => {
  const errors = [];
  
  if (!data.username || data.username.trim().length === 0) {
    errors.push('Username is required');
  }
  
  if (!data.password || data.password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateMenuItem = (data) => {
  const errors = [];
  
  if (!data.food || data.food.trim().length === 0) {
    errors.push('Food name is required');
  }
  
  if (data.food && data.food.trim().length > 100) {
    errors.push('Food name must be less than 100 characters');
  }
  
  if (!data.price) {
    errors.push('Price is required');
  }
  
  if (data.price && (isNaN(parseFloat(data.price)) || parseFloat(data.price) <= 0)) {
    errors.push('Price must be a positive number');
  }
  
  if (data.price && parseFloat(data.price) > 10000) {
    errors.push('Price cannot exceed ₹10,000');
  }
  
  if (!data.vendor_name || data.vendor_name.trim().length === 0) {
    errors.push('Vendor name is required');
  }
  
  if (data.vendor_name && data.vendor_name.trim().length > 50) {
    errors.push('Vendor name must be less than 50 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateDeleteMenuItem = (data) => {
  const errors = [];
  
  if (!data.food || data.food.trim().length === 0) {
    errors.push('Food name is required');
  }
  
  if (!data.vendor_name || data.vendor_name.trim().length === 0) {
    errors.push('Vendor name is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateRegister = (data) => {
  const errors = [];
  
  if (!data.username || typeof data.username !== 'string' || data.username.trim().length === 0) {
    errors.push('Username is required and must be a non-empty string');
  } else if (data.username.length < 3) {
    errors.push('Username must be at least 3 characters long');
  }
  
  if (!data.password || typeof data.password !== 'string' || data.password.trim().length === 0) {
    errors.push('Password is required and must be a non-empty string');
  } else if (data.password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!data.role || typeof data.role !== 'string' || data.role.trim().length === 0) {
    errors.push('Role is required and must be a non-empty string');
  } else {
    const validRoles = ['stall_vendor', 'top_up_counter'];
    if (!validRoles.includes(data.role)) {
      errors.push(`Role must be one of: ${validRoles.join(', ')}`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

const validateExcelUpload = (data) => {
  const errors = [];
  
  if (!data.file) {
    errors.push('Excel file is required');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  validateCreateOrder,
  validateVerifyPayment,
  validateRefund,
  validateLogin,
  validateRegister,
  validateMenuItem,
  validateDeleteMenuItem,
  validateExcelUpload
};
