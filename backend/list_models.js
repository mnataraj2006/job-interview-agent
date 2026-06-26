const https = require('https');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, './.env') });

const key = process.env.OPENAI_API_KEY;
const urlString = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

console.log('Listing available models...');

const url = new URL(urlString);

const options = {
  hostname: url.hostname,
  path: url.pathname + url.search,
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('HTTP Status Code:', res.statusCode);
    try {
      const parsed = JSON.parse(data);
      const names = parsed.models ? parsed.models.map(m => m.name) : [];
      const filtered = names.filter(n => n.includes('gemini') || n.includes('flash'));
      console.log('Filtered Models:', filtered);
    } catch {
      console.log('Raw Response Body:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('Request Error:', e);
});

req.end();
