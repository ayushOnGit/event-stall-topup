const XLSX = require('xlsx');
const fs = require('fs');

// Test different ways of reading the Excel file
function testXlsxReading() {
    try {
        console.log('Testing XLSX reading methods...');
        
        const fileBuffer = fs.readFileSync('sample-menu.xlsx');
        console.log('Original file buffer length:', fileBuffer.length);
        console.log('Original file buffer first 10 bytes:', fileBuffer.slice(0, 10));
        
        // Test 1: Direct buffer reading
        try {
            const workbook1 = XLSX.read(fileBuffer, { type: 'buffer' });
            console.log('✅ Direct buffer reading: SUCCESS');
            console.log('   Sheet names:', workbook1.SheetNames);
        } catch (error) {
            console.log('❌ Direct buffer reading: FAILED -', error.message);
        }
        
        // Test 2: Array reading
        try {
            const workbook2 = XLSX.read(fileBuffer, { type: 'array' });
            console.log('✅ Array reading: SUCCESS');
            console.log('   Sheet names:', workbook2.SheetNames);
        } catch (error) {
            console.log('❌ Array reading: FAILED -', error.message);
        }
        
        // Test 3: Base64 reading
        try {
            const base64 = fileBuffer.toString('base64');
            const workbook3 = XLSX.read(base64, { type: 'base64' });
            console.log('✅ Base64 reading: SUCCESS');
            console.log('   Sheet names:', workbook3.SheetNames);
        } catch (error) {
            console.log('❌ Base64 reading: FAILED -', error.message);
        }
        
        // Test 4: Binary reading
        try {
            const binary = fileBuffer.toString('binary');
            const workbook4 = XLSX.read(binary, { type: 'binary' });
            console.log('✅ Binary reading: SUCCESS');
            console.log('   Sheet names:', workbook4.SheetNames);
        } catch (error) {
            console.log('❌ Binary reading: FAILED -', error.message);
        }
        
        // Test 5: String reading
        try {
            const string = fileBuffer.toString('latin1');
            const workbook5 = XLSX.read(string, { type: 'string' });
            console.log('✅ String reading: SUCCESS');
            console.log('   Sheet names:', workbook5.SheetNames);
        } catch (error) {
            console.log('❌ String reading: FAILED -', error.message);
        }
        
    } catch (error) {
        console.error('Error in test:', error);
    }
}

testXlsxReading();



