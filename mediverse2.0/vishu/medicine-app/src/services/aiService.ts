import type { Medicine } from '../types/medicine'

const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string

interface Message {
  role: 'user' | 'assistant'
  content: string
}

async function callClaude(systemPrompt: string, userMessage: string): Promise<string> {
  if (!ANTHROPIC_API_KEY || ANTHROPIC_API_KEY === 'your_anthropic_api_key_here') {
    return 'AI features require an Anthropic API key. Please add VITE_ANTHROPIC_API_KEY to your .env.local file. Visit console.anthropic.com to get a key.'
  }
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      }),
    })
    if (!response.ok) {
      const err = await response.text()
      throw new Error(`Anthropic API error: ${response.status} - ${err}`)
    }
    const data = await response.json()
    return data.content[0]?.text ?? 'No response from AI.'
  } catch (err) {
    console.error('[aiService] Claude API call failed:', err)
    throw err
  }
}

// ─── explainMedicine ──────────────────────────────────────────────────────────
export async function explainMedicine(medicine: Medicine, lang: 'en' | 'ta'): Promise<string> {
  const systemPrompt = lang === 'ta'
    ? 'நீங்கள் ஒரு மருத்துவ உதவியாளர். மருந்துகளை எளிய தமிழில் விளக்குங்கள். எப்போதும் மருத்துவரை கலந்தாலோசிக்க பரிந்துரைக்கவும்.'
    : 'You are a helpful medical information assistant. Explain medicines in simple, clear language that patients can understand. Always recommend consulting a doctor for personal medical advice.'

  const userMessage = lang === 'ta'
    ? `${medicine.name} மருந்தை விளக்குங்கள்: பயன்கள், அளவு, பக்க விளைவுகள், எச்சரிக்கைகள்`
    : `Explain ${medicine.name} (${medicine.generic_name ?? ''}): What it is used for, dosage, side effects, and key warnings. Keep it simple and patient-friendly.`

  return callClaude(systemPrompt, userMessage)
}

// ─── chatWithAssistant ────────────────────────────────────────────────────────
export async function chatWithAssistant(
  messages: Message[],
  medicine: Medicine | null,
  lang: 'en' | 'ta'
): Promise<string> {
  const medicineContext = medicine
    ? `Current medicine context: ${medicine.name} (${medicine.generic_name ?? 'N/A'}). Category: ${medicine.category?.name ?? 'N/A'}. Uses: ${medicine.uses?.join(', ') ?? 'N/A'}. Warnings: ${medicine.warnings?.join(', ') ?? 'N/A'}.`
    : 'No specific medicine context.'

  const systemPrompt = lang === 'ta'
    ? `நீங்கள் ஒரு உதவிகரமான மருத்துவ உதவியாளர். மருந்துகள் தொடர்பான கேள்விகளுக்கு மட்டுமே பதில் சொல்லுங்கள். தமிழில் பதில் சொல்லுங்கள். எப்போதும் மருத்துவரை கலந்தாலோசிக்க சொல்லுங்கள். ${medicineContext}`
    : `You are a helpful medical assistant specializing in medicines and health. Answer only medicine-related questions. Always recommend consulting a qualified doctor for personal medical advice. Do not provide diagnoses. ${medicineContext}`

  if (!ANTHROPIC_API_KEY || ANTHROPIC_API_KEY === 'your_anthropic_api_key_here') {
    return 'AI features require an Anthropic API key. Please add VITE_ANTHROPIC_API_KEY to your .env.local file.'
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1024,
        system: systemPrompt,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
      }),
    })
    if (!response.ok) throw new Error(`API error: ${response.status}`)
    const data = await response.json()
    return data.content[0]?.text ?? 'No response.'
  } catch (err) {
    console.error('[aiService] chatWithAssistant failed:', err)
    throw err
  }
}

// ─── identifyMedicineFromText ─────────────────────────────────────────────────
export async function identifyMedicineFromText(ocrText: string): Promise<string> {
  const systemPrompt = 'You are a medical text analyzer. Extract medicine names from OCR text. Return ONLY the medicine name(s) found, nothing else. If multiple medicines are found, list them separated by commas. If no medicine name is clearly identifiable, return "UNKNOWN".'
  const userMessage = `Extract medicine name from this OCR text: "${ocrText}"`
  return callClaude(systemPrompt, userMessage)
}

// ─── getHealthTip ─────────────────────────────────────────────────────────────
export async function getHealthTip(category: string, lang: 'en' | 'ta'): Promise<string> {
  const systemPrompt = lang === 'ta'
    ? 'நீங்கள் ஒரு சுகாதார தகவல் நிபுணர். சுருக்கமான, நடைமுறை சுகாதார குறிப்புகளை தமிழில் சொல்லுங்கள்.'
    : 'You are a health information expert. Provide brief, practical health tips.'
  const userMessage = lang === 'ta'
    ? `${category} பிரிவிற்கு ஒரு சுகாதார குறிப்பு கொடுங்கள்`
    : `Give one practical health tip related to: ${category}`
  return callClaude(systemPrompt, userMessage)
}

// ─── checkDrugInteraction ─────────────────────────────────────────────────────
export async function checkDrugInteraction(drug1: string, drug2: string): Promise<string> {
  const systemPrompt = 'You are a pharmacology expert. Briefly explain drug interactions. Be clear about severity (SAFE / CAUTION / DANGEROUS) and what happens. Keep response under 100 words.'
  const userMessage = `What is the interaction between ${drug1} and ${drug2}? Start with SAFE, CAUTION, or DANGEROUS.`
  return callClaude(systemPrompt, userMessage)
}
