const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const supabase = require('../config/supabaseClient');

// Initialize Gemini if API key is present
let genAI = null;
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE') {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('Gemini AI initialized successfully.');
  } catch (error) {
    console.error('Failed to initialize Gemini AI:', error.message);
  }
} else {
  console.log('Gemini API key not found. Operating with high-fidelity Mock AI engine.');
}

// 1. Chatbot Endpoint
router.post('/chat', async (req, res) => {
  try {
    const { message, language } = req.body;
    let medicineId = req.body.medicineId;
    
    // Extensively extract medicine ID from any potential location
    if (!medicineId && req.body.medicineContext) {
      medicineId = req.body.medicineContext.id || req.body.medicineContext._id;
    }
    
    const isTamil = language === 'ta';

    if (!message || message.trim() === '') {
      return res.status(400).json({ message: 'Message is required' });
    }

    let medicineContext = null;
    if (medicineId) {
      const { data, error } = await supabase.from('medicines').select('*').eq('id', medicineId).single();
      if (!error && data) {
        medicineContext = data;
      }
    }

    // --- CASE A: Live Gemini AI Query ---
    if (genAI) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        
        let prompt = `You are a professional medical assistant chatbot.
Answer the user's question about medicines.
Keep the answer concise, easy to understand, and helpful.
Answer in the requested language: ${isTamil ? 'Tamil (தமிழ்)' : 'English'}.
Always include a disclaimer: "This is for informational purposes only. Consult a doctor before making medical decisions." (in the target language).

`;

        if (medicineContext) {
          prompt += `Here is the current medicine context details in database:
Name: ${medicineContext.name}
Generic Name: ${medicineContext.genericName}
Manufacturer: ${medicineContext.manufacturer}
Price: Rs. ${medicineContext.price}
Dangerous Warning Status: ${medicineContext.isDangerous ? 'Dangerous / Prescription Only' : 'Over the counter'}

English details:
- Usage: ${medicineContext.detailsEn.usage}
- Dosage: ${medicineContext.detailsEn.dosage}
- Side Effects: ${medicineContext.detailsEn.sideEffects}
- Warnings: ${medicineContext.detailsEn.warnings}
- Pregnancy Safety: ${medicineContext.detailsEn.pregnancySafety}
- Age Limit: ${medicineContext.detailsEn.ageLimit}
- Food Relation: ${medicineContext.detailsEn.foodRelation}
- How it Works: ${medicineContext.detailsEn.howItWorks}

Tamil details:
- Usage: ${medicineContext.detailsTa.usage}
- Dosage: ${medicineContext.detailsTa.dosage}
- Side Effects: ${medicineContext.detailsTa.sideEffects}
- Warnings: ${medicineContext.detailsTa.warnings}
- Pregnancy Safety: ${medicineContext.detailsTa.pregnancySafety}
- Age Limit: ${medicineContext.detailsTa.ageLimit}
- Food Relation: ${medicineContext.detailsTa.foodRelation}
- How it Works: ${medicineContext.detailsTa.howItWorks}

`;
        }

        prompt += `User Question: "${message}"\nResponse:`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        return res.json({ response: responseText, isMock: false });
      } catch (geminiError) {
        console.error('Gemini call failed, falling back to mock:', geminiError.message);
      }
    }

    // --- CASE B: Mock AI Fallback (Local database-informed answers) ---
    console.log('Using Mock AI fallback for chat');
    const msgLower = message.toLowerCase();
    let reply = '';

    if (medicineContext) {
      const name = isTamil ? medicineContext.nameTa : medicineContext.name;
      const generic = isTamil ? medicineContext.genericNameTa : medicineContext.genericName;
      const manufacturer = isTamil ? medicineContext.manufacturerTa : medicineContext.manufacturer;
      const details = isTamil ? medicineContext.detailsTa : medicineContext.detailsEn;

      if (msgLower.includes('price') || msgLower.includes('cost') || msgLower.includes('விலை') || msgLower.includes('மதிப்பு') || msgLower.includes('எவ்வளவு') || msgLower.includes('ரூபாய்')) {
        reply = isTamil
          ? `${name} மருந்தின் விலை: ரூ. ${medicineContext.price} ஆகும்.`
          : `The price of ${name} is Rs. ${medicineContext.price}.`;
      } else if (msgLower.includes('side effect') || msgLower.includes('பக்க விளைவு') || msgLower.includes('விளைவுகள்')) {
        reply = isTamil 
          ? `${name} மருந்தின் பக்க விளைவுகள்: ${details.sideEffects}`
          : `Common side effects of ${name}: ${details.sideEffects}`;
      } else if (msgLower.includes('food') || msgLower.includes('meal') || msgLower.includes('eat') || msgLower.includes('சாப்பாடு') || msgLower.includes('உணவு') || msgLower.includes('உட்கொள்ள')) {
        reply = isTamil
          ? `${name} மருந்தின் உணவுடனான தொடர்பு: ${details.foodRelation}`
          : `Food relation guidelines for ${name}: ${details.foodRelation}`;
      } else if (msgLower.includes('how it work') || msgLower.includes('how does it work') || msgLower.includes('mechanism') || msgLower.includes('செயல்படும் விதம்') || msgLower.includes('எப்படி வேலை செய்கிறது') || msgLower.includes('செயல்பாடு') || msgLower.includes('வேலை')) {
        reply = isTamil
          ? `${name} வேலை செய்யும் முறை: ${details.howItWorks}`
          : `How ${name} works (mechanism): ${details.howItWorks}`;
      } else if (msgLower.includes('child') || msgLower.includes('baby') || msgLower.includes('குழந்தை') || msgLower.includes('வயது')) {
        reply = isTamil
          ? `${name} குழந்தைகளுக்கான பயன்பாடு: ${details.ageLimit}`
          : `Children and age guidelines for ${name}: ${details.ageLimit}`;
      } else if (msgLower.includes('pregnancy') || msgLower.includes('pregnant') || msgLower.includes('கர்ப்பிணி') || msgLower.includes('தாய்')) {
        reply = isTamil
          ? `கர்ப்ப காலத்தில் பாதுகாப்பு: ${details.pregnancySafety}`
          : `Pregnancy safety status for ${name}: ${details.pregnancySafety}`;
      } else if (msgLower.includes('dosage') || msgLower.includes('அளவு')) {
        reply = isTamil
          ? `${name} மருந்தின் பரிந்துரைக்கப்பட்ட அளவு: ${details.dosage}`
          : `Recommended dosage for ${name}: ${details.dosage}`;
      } else if (msgLower.includes('dangerous') || msgLower.includes('ஆபத்து') || msgLower.includes('எச்சரிக்கை')) {
        reply = isTamil
          ? `எச்சரிக்கை: ${details.warnings}`
          : `Precautions & Warnings for ${name}: ${details.warnings}`;
      } else {
        reply = isTamil
          ? `${name} ஒரு ${generic} ஆகும். இது தயாரிக்கப்படுவது: ${manufacturer}. இது முக்கியமாக இதற்காகப் பயன்படுத்தப்படுகிறது: ${details.usage}. வேறு ஏதேனும் கேள்விகள் இருந்தால் கேளுங்கள்!`
          : `${name} is generic ${generic}, manufactured by ${manufacturer}. It is mainly used for: ${details.usage}. Let me know if you have other specific questions!`;
      }
    } else {
      // General question without specific medicine selected
      if (msgLower.includes('dolo') || msgLower.includes('டோலோ')) {
        reply = isTamil
          ? `டோலோ 650 (Dolo 650) என்பது காய்ச்சல் மற்றும் வலியை தணிக்க பயன்படும் பாராசிடமால் மாத்திரை ஆகும். இதை ஒரு நாளைக்கு 4 முறைக்கு மேல் எடுக்கக் கூடாது.`
          : `Dolo 650 is a popular Paracetamol formulation used to treat pain and reduce fever. Do not exceed 4 tablets in 24 hours.`;
      } else if (msgLower.includes('paracetamol') || msgLower.includes('பாராசிடமால்')) {
        reply = isTamil
          ? `பாராசிடமால் காய்ச்சல் மற்றும் வலியை குணப்படுத்த பயன்படுகிறது. இது கல்லீரலை பாதிக்காமல் இருக்க சரியான அளவில் மட்டுமே பயன்படுத்த வேண்டும்.`
          : `Paracetamol is used widely for fever and mild to moderate pain relief. Please do not overdose as it can affect the liver.`;
      } else {
        reply = isTamil
          ? `வணக்கம்! நான் உங்கள் மெடிவெர்ஸ் மருத்துவ உதவியாளர். நீங்கள் குறிப்பிட்ட ஒரு மருந்தை தேர்ந்தெடுத்து அது உணவுடன் எடுக்கலாமா, பக்க விளைவுகள் என்ன போன்ற கேள்விகளைக் கேட்கலாம்.`
          : `Hello! I am your MediVerse medical assistant. Select a medicine and ask me questions about its side effects, dosage, pregnancy safety, or how to take it.`;
      }
    }

    // Add general warning footer
    const footer = isTamil 
      ? `\n\n⚠️ குறிப்பு: இந்தத் தகவல் பொதுவான கல்வி நோக்கங்களுக்காக மட்டுமே. மருந்தை உட்கொள்ளும் முன் மருத்துவரை அணுகவும்.`
      : `\n\n⚠️ Disclaimer: This information is for educational purposes only. Please consult a doctor before consuming any medication.`;
    
    return res.json({ response: reply + footer, isMock: true });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. Parse raw scanned text with Gemini AI (or mock analysis)
router.post('/analyze-raw', async (req, res) => {
  try {
    const { text, language } = req.body;
    if (!text || text.trim() === '') {
      return res.status(400).json({ message: 'Scanned text is required' });
    }

    const isTamil = language === 'ta';

    // --- CASE A: Live Gemini AI Analysis ---
    if (genAI) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `You are an expert pharmacist and OCR analyzer.
We scanned a medicine label and extracted this raw text: "${text}".
Identify the medicine name and generate details in BOTH English and Tamil.
Respond ONLY with a valid JSON block containing these exact keys. Do not include markdown wraps like \`\`\`json.
{
  "name": "Identified Medicine Name",
  "nameTa": "Identified Medicine Name in Tamil",
  "genericName": "Active Ingredient / Generic Name",
  "genericNameTa": "Active Ingredient / Generic Name in Tamil",
  "manufacturer": "Manufacturer name if visible, or Unknown",
  "manufacturerTa": "Manufacturer name in Tamil or Unknown",
  "price": 100, // estimated price in INR
  "isDangerous": false, // true if it is an antibiotic, high-potency drug, or has dangerous side effects
  "detailsEn": {
    "usage": "Use cases",
    "dosage": "Typical adult dosage guidelines",
    "sideEffects": "Common side effects",
    "warnings": "Important warning / contraindications",
    "ageLimit": "Age restrictions",
    "pregnancySafety": "Is it safe during pregnancy",
    "storageInstructions": "How to store",
    "expiryAwareness": "Important details about expiry date",
    "foodRelation": "Food relationship guidelines (e.g. Take before or after meals)",
    "howItWorks": "Mechanism of action / how it works chemically",
    "bodyImpact": "Identify one of: 'brain', 'digestive', 'respiratory', 'circulatory'"
  },
  "detailsTa": {
    "usage": "பயன்கள் (in Tamil)",
    "dosage": "பரிந்துரைக்கப்பட்ட அளவு (in Tamil)",
    "sideEffects": "பக்க விளைவுகள் (in Tamil)",
    "warnings": "எச்சரிக்கைகள் (in Tamil)",
    "ageLimit": "வயது வரம்பு (in Tamil)",
    "pregnancySafety": "கர்ப்பகால பாதுகாப்பு (in Tamil)",
    "storageInstructions": "சேமிப்பு வழிமுறைகள் (in Tamil)",
    "expiryAwareness": "காலாவதி விழிப்புணர்வு (in Tamil)",
    "foodRelation": "உணவுடனான தொடர்பு (in Tamil)",
    "howItWorks": "வேலை செய்யும் முறை (in Tamil)",
    "bodyImpact": "Identify one of: 'brain', 'digestive', 'respiratory', 'circulatory'"
  }
}`;

        const result = await model.generateContent(prompt);
        let rawResponse = result.response.text().trim();
        
        // Clean markdown code blocks if any
        if (rawResponse.startsWith('```json')) {
          rawResponse = rawResponse.substring(7, rawResponse.length - 3);
        } else if (rawResponse.startsWith('```')) {
          rawResponse = rawResponse.substring(3, rawResponse.length - 3);
        }

        const analyzedMed = JSON.parse(rawResponse);
        return res.json({ matchType: 'ai_analysis', medicine: analyzedMed });
      } catch (geminiError) {
        console.error('Gemini analysis failed, falling back to mock:', geminiError.message);
      }
    }

    // --- CASE B: Mock AI Fallback Analysis ---
    // If Gemini is not set up, let's extract words and see if we can generate a beautiful dynamic Mock profile for commonly searched drugs!
    const cleanText = text.toUpperCase();
    let detectedName = 'Unknown Medicine';
    let detectedNameTa = 'தெரியாத மருந்து';
    let generic = 'Unknown Active Ingredient';
    let genericTa = 'தெரியாத செயலில் உள்ள மூலப்பொருள்';
    let manufacturer = 'Global Pharma Ltd';
    let manufacturerTa = 'குளோபல் பார்மா லிமிடெட்';
    let impact = 'brain';
    let price = 120;
    let isDangerous = false;

    if (cleanText.includes('PARACETAMOL') || cleanText.includes('DOLO') || cleanText.includes('TYLENOL') || cleanText.includes('CROCIN')) {
      detectedName = cleanText.includes('DOLO') ? 'Dolo 650' : 'Paracetamol';
      detectedNameTa = cleanText.includes('DOLO') ? 'டோலோ 650' : 'பாரசிடமால்';
      generic = 'Paracetamol / Acetaminophen';
      genericTa = 'பாரசிடமால் 500mg';
      impact = 'brain';
      price = 30;
    } else if (cleanText.includes('CETIRIZINE') || cleanText.includes('ZYRTEC') || cleanText.includes('ALERID')) {
      detectedName = 'Cetirizine';
      detectedNameTa = 'செட்டிரைசின்';
      generic = 'Cetirizine Hydrochloride';
      genericTa = 'செட்டிரைசின் ஹைட்ரோகுளோரைடு';
      impact = 'respiratory';
      price = 45;
    } else if (cleanText.includes('AMOXICILLIN') || cleanText.includes('AMOXY') || cleanText.includes('MOX')) {
      detectedName = 'Amoxicillin';
      detectedNameTa = 'அமாக்ஸிலின்';
      generic = 'Amoxicillin Trihydrate';
      genericTa = 'அமாக்ஸிலின்';
      impact = 'circulatory';
      price = 110;
      isDangerous = true; // Antibiotic
    } else if (cleanText.includes('ORS') || cleanText.includes('ELECTRAL') || cleanText.includes('REHYDRATION')) {
      detectedName = 'ORS (Oral Rehydration Salts)';
      detectedNameTa = 'ஓஆர்எஸ் (உப்புச் சர்க்கரை கரைசல்)';
      generic = 'Sodium Chloride, Potassium Chloride, Dextrose';
      genericTa = 'வாய்வழி நீரேற்ற உப்புகள்';
      impact = 'digestive';
      price = 20;
    } else {
      // Create a default custom mock profile
      const words = cleanText.split(/[^\w\u0B80-\u0BFF]+/).filter(w => w.length > 4);
      if (words.length > 0) {
        detectedName = words[0].charAt(0) + words[0].slice(1).toLowerCase();
        detectedNameTa = words[0]; // fallback
      }
    }

    const mockMedicine = {
      name: detectedName,
      nameTa: detectedNameTa,
      genericName: generic,
      genericNameTa: genericTa,
      manufacturer: manufacturer,
      manufacturerTa: manufacturerTa,
      price: price,
      isDangerous: isDangerous,
      image: `/uploads/${detectedName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_real.jpg`,
      detailsEn: {
        usage: `Used to treat symptoms detected in the label analysis of ${detectedName}. Please refer to your prescribing doctor.`,
        dosage: '1 tablet once or twice daily after meals, or as directed by a healthcare professional.',
        sideEffects: 'Mild nausea, drowsiness, or dry mouth in some cases.',
        warnings: 'Do not exceed the recommended dose. Avoid alcohol consumption while on this medication.',
        ageLimit: 'Not recommended for children under 12 years of age without doctor supervision.',
        pregnancySafety: 'Consult an obstetrician before use. Considered Category C medication.',
        storageInstructions: 'Store in a cool, dry place away from direct sunlight, below 30°C.',
        expiryAwareness: 'Do not take this medicine past the EXP date printed on the pack.',
        foodRelation: 'Take after meals to reduce gastrointestinal irritation.',
        howItWorks: 'Acts by inhibiting chemical pathways or receptors causing symptoms.',
        bodyImpact: impact
      },
      detailsTa: {
        usage: `${detectedNameTa} இன் லேபிள் பகுப்பாய்வில் கண்டறியப்பட்ட அறிகுறிகளுக்கு சிகிச்சையளிக்கப்ப்படுகிறது. மருத்துவரை அணுகவும்.`,
        dosage: 'தினசரி ஒருமுறை அல்லது இருமுறை உணவுக்கு பின், அல்லது மருத்துவர் அறிவுறுத்தியபடி.',
        sideEffects: 'சில சந்தர்ப்பங்களில் லேசான குமட்டல், தூக்கக் கலக்கம் அல்லது வாய் வறட்சி.',
        warnings: 'பரிந்துரைக்கப்பட்ட அளவை விட அதிகமாக எடுத்துக்கொள்ள வேண்டாம். மது அருந்துவதைத் தவிர்க்கவும்.',
        ageLimit: 'மருத்துவர் மேற்பார்வையின்றி 12 வயதுக்குட்பட்ட குழந்தைகளுக்கு பரிந்துரைக்கப்படுவதில்லை.',
        pregnancySafety: 'பயன்படுத்துவதற்கு முன் மகப்பேறு மருத்துவரை அணுகவும். இது பாதுகாப்பற்றதாக இருக்கலாம்.',
        storageInstructions: 'நேரடி சூரிய ஒளி படாதவாறு, 30°C வெப்பநிலைக்குக் கீழே குளிர்ந்த, உலர்ந்த இடத்தில் சேமிக்கவும்.',
        expiryAwareness: 'அட்டைப்பெட்டியில் அச்சிடப்பட்டுள்ள காலாவதி தேதிக்கு பின் இந்த மருந்து உட்கொள்ள வேண்டாம்.',
        foodRelation: 'வயிற்று எரிச்சலைக் குறைக்க உணவுக்குப் பின் உட்கொள்ளவும்.',
        howItWorks: 'அறிகுறிகளுக்குக் காரணமான என்சைம்கள் அல்லது ஏற்பிகளைத் தடுப்பதன் மூலம் நிவாரணம் அளிக்கிறது.',
        bodyImpact: impact
      }
    };

    return res.json({ matchType: 'mock_analysis', medicine: mockMedicine });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
