// Convert Excel file to base64 and upload
const fs = require('fs');

async function uploadExcelAsBase64() {
    try {
        // Read your Excel file
        const fileBuffer = fs.readFileSync('your-file.xlsx'); // Replace with your file path
        const base64Data = fileBuffer.toString('base64');
        
        console.log('File size:', fileBuffer.length, 'bytes');
        console.log('Base64 length:', base64Data.length, 'characters');
        
        // Upload via base64 API
        const response = await fetch('https://kiis0e7lfj.execute-api.ap-south-1.amazonaws.com/uat/menu', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: 'your-username', // Replace with your username
                excelData: base64Data
            })
        });
        
        const result = await response.json();
        console.log('Upload result:', result);
        
        return result;
    } catch (error) {
        console.error('Error:', error);
    }
}

// Run the upload
uploadExcelAsBase64();



