const XLSX = require('xlsx');
const fs = require('fs');

// Test Excel file reading locally
function testExcelReading() {
    try {
        console.log('Testing Excel file reading locally...');
        
        // Read the sample Excel file
        const fileBuffer = fs.readFileSync('sample-menu.xlsx');
        console.log('File buffer length:', fileBuffer.length);
        console.log('File buffer first 10 bytes:', fileBuffer.slice(0, 10));
        console.log('File buffer last 10 bytes:', fileBuffer.slice(-10));
        
        // Try to read with XLSX
        const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
        console.log('Workbook sheet names:', workbook.SheetNames);
        
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        console.log('Excel data parsed successfully!');
        console.log('Number of rows:', jsonData.length);
        console.log('First row (headers):', jsonData[0]);
        console.log('Second row (data):', jsonData[1]);
        
        return true;
    } catch (error) {
        console.error('Error reading Excel file:', error);
        return false;
    }
}

// Test multipart parsing simulation
function testMultipartParsing() {
    try {
        console.log('\nTesting multipart parsing simulation...');
        
        const fileBuffer = fs.readFileSync('sample-menu.xlsx');
        
        // Simulate what happens in Lambda - convert to string and back
        const asString = fileBuffer.toString('latin1');
        const backToBuffer = Buffer.from(asString, 'latin1');
        
        console.log('Original buffer length:', fileBuffer.length);
        console.log('Converted back buffer length:', backToBuffer.length);
        console.log('Buffers equal:', fileBuffer.equals(backToBuffer));
        
        // Try to read the converted buffer
        const workbook = XLSX.read(backToBuffer, { type: 'buffer' });
        console.log('Converted buffer read successfully!');
        
        return true;
    } catch (error) {
        console.error('Error with converted buffer:', error);
        return false;
    }
}

// Run tests
console.log('=== Excel Upload Debug Test ===\n');

const test1 = testExcelReading();
const test2 = testMultipartParsing();

console.log('\n=== Results ===');
console.log('Direct Excel reading:', test1 ? 'PASS' : 'FAIL');
console.log('Multipart simulation:', test2 ? 'PASS' : 'FAIL');



