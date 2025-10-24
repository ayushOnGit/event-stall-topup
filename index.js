function getUploadForm() {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>RFID Razorpay System</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        
        .main-container {
            max-width: 1200px;
            margin: 0 auto;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            align-items: start;
        }
        
        .container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            padding: 40px;
            position: relative;
            overflow: hidden;
        }
        
        .container::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 6px;
            background: linear-gradient(90deg, #667eea, #764ba2, #f093fb);
        }
        
        .enterprise-badge {
            position: absolute;
            top: 25px;
            right: 25px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            padding: 10px 20px;
            border-radius: 25px;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
        }
        
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        
        .header h1 {
            color: #333;
            font-size: 2rem;
            margin-bottom: 10px;
            font-weight: 700;
        }
        
        .header p {
            color: #666;
            font-size: 1rem;
        }
        
        .form-section {
            margin-bottom: 30px;
        }
        
        .form-section h2 {
            color: #333;
            font-size: 1.5rem;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #f0f0f0;
        }
        
        .form-group {
            margin-bottom: 20px;
        }
        
        .form-group label {
            display: block;
            margin-bottom: 8px;
            color: #333;
            font-weight: 600;
            font-size: 0.9rem;
        }
        
        .form-group input[type="text"],
        .form-group input[type="password"],
        .form-group select {
            width: 100%;
            padding: 18px 24px;
            border: 2px solid #e2e8f0;
            border-radius: 14px;
            font-size: 16px;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            background: #f7fafc;
            color: #2d3748;
            font-weight: 500;
            letter-spacing: 0.01em;
        }
        
        .form-group input[type="text"]:focus,
        .form-group input[type="password"]:focus,
        .form-group select:focus {
            outline: none;
            border-color: #667eea;
            background: white;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        
        .file-input-wrapper {
            position: relative;
            display: inline-block;
            width: 100%;
        }
        
        .file-input-wrapper input[type="file"] {
            position: absolute;
            opacity: 0;
            width: 100%;
            height: 100%;
            cursor: pointer;
        }
        
        .file-input-label {
            display: block;
            padding: 15px;
            border: 2px dashed #667eea;
            border-radius: 8px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            background: #f8f9fa;
            color: #667eea;
            font-weight: 600;
            font-size: 0.9rem;
        }
        
        .file-input-label:hover {
            background: #667eea;
            color: white;
            border-color: #667eea;
        }
        
        .file-input-label.file-selected {
            background: #28a745;
            color: white;
            border-color: #28a745;
        }
        
        .btn {
            width: 100%;
            padding: 18px 36px;
            border: none;
            border-radius: 14px;
            font-size: 16px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            overflow: hidden;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .btn::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
            transition: left 0.5s;
        }
        
        .btn:hover::before {
            left: 100%;
        }
        
        .btn:hover {
            transform: translateY(-4px);
            box-shadow: 0 20px 45px rgba(102, 126, 234, 0.5);
        }
        
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        
        .btn-success {
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            color: white;
        }
        
        .btn-info {
            background: linear-gradient(135deg, #17a2b8 0%, #6f42c1 100%);
            color: white;
        }
        
        .btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 16px rgba(102, 126, 234, 0.3);
        }
        
        .btn:active {
            transform: translateY(0);
        }
        
        .btn:disabled {
            opacity: 0.7;
            cursor: not-allowed;
            transform: none;
        }
        
        .loading {
            display: none;
            text-align: center;
            margin-top: 15px;
        }
        
        .spinner {
            border: 2px solid #f3f3f3;
            border-top: 2px solid #667eea;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            animation: spin 1s linear infinite;
            margin: 0 auto 8px;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        .message {
            margin-top: 15px;
            padding: 12px;
            border-radius: 8px;
            font-weight: 600;
            text-align: center;
            display: none;
            font-size: 0.9rem;
        }
        
        .message.success {
            background: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
        }
        
        .message.error {
            background: #f8d7da;
            color: #721c24;
            border: 1px solid #f5c6cb;
        }
        
        .instructions {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 20px;
            border-left: 4px solid #667eea;
            font-size: 0.85rem;
        }
        
        .instructions h3 {
            color: #333;
            margin-bottom: 8px;
            font-size: 1rem;
        }
        
        .instructions ul {
            list-style: none;
            padding: 0;
        }
        
        .instructions li {
            color: #666;
            margin-bottom: 5px;
            padding-left: 15px;
            position: relative;
        }
        
        .instructions li::before {
            content: '✓';
            position: absolute;
            left: 0;
            color: #667eea;
            font-weight: bold;
        }
        
        .password-requirements {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            padding: 10px;
            margin-top: 8px;
            font-size: 0.8rem;
            color: #856404;
        }
        
        /* Preview Section Styles */
        .preview-container {
            background: #f8f9fa;
            border-radius: 12px;
            padding: 20px;
            margin-top: 20px;
            border: 2px solid #e9ecef;
        }
        
        .preview-actions {
            display: flex;
            gap: 15px;
            margin-bottom: 20px;
            justify-content: space-between;
            align-items: center;
        }
        
        .btn-secondary {
            background: linear-gradient(135deg, #6c757d, #5a6268);
            color: white;
            padding: 12px 24px;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .btn-secondary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(108, 117, 125, 0.3);
        }
        
        .table-container {
            max-height: 400px;
            overflow-y: auto;
            border-radius: 8px;
            border: 1px solid #dee2e6;
        }
        
        .preview-table {
            width: 100%;
            border-collapse: collapse;
            background: white;
        }
        
        .preview-table th {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            padding: 15px 12px;
            text-align: left;
            font-weight: 600;
            font-size: 14px;
            position: sticky;
            top: 0;
            z-index: 10;
        }
        
        .preview-table td {
            padding: 12px;
            border-bottom: 1px solid #e9ecef;
            vertical-align: middle;
        }
        
        .preview-table tr:hover {
            background-color: #f8f9fa;
        }
        
        .preview-table tr:last-child td {
            border-bottom: none;
        }
        
        .editable-input {
            width: 100%;
            padding: 8px 12px;
            border: 2px solid #e9ecef;
            border-radius: 6px;
            font-size: 14px;
            background: white;
            transition: all 0.3s ease;
        }
        
        .editable-input:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        
        .btn-danger {
            background: linear-gradient(135deg, #dc3545, #c82333);
            color: white;
            padding: 6px 12px;
            border: none;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .btn-danger:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 15px rgba(220, 53, 69, 0.3);
        }
        
        .btn-info {
            background: linear-gradient(135deg, #17a2b8, #138496);
            color: white;
            padding: 6px 12px;
            border: none;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .btn-info:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 15px rgba(23, 162, 184, 0.3);
        }
        
        .preview-section h3 {
            color: #495057;
            margin-bottom: 15px;
            font-size: 18px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        @media (max-width: 768px) {
            .main-container {
                grid-template-columns: 1fr;
                gap: 20px;
            }
            
            .container {
                padding: 20px;
            }
            
            .header h1 {
                font-size: 1.5rem;
            }
        }
    </style>
</head>
<body>
    <div class="main-container">
        <!-- Left Column: Registration and Login -->
        <div class="container">
            <div class="enterprise-badge">ENTERPRISE</div>
            <div class="header">
                <h1>🔐 User Management</h1>
                <p>Register new users or login to existing accounts</p>
            </div>
            
            <!-- Registration Section -->
            <div class="form-section">
                <h2>📝 Register New User</h2>
                <form id="registerForm">
                    <div class="form-group">
                        <label for="regUsername">Username:</label>
                        <input type="text" id="regUsername" name="username" required placeholder="Enter username (min 3 chars)">
                    </div>
                    
                    <div class="form-group">
                        <label for="regPassword">Password:</label>
                        <input type="password" id="regPassword" name="password" required placeholder="Enter password">
                        <div class="password-requirements">
                            <strong>Password Requirements:</strong><br>
                            • Minimum 8 characters<br>
                            • Must contain uppercase letters (A-Z)<br>
                            • Must contain lowercase letters (a-z)<br>
                            • Must contain numbers (0-9)<br>
                            • Must contain symbols (!@#$%^&*)
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="regRole">Role:</label>
                        <select id="regRole" name="role" required>
                            <option value="">Select a role</option>
                            <option value="stall_vendor">Stall Vendor</option>
                            <option value="top_up_counter">Top Up Counter</option>
                        </select>
                    </div>
                    
                    <button type="submit" class="btn btn-primary" id="registerBtn">
                        📝 Register User
                    </button>
                </form>
                
                <div class="loading" id="registerLoading">
                    <div class="spinner"></div>
                    <p>Registering user...</p>
                </div>
                
                <div class="message" id="registerMessage"></div>
            </div>
            
            <!-- Login Section -->
            <div class="form-section">
                <h2>🔑 User Login</h2>
                <form id="loginForm">
                    <div class="form-group">
                        <label for="loginUsername">Username:</label>
                        <input type="text" id="loginUsername" name="username" required placeholder="Enter your username">
                    </div>
                    
                    <div class="form-group">
                        <label for="loginPassword">Password:</label>
                        <input type="password" id="loginPassword" name="password" required placeholder="Enter your password">
                    </div>
                    
                    <button type="submit" class="btn btn-success" id="loginBtn">
                        🔑 Login
                    </button>
                </form>
                
                <div class="loading" id="loginLoading">
                    <div class="spinner"></div>
                    <p>Logging in...</p>
                </div>
                
                <div class="message" id="loginMessage"></div>
            </div>
        </div>
        
        <!-- Right Column: Menu Upload (Preview Method) -->
        <div class="container">
            <div class="enterprise-badge">PROFESSIONAL</div>
            <div class="header">
                <h1>📊 Menu Management</h1>
                <p>Upload Excel files to update menu items</p>
            </div>
            
            <div class="instructions">
                <h3>📋 Instructions:</h3>
                <ul>
                    <li>Excel file should have "Items" and "Price" columns</li>
                    <li>First row should contain headers</li>
                    <li>Only .xlsx and .xls files are supported</li>
                    <li>Enter the username whose menu you want to update</li>
                </ul>
            </div>
            
            <form id="uploadForm" enctype="multipart/form-data">
                <div class="form-group">
                    <label for="menuUsername">Username for Menu Update:</label>
                    <input type="text" id="menuUsername" name="username" required placeholder="Enter username whose menu to update">
                </div>
                
            <div class="form-group">
                <label for="excelFile">Excel File:</label>
                <div class="file-input-wrapper">
                    <input type="file" id="excelFile" name="file" accept=".xlsx,.xls" required>
                    <label for="excelFile" class="file-input-label" id="fileLabel">
                        📁 Choose Excel file (.xlsx, .xls)
                    </label>
                </div>
            </div>
            
            <!-- Preview Section -->
            <div id="previewSection" style="display: none;">
                <h3>📋 Preview Menu Items</h3>
                <div class="preview-container">
                    <div class="preview-actions">
                        <button type="button" id="addItemBtn" class="btn-secondary">➕ Add Item</button>
                        <button type="button" id="saveChangesBtn" class="btn-success" style="display: none;">💾 Save Changes</button>
                        <button type="button" id="confirmUploadBtn" class="btn-primary">✅ Confirm Upload</button>
                    </div>
                    <div class="table-container">
                        <table id="previewTable" class="preview-table">
                            <thead>
                                <tr>
                                    <th>Item Name</th>
                                    <th>Price</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody id="previewTableBody">
                                <!-- Dynamic content will be inserted here -->
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
                
                <button type="submit" class="btn btn-info" id="uploadBtn">
                    📊 Parse & Preview Excel
                </button>
            </form>
            
            <div class="loading" id="uploadLoading">
                <div class="spinner"></div>
                <p>Processing your file...</p>
            </div>
            
            <div class="message" id="uploadMessage"></div>
        </div>
    </div>

    <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
    <script>
        // Global variables for preview data
        let previewData = [];
        
        // File input change handler
        const fileInput = document.getElementById('excelFile');
        const fileLabel = document.getElementById('fileLabel');
        
        fileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                fileLabel.textContent = '📄 ' + file.name;
                fileLabel.classList.add('file-selected');
                
                // Parse Excel file and show preview
                parseExcelFile(file);
            } else {
                fileLabel.textContent = '📁 Choose Excel file (.xlsx, .xls)';
                fileLabel.classList.remove('file-selected');
                hidePreview();
            }
        });
        
        // Function to parse Excel file
        function parseExcelFile(file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    
                    // Get the first worksheet
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    
                    // Convert to JSON
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                    
                    // Process the data
                    processExcelData(jsonData);
                } catch (error) {
                    console.error('Error parsing Excel file:', error);
                    showMessage('uploadMessage', 'Error parsing Excel file. Please check the format.', 'error');
                }
            };
            reader.readAsArrayBuffer(file);
        }
        
        // Function to process Excel data
        function processExcelData(jsonData) {
            if (jsonData.length < 2) {
                showMessage('uploadMessage', 'Excel file must have at least a header row and one data row.', 'error');
                return;
            }
            
            // Find Items and Price columns
            const headers = jsonData[0];
            const itemsIndex = headers.findIndex(h => h && h.toString().toLowerCase().includes('item'));
            const priceIndex = headers.findIndex(h => h && h.toString().toLowerCase().includes('price'));
            
            if (itemsIndex === -1 || priceIndex === -1) {
                showMessage('uploadMessage', 'Excel file must have "Items" and "Price" columns.', 'error');
                return;
            }
            
            // Extract menu items
            previewData = [];
            for (let i = 1; i < jsonData.length; i++) {
                const row = jsonData[i];
                const itemName = row[itemsIndex];
                const price = row[priceIndex];
                
                if (itemName && price) {
                    previewData.push({
                        id: Date.now() + Math.random(), // Unique ID
                        name: itemName.toString().trim(),
                        price: parseFloat(price) || 0
                    });
                }
            }
            
            if (previewData.length === 0) {
                showMessage('uploadMessage', 'No valid menu items found in Excel file.', 'error');
                return;
            }
            
            // Show preview
            showPreview();
        }
        
        // Function to show preview
        function showPreview() {
            const previewSection = document.getElementById('previewSection');
            const tableBody = document.getElementById('previewTableBody');
            
            // Clear existing rows
            tableBody.innerHTML = '';
            
            // Add rows for each menu item
            previewData.forEach((item, index) => {
                const row = document.createElement('tr');
                row.innerHTML = 
                    '<td>' +
                        '<input type="text" class="editable-input" value="' + item.name + '" ' +
                               'onchange="updateItem(' + index + ', &quot;name&quot;, this.value)">' +
                    '</td>' +
                    '<td>' +
                        '<input type="number" class="editable-input" value="' + item.price + '" ' +
                               'step="0.01" min="0" onchange="updateItem(' + index + ', &quot;price&quot;, this.value)">' +
                    '</td>' +
                    '<td>' +
                        '<button type="button" class="btn-danger" onclick="removeItem(' + index + ')">🗑️ Delete</button>' +
                    '</td>';
                tableBody.appendChild(row);
            });
            
            previewSection.style.display = 'block';
            hideSaveButton(); // Hide save button initially
            showMessage('uploadMessage', 'Found ' + previewData.length + ' menu items. Review and edit as needed.', 'success');
        }
        
        // Function to hide preview
        function hidePreview() {
            const previewSection = document.getElementById('previewSection');
            previewSection.style.display = 'none';
            previewData = [];
        }
        
        // Function to update item
        function updateItem(index, field, value) {
            if (field === 'price') {
                previewData[index][field] = parseFloat(value) || 0;
            } else {
                previewData[index][field] = value.trim();
            }
            
            // Show save button when changes are made
            showSaveButton();
        }
        
        // Function to show save button
        function showSaveButton() {
            const saveBtn = document.getElementById('saveChangesBtn');
            saveBtn.style.display = 'inline-block';
            saveBtn.textContent = '💾 Save Changes';
        }
        
        // Function to hide save button
        function hideSaveButton() {
            const saveBtn = document.getElementById('saveChangesBtn');
            saveBtn.style.display = 'none';
        }
        
        // Function to remove item
        function removeItem(index) {
            previewData.splice(index, 1);
            showPreview(); // Refresh the table
        }
        
        // Add item button handler
        document.getElementById('addItemBtn').addEventListener('click', function() {
            previewData.push({
                id: Date.now() + Math.random(),
                name: 'New Item',
                price: 0
            });
            showPreview();
        });
        
        // Save changes button handler
        document.getElementById('saveChangesBtn').addEventListener('click', function() {
            // Validate all items before saving
            let hasErrors = false;
            previewData.forEach((item, index) => {
                if (!item.name || item.name.trim() === '') {
                    showMessage('uploadMessage', 'Item name cannot be empty for item ' + (index + 1), 'error');
                    hasErrors = true;
                    return;
                }
                if (isNaN(item.price) || item.price < 0) {
                    showMessage('uploadMessage', 'Invalid price for item: ' + item.name, 'error');
                    hasErrors = true;
                    return;
                }
            });
            
            if (!hasErrors) {
                // Show success message and hide save button
                showMessage('uploadMessage', '✅ Changes saved successfully! ' + previewData.length + ' items ready for upload.', 'success');
                hideSaveButton();
                
                // Update save button text to show it's saved
                const saveBtn = document.getElementById('saveChangesBtn');
                saveBtn.textContent = '✅ Saved';
                saveBtn.style.display = 'inline-block';
                
                setTimeout(() => {
                    hideSaveButton();
                }, 2000);
            }
        });
        
        // Registration form submission
        document.getElementById('registerForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('regUsername').value;
            const password = document.getElementById('regPassword').value;
            const role = document.getElementById('regRole').value;
            
            showLoading('registerLoading', true);
            hideMessage('registerMessage');
            
            try {
                const response = await fetch('https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password, role })
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    showMessage('registerMessage', \`✅ User registered successfully!\`, 'success');
                    document.getElementById('registerForm').reset();
                } else {
                    showMessage('registerMessage', '❌ Error: ' + (result.error || 'Registration failed'), 'error');
                }
            } catch (error) {
                showMessage('registerMessage', '❌ Network Error: ' + error.message, 'error');
            } finally {
                showLoading('registerLoading', false);
            }
        });
        
        // Login form submission
        document.getElementById('loginForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('loginUsername').value;
            const password = document.getElementById('loginPassword').value;
            
            showLoading('loginLoading', true);
            hideMessage('loginMessage');
            
            try {
                const response = await fetch('https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password })
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    showMessage('loginMessage', '✅ Login successful! Welcome ' + (result.user?.username || username), 'success');
                    document.getElementById('loginForm').reset();
                } else {
                    showMessage('loginMessage', '❌ Error: ' + (result.error || 'Login failed'), 'error');
                }
            } catch (error) {
                showMessage('loginMessage', '❌ Network Error: ' + error.message, 'error');
            } finally {
                showLoading('loginLoading', false);
            }
        });
        
        // Confirm upload button handler
        document.getElementById('confirmUploadBtn').addEventListener('click', async function() {
            const username = document.getElementById('menuUsername').value;
            
            if (!username) {
                showMessage('uploadMessage', 'Please enter a username', 'error');
                return;
            }
            
            if (previewData.length === 0) {
                showMessage('uploadMessage', 'No menu items to upload', 'error');
                return;
            }
            
            showLoading('uploadLoading', true);
            hideMessage('uploadMessage');
            
            try {
                // Send preview data as JSON instead of file
                const response = await fetch('https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat/menu', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        username: username,
                        menuItems: previewData
                    })
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    showMessage('uploadMessage', '✅ Success! Uploaded ' + (result.processedItems || previewData.length) + ' menu items for ' + username, 'success');
                    document.getElementById('uploadForm').reset();
                    fileLabel.textContent = '📁 Choose Excel file (.xlsx, .xls)';
                    fileLabel.classList.remove('file-selected');
                    hidePreview();
                } else {
                    showMessage('uploadMessage', '❌ Error: ' + (result.error || 'Upload failed'), 'error');
                }
            } catch (error) {
                console.error('Upload error:', error);
                showMessage('uploadMessage', '❌ Network error. Please try again.', 'error');
            } finally {
                showLoading('uploadLoading', false);
            }
        });
        
        // Menu upload form submission - Now uses preview method by default
        document.getElementById('uploadForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('menuUsername').value;
            const fileInput = document.getElementById('excelFile');
            const file = fileInput.files[0];
            
            if (!username) {
                showMessage('uploadMessage', 'Please enter a username', 'error');
                return;
            }
            
            if (!file) {
                showMessage('uploadMessage', 'Please select an Excel file', 'error');
                return;
            }
            
            // Validate file type
            const allowedTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 
                'application/vnd.ms-excel',
                'application/octet-stream' // Fallback for some systems
            ];
            
            const fileExtension = file.name.split('.').pop().toLowerCase();
            if (!allowedTypes.includes(file.type) && !['xlsx', 'xls'].includes(fileExtension)) {
                showMessage('uploadMessage', 'Please select a valid Excel file (.xlsx or .xls)', 'error');
                return;
            }
            
            // Use preview method - parse Excel file client-side
            try {
                showMessage('uploadMessage', '📊 Parsing Excel file...', 'info');
                
                // Parse Excel file using XLSX.js
                const reader = new FileReader();
                reader.onload = function(e) {
                    try {
                        const data = new Uint8Array(e.target.result);
                        const workbook = XLSX.read(data, { type: 'array' });
                        
                        // Get first worksheet
                        const firstSheetName = workbook.SheetNames[0];
                        const worksheet = workbook.Sheets[firstSheetName];
                        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                        
                        if (jsonData.length < 2) {
                            showMessage('uploadMessage', '❌ Excel file appears to be empty or has no data rows', 'error');
                            return;
                        }
                        
                        // Process Excel data
                        processExcelData(jsonData);
                        showPreview();
                        showMessage('uploadMessage', '✅ Excel file parsed successfully! Please review the data below and click "Confirm Upload" when ready.', 'success');
                        
                    } catch (error) {
                        console.error('Excel parsing error:', error);
                        showMessage('uploadMessage', '❌ Error parsing Excel file: ' + error.message, 'error');
                    }
                };
                
                reader.readAsArrayBuffer(file);
                
            } catch (error) {
                console.error('File reading error:', error);
                showMessage('uploadMessage', '❌ Error reading file: ' + error.message, 'error');
            }
        });
        
        function showLoading(loadingId, show) {
            const loading = document.getElementById(loadingId);
            const btnId = loadingId.replace('Loading', 'Btn');
            const btn = document.getElementById(btnId);
            
            if (show) {
                loading.style.display = 'block';
                btn.disabled = true;
                btn.textContent = '⏳ Processing...';
            } else {
                loading.style.display = 'none';
                btn.disabled = false;
                
                // Reset button text based on button type
                if (btnId === 'registerBtn') btn.textContent = '📝 Register User';
                else if (btnId === 'loginBtn') btn.textContent = '🔑 Login';
                else if (btnId === 'uploadBtn') btn.textContent = '📊 Parse & Preview Excel';
            }
        }
        
        function showMessage(messageId, text, type) {
            const message = document.getElementById(messageId);
            message.textContent = text;
            message.className = 'message ' + type;
            message.style.display = 'block';
            
            // Auto hide after 5 seconds
            setTimeout(() => {
                message.style.display = 'none';
            }, 5000);
        }
        
        function hideMessage(messageId) {
            const message = document.getElementById(messageId);
            message.style.display = 'none';
        }
    </script>
</body>
</html>
  `;

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/html',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,x-access-token',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
    },
    body: html
  };
}

// Import required modules
const AuthController = require('./controllers/AuthController');
const PaymentController = require('./controllers/PaymentController');
const MenuController = require('./controllers/MenuController');
const SyncController = require('./controllers/SyncController');
const EventController = require('./controllers/EventController');
const RevenueController = require('./controllers/RevenueController');
const { setCorsOrigin } = require('./utils/response');

// Initialize controllers
const authController = new AuthController();
const paymentController = new PaymentController();
const menuController = new MenuController();
const syncController = new SyncController();
const eventController = new EventController();
const revenueController = new RevenueController();

// Main Lambda handler
exports.handler = async (event) => {
  try {
    console.log('Event received:', JSON.stringify(event, null, 2));
    
    const { httpMethod, path, pathParameters, queryStringParameters, headers, body } = event;
    
    // Extract origin from request headers for CORS
    const requestOrigin = headers.origin || headers.Origin;
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001'
    ];
    
    // Use specific origin if it's in allowed list, otherwise reject
    const corsOrigin = allowedOrigins.includes(requestOrigin) ? requestOrigin : allowedOrigins[0];
    
    // SET CORS ORIGIN GLOBALLY for all responses
    setCorsOrigin(corsOrigin);
    
    console.log('=== AFTER PATH EXTRACTION ===');
    console.log('httpMethod:', httpMethod);
    console.log('path:', path);
    console.log('Request origin:', requestOrigin);
    console.log('CORS origin:', corsOrigin);
    
    // Handle CORS preflight requests
    if (httpMethod === 'OPTIONS') {
      console.log('=== OPTIONS REQUEST DETECTED ===');
      return createResponse(200, {}, corsOrigin);
    }
    
    // Route requests based on path and method
    console.log('Routing request - path:', path, 'method:', httpMethod);
    console.log('Path ends with /upload-form:', path.endsWith('/upload-form'));
    console.log('=== ABOUT TO START SWITCH STATEMENT ===');
    switch (true) {
      // Authentication endpoints
      case path === '/login' && httpMethod === 'POST':
        return await authController.login(event);
        
      case path === '/register' && httpMethod === 'POST':
        return await authController.register(event);
        
      // Event endpoints
      case path === '/create-event' && httpMethod === 'POST':
        return await eventController.createEvent(event);
        
      case path === '/events' && httpMethod === 'GET':
        return await eventController.getAllEvents(event);
        
      case path === '/event/{eventId}' && httpMethod === 'GET':
        return await eventController.getEventById(event);
        
      // Revenue breakdown endpoints (check these FIRST before general liverevenue)
      case path.startsWith('/liverevenue') && path.endsWith('/topups') && httpMethod === 'GET':
        return await revenueController.getTopupsByOperator(event);
        
      case path.startsWith('/liverevenue') && path.endsWith('/redemptions') && httpMethod === 'GET':
        return await revenueController.getRedemptionsByVendor(event);
        
      // Revenue general endpoint (checked last)
      case path.startsWith('/liverevenue') && httpMethod === 'GET':
        return await revenueController.getLiveRevenue(event);
        
      // Payment endpoints
      case path === '/create-order' && httpMethod === 'POST':
        return await paymentController.createOrder(event);
        
      case path === '/verify-payment' && httpMethod === 'POST':
        return await paymentController.verifyPayment(event);
        
      case path === '/payment/{paymentId}' && httpMethod === 'GET':
        return await paymentController.getPayment(event);
        
      case path === '/payment/{paymentId}/refund' && httpMethod === 'POST':
        return await paymentController.refundPayment(event);
        
      case path === '/my-transactions' && httpMethod === 'GET':
        return await paymentController.getMyTransactions(event);
        
      // Menu endpoints
      case path === '/menu' && httpMethod === 'POST':
        return await menuController.addMenuItem(event);
        
      case path === '/menu' && httpMethod === 'GET':
        return await menuController.getMenuItems(event);
        
      case path === '/menu/all' && httpMethod === 'GET':
        return await menuController.getAllMenuItems(event);
        
      case path === '/menu/{menuId}' && httpMethod === 'DELETE':
        return await menuController.deleteMenuItem(event);
        
      // Sync endpoints
      case path === '/sync' && httpMethod === 'POST':
        return await syncController.sync(event);
        
      case path === '/sync-batch' && httpMethod === 'POST':
        return await syncController.batchSync(event);
        
      case path === '/sync-topup-batch' && httpMethod === 'POST':
        return await syncController.topupBatchSync(event);
        
      // HTML upload form endpoint
      case path.endsWith('/upload-form') && httpMethod === 'GET':
        console.log('Calling getUploadForm()');
        const result = getUploadForm();
        console.log('getUploadForm result:', result);
        return result;
        
      // 404 - Endpoint not found
      default:
        return createResponse(404, {
          success: false,
          error: 'Endpoint not found',
          availableEndpoints: [
            'POST /login (User login)',
            'POST /register (User registration)',
            'POST /create-event (Create new event)',
            'GET /events (Get all events)',
            'GET /event/{eventId} (Get event details)',
            'GET /liverevenue/{eventId} (Get live revenue for event)',
            'GET /liverevenue/{eventId}/topups (Get topups breakdown by operator)',
            'GET /liverevenue/{eventId}/redemptions (Get redemptions breakdown by vendor)',
            'POST /create-order (Create payment order)',
            'POST /verify-payment (Verify payment)',
            'GET /payment/{paymentId} (Get payment details)',
            'POST /payment/{paymentId}/refund (Refund payment)',
            'GET /my-transactions (Get user transactions)',
            'POST /menu (Add menu item or upload Excel)',
            'GET /menu (Get user menu items)',
            'GET /menu/all?username=xxx (Get all menu items for user)',
            'POST /sync (Sync single transaction)',
            'POST /sync-batch (Sync batch of transactions)',
            'POST /sync-topup-batch (Sync batch of topup transactions)',
            'GET /upload-form (HTML form for Excel upload)'
          ]
        }, corsOrigin);
    }
  } catch (error) {
    console.error('Handler error:', error);
    return createResponse(500, {
      success: false,
      error: 'Internal server error'
    }, corsOrigin);
  }
};

// Helper function to create response
function createResponse(statusCode, body, origin) {
  // Only localhost origins allowed
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001'
  ];
  
  const corsOrigin = origin || allowedOrigins[0]; // Default to localhost:3000
  
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': corsOrigin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,x-access-token',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
    },
    body: JSON.stringify(body)
  };
}
