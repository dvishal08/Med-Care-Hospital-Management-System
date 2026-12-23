/**
 * Google Gemini API integration for Med-Care Hospital Management System.
 * Reads GEMINI_API_KEY (or GOOGLE_GEMINI_API_KEY) and GEMINI_MODEL from .env.
 */

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

const URGENT_PATTERN = /\b(chest pain|heart attack|stroke|can'?t breathe|breathing trouble|severe bleeding|unconscious|seizure|convuls|anaphylaxis|suicide|overdose|call 108|call 911|emergency|urgent)\b/i;

function isPlaceholderGeminiKey(val) {
  const s = (val || '').trim();
  return !s || /placeholder|paste_your_|your_gemini|your_api_key/i.test(s);
}

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  return { apiKey, model };
}

function isGeminiConfigured() {
  const { apiKey } = getGeminiConfig();
  return !isPlaceholderGeminiKey(apiKey);
}

async function callGemini({ systemInstruction, prompt, history = [], temperature = 0.4, responseMimeType = null }) {
  const { apiKey, model } = getGeminiConfig();
  if (isPlaceholderGeminiKey(apiKey)) {
    return { ok: false, reason: 'unconfigured' };
  }

  const contents = [];
  if (Array.isArray(history)) {
    for (const item of history.slice(-8)) {
      if (!item?.text) continue;
      contents.push({
        role: item.sender === 'bot' || item.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(item.text).slice(0, 1500) }],
      });
    }
  }
  contents.push({ role: 'user', parts: [{ text: String(prompt) }] });

  const body = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: 700,
      ...(responseMimeType ? { responseMimeType } : {}),
    },
    ...(systemInstruction
      ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
      : {}),
  };

  try {
    const res = await fetch(`${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, reason: `http_${res.status}`, error: errText.slice(0, 200) };
    }

    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((p) => p?.text || '')
      .join('')
      .trim();

    if (!text) {
      return { ok: false, reason: 'empty_response' };
    }

    return { ok: true, text, model };
  } catch (err) {
    return { ok: false, reason: 'network_error', error: err.message };
  }
}

function buildFirstAidFallback(message, isTamil) {
  const lower = String(message || '').toLowerCase();
  if (/chest|heart|cardiac|மார்பு/.test(lower)) {
    return {
      urgent: true,
      response: isTamil
        ? '🚨 அவசர எச்சரிக்கை: மார்பு வலி இதயப் பிரச்சனையாக இருக்கலாம். உடனே அமரவும், அவசர உதவி (108 / SOS) அழைக்கவும். சுயமாக வாகனம் ஓட்ட வேண்டாம்.'
        : 'URGENT: Chest pain can indicate a cardiac emergency. Sit down immediately, call 108 or press the MedCare SOS button, loosen tight clothing, and do not drive yourself.',
    };
  }
  if (/breath|asthma|chok|oxygen|மூச்சு/.test(lower)) {
    return {
      urgent: true,
      response: isTamil
        ? '🚨 மூச்சுத்திணறல் அவசர நிலை: நேராக நிமிர்ந்து அமர்ந்து மெதுவாக மூச்சு விடவும். உடனே SOS அல்லது 108 அழைக்கவும்.'
        : 'URGENT: Sit upright and lean slightly forward while loosening tight clothing. Call 108 or press SOS immediately if breathing worsens or lips turn bluish.',
    };
  }
  if (/seizure|fit|convuls|வலிப்பு/.test(lower)) {
    return {
      urgent: true,
      response: isTamil
        ? '🚨 வலிப்பு உதவி: அருகிலுள்ள கூர்மையான பொருட்களை அகற்றி, பக்கவாட்டில் படுக்க வைக்கவும். வாயில் எதையும் வைக்க வேண்டாம். 5 நிமிடங்களுக்கு மேல் நீடித்தால் 108 அழைக்கவும்.'
        : 'URGENT SEIZURE PROTOCOL: Clear sharp objects, turn the person gently onto their side, do not place anything in their mouth, time the seizure, and call 108 if it lasts over 5 minutes.',
    };
  }
  if (/fever|temp|காய்ச்சல்/.test(lower)) {
    return {
      urgent: false,
      response: isTamil
        ? 'காய்ச்சலுக்கு: போதுமான தண்ணீர்/ORS குடிக்கவும், ஓய்வெடுக்கவும். 103°F (39.4°C) மேல் இருந்தால் அல்லது 3 நாட்களுக்கு மேல் நீடித்தால் மருத்துவரை அணுகவும்.'
        : 'For high fever: Stay hydrated with water and ORS, rest, and use a cool damp compress. Seek medical attention if fever exceeds 103°F (39.4°C) or persists beyond 3 days.',
    };
  }
  if (/burn|bleed|injur|wound|cut|காயம்|ரத்தம்/.test(lower)) {
    return {
      urgent: /severe|heavy|uncontrol|கடும்/.test(lower),
      response: isTamil
        ? 'காயத்திற்கு: சுத்தமான துணியால் மென்மையாக அழுத்தம் கொடுத்து இரத்தப்போக்கை கட்டுப்படுத்தவும். ஆழமான காயத்திற்கு உடனே மருத்துவமனை செல்லவும்.'
        : 'First aid for wounds/burns: Apply firm pressure with a clean cloth for bleeding, cool thermal burns under running water for 10-20 minutes, and seek urgent ER care for deep or uncontrolled injuries.',
    };
  }
  return {
    urgent: false,
    response: isTamil
      ? 'உங்கள் அறிகுறிகளை (வலி, காய்ச்சல், காயம்,Duration) தெளிவாகப் பகிரவும். அவசர நிலை எனில் உடனே SOS அல்லது 108 அழைக்கவும்.'
      : 'Please describe your symptoms, duration, and severity so I can share safe first-aid steps. For severe pain, chest discomfort, or heavy bleeding, press SOS or call 108 immediately.',
  };
}

function buildMedicineFallback(message, medicine, isTamil) {
  const disclaimer = isTamil
    ? 'இது தகவல் நோக்கத்திற்காக மட்டுமே. மருத்துவ முடிவுகளுக்கு மருத்துவரை அணுகவும்.'
    : 'This is for informational purposes only. Please consult a doctor before making medical decisions.';

  if (medicine) {
    const details = (isTamil ? medicine.detailsTa : medicine.detailsEn) || {};
    const name = (isTamil ? medicine.nameTa : medicine.name) || medicine.name || 'this medicine';
    const lower = String(message || '').toLowerCase();
    let reply = '';
    if (/side effect|பக்க/.test(lower) && details.sideEffects) reply = details.sideEffects;
    else if (/dosage|dose|அளவு/.test(lower) && details.dosage) reply = details.dosage;
    else if (/warn|danger|எச்சரிக்கை/.test(lower) && details.warnings) reply = details.warnings;
    else if (/food|eat|உணவு/.test(lower) && details.foodRelation) reply = details.foodRelation;
    else if (details.usage) reply = `${name}: ${details.usage}`;
    else reply = isTamil ? `${name} பற்றிய மருத்துவ ஆலோசனைக்கு மருத்துவரை அணுகவும்.` : `Please follow your prescription guidance for ${name}.`;
    return `${reply}\n\n${disclaimer}`;
  }

  const genericReply = isTamil
    ? 'ஒரு மருந்தைத் தேர்ந்தெடுத்து அல்லது ஸ்கேன் செய்து அளவு, பக்க விளைவுகள் மற்றும் எச்சரிக்கைகள் பற்றி கேளுங்கள்.'
    : 'Select or scan a medicine to ask about dosage, side effects, food interactions, or safety warnings.';
  return `${genericReply}\n\n${disclaimer}`;
}

async function generateFirstAidChat({ message, history = [], language = 'en' }) {
  const isTamil = language === 'ta';
  const systemInstruction = isTamil
    ? 'நீங்கள் MedCare மருத்துவமனையின் First Aid AI உதவியாளர். தமிழ் அல்லது ஆங்கிலத்தில் தெளிவான, சுருக்கமான முதலுதவி ஆலோசனை வழங்கவும். அவசர அறிகுறிகள் (மார்பு வலி, மூச்சுத்திணறல், வலிப்பு, கடும் ரத்தப்போக்கு) இருந்தால் 108 அல்லது SOS அழுத்தச் சொல்லவும். நோயறிதல் செய்ய வேண்டாம்.'
    : 'You are MedCare Hospital First Aid AI Assistant. Provide clear, calm, practical first-aid steps concisely in plain language. Never claim a formal diagnosis. If symptoms indicate a red-flag emergency (chest pain, breathing difficulty, stroke signs, seizure, severe bleeding, unconsciousness), instruct the user immediately to call 108 / 911 or press the MedCare SOS button.';

  const gemini = await callGemini({ systemInstruction, prompt: message, history, temperature: 0.3 });
  if (gemini.ok) {
    const urgent = URGENT_PATTERN.test(`${message} ${gemini.text}`);
    return { response: gemini.text, source: 'gemini', model: gemini.model, urgent };
  }

  const fb = buildFirstAidFallback(message, isTamil);
  return { response: fb.response, source: 'fallback', urgent: fb.urgent };
}

async function generateMedicineChat({ message, medicine = null, history = [], language = 'en' }) {
  const isTamil = language === 'ta';
  const medSummary = medicine
    ? `Medicine Context: Name=${medicine.name}, Tamil=${medicine.nameTa || ''}, Generic=${medicine.genericName || ''}, Usage=${medicine.detailsEn?.usage || ''}, Dosage=${medicine.detailsEn?.dosage || ''}, SideEffects=${medicine.detailsEn?.sideEffects || ''}, Warnings=${medicine.detailsEn?.warnings || ''}, Food=${medicine.detailsEn?.foodRelation || ''}.`
    : 'No specific medicine selected yet.';

  const systemInstruction = `${isTamil ? 'Reply concisely in Tamil' : 'Reply concisely in English'} as MedCare's clinical pharmacy AI assistant (MediVerse). Use the medicine context when provided, give safe patient-friendly guidance, and end with a brief reminder to consult a doctor/pharmacist. ${medSummary}`;

  const gemini = await callGemini({ systemInstruction, prompt: message, history, temperature: 0.3 });
  if (gemini.ok) {
    return { response: gemini.text, source: 'gemini', model: gemini.model };
  }

  return { response: buildMedicineFallback(message, medicine, isTamil), source: 'fallback' };
}

async function analyzeMedicineTextWithGemini({ text }) {
  const cleanText = String(text || '').trim();
  const fallbackName = cleanText.split(/\s+/).slice(0, 3).join(' ') || 'Unlisted Medicine';

  const systemInstruction = `Extract structured medicine label metadata from raw OCR text as valid JSON matching:
{"name":string,"nameTa":string,"genericName":string,"genericNameTa":string,"manufacturer":string,"type":string,"isDangerous":boolean,"detailsEn":{"usage":string,"dosage":string,"sideEffects":string,"warnings":string,"foodRelation":string,"storageInstructions":string,"bodyImpact":string},"detailsTa":{"usage":string,"dosage":string,"sideEffects":string,"warnings":string,"foodRelation":string,"storageInstructions":string,"bodyImpact":string}}
Keep answers concise, clinically accurate, and use "Verify on Packaging" if unknown.`;

  const gemini = await callGemini({
    systemInstruction,
    prompt: `OCR Text: "${cleanText}"`,
    temperature: 0.2,
    responseMimeType: 'application/json',
  });

  if (gemini.ok) {
    try {
      const parsed = JSON.parse(gemini.text);
      if (parsed && parsed.name) {
        return {
          matchType: 'gemini-ai',
          source: 'gemini',
          extractedName: parsed.name,
          confidence: 0.9,
          advisory: 'AI-extracted medicine summary via Google Gemini. Verify against prescription label before consumption.',
          medicine: {
            id: `ai-${Date.now()}`,
            _id: `ai-${Date.now()}`,
            price: 0,
            ...parsed,
          },
        };
      }
    } catch {
      // Fall through cleanly if JSON parsing fails
    }
  }

  return {
    matchType: 'ai-mock',
    source: 'fallback',
    extractedName: fallbackName,
    confidence: 0.75,
    advisory: 'Verify scanned medicine label with your pharmacist or physician before use.',
    medicine: {
      id: `ai-${Date.now()}`,
      _id: `ai-${Date.now()}`,
      name: fallbackName,
      nameTa: fallbackName,
      genericName: 'Detected Label Formulation',
      genericNameTa: 'கண்டறியப்பட்ட மருந்து மூலக்கூறு',
      manufacturer: 'Verify on Packaging',
      manufacturerTa: 'மருந்து அட்டையில் சரிபார்க்கவும்',
      price: 0,
      isDangerous: false,
      type: 'Tablet',
      detailsEn: {
        usage: `Scanned text "${cleanText.slice(0, 80)}". Please verify exact indication with a licensed pharmacist.`,
        dosage: 'Follow the prescription label or attending physician directions.',
        sideEffects: 'Monitor for rash, drowsiness, or stomach upset.',
        warnings: 'Always confirm expiry date and active ingredients before consumption.',
        ageLimit: 'Confirm age-appropriate dosage with a doctor.',
        pregnancySafety: 'Consult OB-GYN before taking during pregnancy.',
        storageInstructions: 'Store in a cool, dry place below 25°C.',
        expiryAwareness: 'Check printed EXP date on blister foil.',
        foodRelation: 'Confirm whether to take before or after meals.',
        howItWorks: 'Consult clinical reference or pharmacist for mechanism of action.',
        bodyImpact: 'brain',
      },
      detailsTa: {
        usage: `ஸ்கேன் செய்யப்பட்ட உரை: "${cleanText.slice(0, 80)}". மருந்தாளரிடம் சரிபார்க்கவும்.`,
        dosage: 'மருத்துவர் பரிந்துரைத்த அளவைப் பின்பற்றவும்.',
        sideEffects: 'தோல் தடிப்பு அல்லது குமட்டல் ஏற்பட்டால் மருத்துவரை அணுகவும்.',
        warnings: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        ageLimit: 'மருத்துவரிடம் வயதுக்கு ஏற்ற அளவை உறுதிப்படுத்தவும்.',
        pregnancySafety: 'கர்ப்ப காலத்தில் மருத்துவர் ஆலோசனை அவசியம்.',
        storageInstructions: '25°C-க்கு கீழ் உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவுக்கு முன் அல்லது பின் எடுக்க வேண்டுமா என சரிபார்க்கவும்.',
        howItWorks: 'மருத்துவர் அல்லது மருந்தாளரிடம் ஆலோசிக்கவும்.',
        bodyImpact: 'brain',
      },
    },
  };
}

module.exports = {
  isGeminiConfigured,
  getGeminiConfig,
  generateFirstAidChat,
  generateMedicineChat,
  analyzeMedicineTextWithGemini,
};
