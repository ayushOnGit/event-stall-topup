const Busboy = require('busboy');
const fs = require('fs');
const XLSX = require('xlsx');

// Simulate Lambda event structure
function createMockEvent() {
    // Read the actual file content as it would come from Lambda
    const fileBuffer = fs.readFileSync('sample-menu.xlsx');
    
    // Create a mock multipart body (this is what Lambda receives)
    const boundary = '----WebKitFormBoundaryTest123';
    const multipartBody = [
        `--${boundary}`,
        'Content-Disposition: form-data; name="file"; filename="sample-menu.xlsx"',
        'Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        '',
        fileBuffer.toString('binary'), // This is the key - how Lambda receives binary data
        `--${boundary}`,
        'Content-Disposition: form-data; name="username"',
        '',
        'testuser123',
        `--${boundary}--`
    ].join('\r\n');
    
    return {
        headers: {
            'content-type': `multipart/form-data; boundary=${boundary}`
        },
        body: multipartBody,
        isBase64Encoded: false
    };
}

// Test busboy parsing
function testBusboyParsing() {
    return new Promise((resolve) => {
        try {
            console.log('Testing busboy parsing...');
            
            const event = createMockEvent();
            const contentType = event.headers['content-type'];
            const busboy = Busboy({ headers: { 'content-type': contentType } });
            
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
            
            busboy.on('finish', () => {
                try {
                    console.log('Busboy parsing finished');
                    console.log('File buffer length:', fileBuffer ? fileBuffer.length : 'null');
                    console.log('File buffer first 10 bytes:', fileBuffer ? fileBuffer.slice(0, 10) : 'null');
                    
                    if (fileBuffer) {
                        // Try to read with XLSX
                        const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
                        console.log('Excel file read successfully!');
                        console.log('Sheet names:', workbook.SheetNames);
                        
                        const firstSheetName = workbook.SheetNames[0];
                        const worksheet = workbook.Sheets[firstSheetName];
                        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                        
                        console.log('Parsed data rows:', jsonData.length);
                        console.log('First row:', jsonData[0]);
                        console.log('Second row:', jsonData[1]);
                        
                        resolve({ success: true, data: jsonData });
                    } else {
                        resolve({ success: false, error: 'No file buffer' });
                    }
                } catch (error) {
                    console.error('Error processing file:', error);
                    resolve({ success: false, error: error.message });
                }
            });
            
            busboy.on('error', (error) => {
                console.error('Busboy error:', error);
                resolve({ success: false, error: error.message });
            });
            
            // Write the body to busboy
            busboy.write(event.body, 'binary');
            busboy.end();
            
        } catch (error) {
            console.error('Error setting up busboy:', error);
            resolve({ success: false, error: error.message });
        }
    });
}

// Run the test
async function runTest() {
    console.log('=== Lambda Simulation Test ===\n');
    
    const result = await testBusboyParsing();
    
    console.log('\n=== Results ===');
    console.log('Success:', result.success);
    if (result.error) {
        console.log('Error:', result.error);
    } else {
        console.log('Data parsed successfully!');
    }
}

runTest();



