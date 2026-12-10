const { spawn } = require('child_process');
const http = require('http');

const PORT = 5000;
let serverProcess = null;

// Helper to make HTTP request
const request = (method, path, body = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            body: JSON.parse(data),
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            body: data,
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

// Check if server is already running
const isServerRunning = () => {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${PORT}/`, (res) => {
      resolve(true);
    });
    req.on('error', () => {
      resolve(false);
    });
  });
};

// Start backend server
const startServer = () => {
  return new Promise((resolve, reject) => {
    console.log('🚀 Server is not running. Launching backend server...');
    serverProcess = spawn('node', ['server.js'], {
      cwd: __dirname,
      stdio: 'inherit',
    });

    // Wait for the server to spin up
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      const running = await isServerRunning();
      if (running) {
        clearInterval(interval);
        console.log('✅ Server launched successfully.');
        resolve();
      } else if (attempts >= 10) {
        clearInterval(interval);
        reject(new Error('Server failed to start after 10 attempts.'));
      }
    }, 1000);
  });
};

const runTests = async () => {
  console.log('🧪 Starting API Verification Tests...\n');
  let passed = 0;
  let failed = 0;

  // Test 1: Fetch all medicines
  try {
    const res = await request('GET', '/api/medicines');
    if (res.statusCode === 200 && Array.isArray(res.body) && res.body.length >= 1) {
      console.log('✅ Test 1 Passed: Retrieved all medicines successfully.');
      const first = res.body[0];
      if (first.id && first._id && first.id === first._id) {
        console.log(`   - Verified dual ID mapping: id="${first.id}", _id="${first._id}"`);
        passed++;
      } else {
        console.log('   ❌ Test 1 Failed: Dual ID mapping is invalid.');
        failed++;
      }
    } else {
      console.log(`❌ Test 1 Failed: Status=${res.statusCode}`);
      failed++;
    }
  } catch (err) {
    console.log('❌ Test 1 Failed with error:', err.message);
    failed++;
  }

  // Test 2: Search medicines using "search" param
  try {
    const res = await request('GET', '/api/medicines?search=paracetamol');
    if (
      res.statusCode === 200 &&
      Array.isArray(res.body) &&
      res.body.some((m) => m.name.toLowerCase().includes('paracetamol'))
    ) {
      console.log(`✅ Test 2 Passed: Search filtered by "search" query successfully. Found: ${res.body.map(m => m.name).join(', ')}`);
      passed++;
    } else {
      console.log(`❌ Test 2 Failed: Search parameter did not filter successfully. Status=${res.statusCode}`);
      failed++;
    }
  } catch (err) {
    console.log('❌ Test 2 Failed with error:', err.message);
    failed++;
  }

  // Test 3: Chatbot Endpoint
  try {
    const res = await request('POST', '/api/ai/chat', {
      message: 'Is this safe for children?',
      medicineContext: { id: '1', _id: '1' }
    });
    if (res.statusCode === 200 && res.body && res.body.response) {
      console.log('✅ Test 3 Passed: AI Chatbot returned response successfully.');
      console.log(`   - Reply Snippet: "${res.body.response.substring(0, 100).replace(/\n/g, ' ')}..."`);
      passed++;
    } else {
      console.log(`❌ Test 3 Failed: Chatbot endpoint error. Status=${res.statusCode}`);
      failed++;
    }
  } catch (err) {
    console.log('❌ Test 3 Failed with error:', err.message);
    failed++;
  }

  // Test 4: OCR Scanner Matching
  try {
    const res = await request('POST', '/api/medicines/scan', {
      text: 'AMOXICILLIN 500mg'
    });
    if (res.statusCode === 200 && res.body && res.body.medicine) {
      console.log(`✅ Test 4 Passed: OCR label scanner matched text and returned medicine: "${res.body.medicine.name}"`);
      passed++;
    } else {
      console.log(`❌ Test 4 Failed: OCR scanner match error. Status=${res.statusCode}`);
      failed++;
    }
  } catch (err) {
    console.log('❌ Test 4 Failed with error:', err.message);
    failed++;
  }

  console.log(`\n📊 Test Results: ${passed} Passed, ${failed} Failed.`);
  return failed === 0;
};

const main = async () => {
  const alreadyRunning = await isServerRunning();
  if (!alreadyRunning) {
    try {
      await startServer();
    } catch (err) {
      console.error('❌ Failed to start test environment:', err.message);
      process.exit(1);
    }
  } else {
    console.log('🔌 Server is already running. Testing active instance...');
  }

  const success = await runTests();

  if (serverProcess) {
    console.log('Shutting down test server...');
    serverProcess.kill();
  }

  process.exit(success ? 0 : 1);
};

main();
