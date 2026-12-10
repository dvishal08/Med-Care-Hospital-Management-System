const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const Medicine = require('./models/Medicine');

dotenv.config();

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Map the generated images
const images = {
  pain: 'C:\\Users\\dvish_8azgmvg\\.gemini\\antigravity-ide\\brain\\06d6d9f7-f0b9-4b33-a5c7-af8d927627f3\\painkiller_strip_1779466602024.png',
  antibiotic: 'C:\\Users\\dvish_8azgmvg\\.gemini\\antigravity-ide\\brain\\06d6d9f7-f0b9-4b33-a5c7-af8d927627f3\\antibiotic_capsules_1779466625391.png',
  allergy: 'C:\\Users\\dvish_8azgmvg\\.gemini\\antigravity-ide\\brain\\06d6d9f7-f0b9-4b33-a5c7-af8d927627f3\\allergy_pills_1779466640489.png',
  vitamin: 'C:\\Users\\dvish_8azgmvg\\.gemini\\antigravity-ide\\brain\\06d6d9f7-f0b9-4b33-a5c7-af8d927627f3\\vitamin_bottle_1779466657417.png'
};

// Copy images to backend uploads folder
Object.entries(images).forEach(([key, srcPath]) => {
  if (fs.existsSync(srcPath)) {
    const destPath = path.join(uploadsDir, `${key}.png`);
    fs.copyFileSync(srcPath, destPath);
    console.log(`Copied ${key}.png to uploads directory`);
  }
});

const map = {
  'Paracetamol': '/uploads/pain.png',
  'Dolo 650': '/uploads/pain.png',
  'Ibuprofen': '/uploads/pain.png',
  'Amoxicillin': '/uploads/antibiotic.png',
  'Cetirizine': '/uploads/allergy.png',
  'Metformin': '/uploads/allergy.png',
  'Atorvastatin': '/uploads/allergy.png',
  'Pantoprazole': '/uploads/allergy.png',
  'Vitamin C': '/uploads/vitamin.png',
  'ORS': '/uploads/vitamin.png'
};

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    for (const [name, imgUrl] of Object.entries(map)) {
      const result = await Medicine.findOneAndUpdate({ name }, { image: imgUrl }, { new: true });
      if (result) {
        console.log(`✅ Updated image for ${name}`);
      } else {
        console.log(`⚠️ Medicine not found in DB: ${name}`);
      }
    }
    
    console.log('Database updated successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

run();
