const https = require('https');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, './.env') });

const key = process.env.OPENAI_API_KEY;
const urlString = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;

console.log('Sending native HTTPS POST request to Gemini...');

const url = new URL(urlString);
const payload = JSON.stringify({
  contents: [{ parts: [{ text: 'Say hello' }] }]
});

const options = {
  hostname: url.hostname,
  path: url.pathname + url.search,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('HTTP Status Code:', res.statusCode);
    console.log('Response Headers:', res.headers);
    try {
      const parsed = JSON.parse(data);
      console.log('Response Body:', JSON.stringify(parsed, null, 2));
    } catch {
      console.log('Raw Response Body:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('Request Error:', e);
});

req.write(payload);
req.end();
