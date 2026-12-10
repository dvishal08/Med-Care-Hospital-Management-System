const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const supabase = require('../config/supabaseClient');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Images only (jpeg, jpg, png, webp)'));
  }
});

// Helper to map IDs and images for frontend compatibility
const mapMedicine = (med) => {
  if (!med) return med;

  // Dynamically assign unique image path if not set or empty
  let image = med.image;
  if (!image) {
    const formattedName = med.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    image = `/uploads/${formattedName}_real.jpg`;
  }

  return {
    ...med,
    image,
    _id: med.id, // Ensure both exist
    id: med.id
  };
};

// GET all medicines (with optional search query)
router.get('/', async (req, res) => {
  try {
    const q = req.query.q || req.query.search;
    let query = supabase.from('medicines').select('*');
    
    if (q) {
      query = query.or(`name.ilike.%${q}%,genericName.ilike.%${q}%,nameTa.ilike.%${q}%,genericNameTa.ilike.%${q}%`);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    const mappedData = data ? data.map(mapMedicine) : [];
    res.json(mappedData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET single medicine
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase.from('medicines').select('*').eq('id', req.params.id).single();
    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({ message: 'Medicine not found' });
      }
      throw error;
    }
    res.json(mapMedicine(data));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST scan text (extract medicine name and lookup/analyze)
router.post('/scan', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim() === '') {
      return res.status(400).json({ message: 'No text scanned' });
    }

    console.log(`Processing scanned text: "${text.substring(0, 100)}..."`);
    const cleanText = text.toUpperCase();

    // 1. Fetch all medicines in database to perform fuzzy local matches
    const { data: medicines, error } = await supabase.from('medicines').select('*');
    if (error) throw error;
    
    let match = null;

    // Direct substring or fuzzy matching
    for (const med of medicines) {
      const medNameUpper = med.name.toUpperCase();
      const genericUpper = med.genericName.toUpperCase();
      const nameTaUpper = med.nameTa.toUpperCase();
      const genericTaUpper = med.genericNameTa.toUpperCase();
      
      // If the OCR text contains the medicine name
      if (
        cleanText.includes(medNameUpper) || 
        cleanText.replace(/[-\s]/g, '').includes(medNameUpper.replace(/[-\s]/g, '')) ||
        cleanText.includes(nameTaUpper) || 
        cleanText.replace(/[-\s]/g, '').includes(nameTaUpper.replace(/[-\s]/g, ''))
      ) {
        match = med;
        break;
      }
      // Check generic name matching
      if (
        (cleanText.includes(genericUpper) && genericUpper.length > 3) ||
        (cleanText.includes(genericTaUpper) && genericTaUpper.length > 3)
      ) {
        match = med;
        break;
      }
    }

    if (match) {
      console.log(`Found direct database match: ${match.name}`);
      return res.json({ matchType: 'database', medicine: mapMedicine(match) });
    }

    // 2. If no direct match is found, try to see if any word in cleanText is close to a medicine name
    const words = cleanText.split(/[^\w\u0B80-\u0BFF]+/).filter(w => w.length >= 3);
    for (const word of words) {
      const closeMatch = medicines.find(m => 
        m.name.toUpperCase().includes(word) || 
        word.includes(m.name.toUpperCase()) ||
        m.nameTa.toUpperCase().includes(word) || 
        word.includes(m.nameTa.toUpperCase())
      );
      if (closeMatch) {
        console.log(`Found partial word match: ${closeMatch.name} for word: ${word}`);
        return res.json({ matchType: 'fuzzy', medicine: mapMedicine(closeMatch) });
      }
    }

    // 3. Fallback: If AI is configured, let the AI route do dynamic analysis,
    res.status(404).json({
      message: 'Medicine not found in our database. You can search manually or add it in the Admin Panel.',
      scannedText: text,
      suggestions: medicines.slice(0, 3).map(m => ({ id: m.id, _id: m.id, name: m.name }))
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST add new medicine (Admin)
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const medData = req.body;
    
    // Parse JSON details if they come as strings
    let detailsEn = medData.detailsEn;
    let detailsTa = medData.detailsTa;
    if (typeof detailsEn === 'string') detailsEn = JSON.parse(detailsEn);
    if (typeof detailsTa === 'string') detailsTa = JSON.parse(detailsTa);

    const imagePath = req.file ? `/uploads/${req.file.filename}` : '';

    const { data, error } = await supabase.from('medicines').insert([
      {
        name: medData.name,
        nameTa: medData.nameTa,
        genericName: medData.genericName,
        genericNameTa: medData.genericNameTa,
        manufacturer: medData.manufacturer,
        manufacturerTa: medData.manufacturerTa,
        price: Number(medData.price),
        isDangerous: medData.isDangerous === 'true' || medData.isDangerous === true,
        image: imagePath,
        detailsEn,
        detailsTa
      }
    ]).select().single();

    if (error) throw error;
    res.status(201).json(mapMedicine(data));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT update medicine (Admin)
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const medData = req.body;
    
    let detailsEn = medData.detailsEn;
    let detailsTa = medData.detailsTa;
    if (typeof detailsEn === 'string') detailsEn = JSON.parse(detailsEn);
    if (typeof detailsTa === 'string') detailsTa = JSON.parse(detailsTa);

    const updateObj = {
      name: medData.name,
      nameTa: medData.nameTa,
      genericName: medData.genericName,
      genericNameTa: medData.genericNameTa,
      manufacturer: medData.manufacturer,
      manufacturerTa: medData.manufacturerTa,
      price: Number(medData.price),
      isDangerous: medData.isDangerous === 'true' || medData.isDangerous === true,
      detailsEn,
      detailsTa
    };

    if (req.file) {
      updateObj.image = `/uploads/${req.file.filename}`;
    }

    const { data, error } = await supabase.from('medicines').update(updateObj).eq('id', req.params.id).select().single();
    
    if (error) {
      if (error.code === 'PGRST116') {
         return res.status(404).json({ message: 'Medicine not found' });
      }
      throw error;
    }
    
    res.json(mapMedicine(data));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE medicine (Admin)
router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase.from('medicines').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ message: 'Medicine deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
