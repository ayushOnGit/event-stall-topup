const fs = require('fs');

// Test base64 Excel upload
async function testBase64Upload() {
    try {
        console.log('Testing base64 Excel upload...');
        
        // Read the Excel file and convert to base64
        const fileBuffer = fs.readFileSync('sample-menu.xlsx');
        const base64Data = fileBuffer.toString('base64');
        
        console.log('File size:', fileBuffer.length, 'bytes');
        console.log('Base64 length:', base64Data.length, 'characters');
        console.log('Base64 first 50 chars:', base64Data.substring(0, 50));
        
        // Create the payload
        const payload = {
            username: 'testuser123',
            excelData: base64Data
        };
        
        console.log('Payload size:', JSON.stringify(payload).length, 'characters');
        
        // Test the API endpoint
        const response = await fetch('https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat/menu', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        console.log('Response status:', response.status);
        console.log('Response:', JSON.stringify(result, null, 2));
        
        return result;
    } catch (error) {
        console.error('Error testing base64 upload:', error);
        return null;
    }
}

// Run the test
testBase64Upload();



