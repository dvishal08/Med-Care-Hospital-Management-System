const google = require('googlethis');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Medicine = require('./models/Medicine');

dotenv.config();

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

const medicinesToSearch = [
  { name: 'Paracetamol', query: 'Paracetamol 500mg tablet strip pack India' },
  { name: 'Dolo 650', query: 'Dolo 650 tablet strip micro labs medicine' },
  { name: 'Cetirizine', query: 'Cetirizine 10mg tablet strip cipla' },
  { name: 'Amoxicillin', query: 'Amoxicillin 500mg capsule strip medicine' },
  { name: 'Ibuprofen', query: 'Ibuprofen 400mg tablet strip medicine' },
  { name: 'Pantoprazole', query: 'Pantoprazole 40mg tablet strip medicine' },
  { name: 'Metformin', query: 'Metformin 500mg tablet strip glycomet' },
  { name: 'Atorvastatin', query: 'Atorvastatin 10mg tablet strip medicine' },
  { name: 'Vitamin C', query: 'Limcee Vitamin C chewable tablet strip' },
  { name: 'ORS', query: 'ORS powder sachet fdc' }
];

async function downloadImage(url, dest) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }, (res) => {
      // Handle redirects
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadImage(res.headers.location, dest).then(resolve).catch(reject);
      }
      
      if (res.statusCode === 200) {
        const file = fs.createWriteStream(dest);
        res.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve(true);
        });
      } else {
        reject(new Error(`Failed to download: ${res.statusCode}`));
      }
    }).on('error', (err) => {
      reject(err);
    });
  });
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const item of medicinesToSearch) {
      console.log(`Searching for: ${item.name}...`);
      try {
        const images = await google.image(item.query, { safe: false });
        if (images && images.length > 0) {
          let downloaded = false;
          // Try up to 5 images in case some links are broken
          for (let i = 0; i < Math.min(5, images.length); i++) {
            try {
              const imageUrl = images[i].url;
              if (imageUrl.includes('base64')) continue;
              
              const filename = `${item.name.replace(/\s+/g, '_').toLowerCase()}_real.jpg`;
              const destPath = path.join(uploadsDir, filename);
              
              await downloadImage(imageUrl, destPath);
              
              // Validate it's an actual image file (basic size check)
              const stats = fs.statSync(destPath);
              if (stats.size > 2000) {
                console.log(`✅ Downloaded real image for ${item.name} from ${new URL(imageUrl).hostname}`);
                await Medicine.findOneAndUpdate({ name: item.name }, { image: `/uploads/${filename}` });
                downloaded = true;
                break;
              } else {
                fs.unlinkSync(destPath);
              }
            } catch (err) {
              // Ignore and try next
            }
          }
          if (!downloaded) {
            console.log(`❌ All links failed for ${item.name}`);
          }
        }
      } catch (err) {
        console.error(`Error searching for ${item.name}:`, err.message);
      }
      
      // Delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('Finished updating all medicine images!');
    process.exit(0);
  } catch (err) {
    console.error('Fatal Error:', err);
    process.exit(1);
  }
}

run();
