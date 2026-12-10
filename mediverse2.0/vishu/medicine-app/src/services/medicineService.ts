import { supabase } from './supabase'
import type { Medicine, Category, GetMedicinesOptions, GetMedicinesResult, MedicineInsert } from '../types/medicine'

// ─── Mock data for when Supabase is not configured ───────────────────────────
const MOCK_MEDICINES: Medicine[] = [
  {
    id: '1', name: 'Paracetamol 500mg', name_ta: 'பாராசிட்டமால் 500மிகி',
    generic_name: 'Acetaminophen', brand_name: 'Crocin / Dolo 500',
    slug: 'paracetamol-500mg', barcode: '8901234567890',
    category_id: '2', medicine_type: 'tablet', prescription_type: 'otc',
    description: 'A safe and effective fever reducer and pain reliever used worldwide.',
    description_ta: 'பாதுகாப்பான மற்றும் பயனுள்ள காய்ச்சல் குறைக்கும் மருந்து.',
    short_description: 'Safe fever reducer and pain reliever.',
    uses: ['Fever', 'Headache', 'Body pain', 'Toothache'],
    uses_ta: ['காய்ச்சல்', 'தலைவலி', 'உடல் வலி', 'பல் வலி'],
    symptoms_treated: ['Fever', 'Headache', 'Body ache'],
    why_prescribed: 'First-line treatment for fever and mild to moderate pain.',
    why_prescribed_ta: 'காய்ச்சல் மற்றும் வலிக்கான முதல் வரிசை சிகிச்சை.',
    how_it_works: 'Inhibits prostaglandin synthesis in CNS, reducing pain and fever.',
    how_it_works_ta: 'மத்திய நரம்பு மண்டலத்தில் புரோஸ்டாகிளாண்டின் உற்பத்தியை தடுக்கிறது.',
    dosage_adult: '500-1000mg every 4-6 hours', dosage_child: '10-15mg/kg every 4-6 hours',
    dosage_elderly: '500mg every 6 hours', dosage_frequency: 'Every 4-6 hours',
    before_after_food: 'With or without food',
    missed_dose_instructions: 'Take when remembered. Skip if next dose is within 2 hours.',
    overdose_warning: 'Max 4000mg/day. Overdose causes liver damage. Seek emergency care.',
    side_effects: ['Nausea (rare)', 'Stomach upset', 'Skin rash'],
    side_effects_ta: ['குமட்டல்', 'வயிற்று தொந்தரவு'],
    serious_side_effects: ['Liver damage', 'Severe allergic reaction'],
    warnings: ['Do not exceed 4000mg/day', 'Avoid alcohol', 'Check other medicines for paracetamol'],
    contraindications: ['Severe liver disease'],
    drug_interactions: ['Warfarin', 'Alcohol'],
    min_age_years: 2, pregnancy_safety: 'safe', breastfeeding_safe: true, child_safe: true, driving_safe: true,
    storage_instructions: 'Store below 25°C away from sunlight.', storage_temp: 'Below 25°C', expiry_months: 36,
    price_inr: 28.50, pack_size: '10 tablets',
    manufacturer_id: '1', is_available: true, image_url: null,
    is_new: false, is_featured: true, is_trending: true, is_emergency: false,
    rating: 4.8, view_count: 15420, created_at: '2024-01-01T00:00:00Z', updated_at: '2024-06-01T00:00:00Z',
  },
  {
    id: '2', name: 'Ibuprofen 400mg', name_ta: 'இப்யூப்ரோஃபென் 400மிகி',
    generic_name: 'Ibuprofen', brand_name: 'Brufen',
    slug: 'ibuprofen-400mg', barcode: '8901234567892',
    category_id: '1', medicine_type: 'tablet', prescription_type: 'otc',
    description: 'Anti-inflammatory pain reliever for arthritis, dental, and menstrual pain.',
    description_ta: 'மூட்டு வலி, பல் வலி மற்றும் மாதவிடாய் வலிக்கு பயன்படும் வீக்கம் தடுப்பு மருந்து.',
    short_description: 'NSAID for pain and inflammation.',
    uses: ['Arthritis', 'Dental pain', 'Menstrual cramps', 'Back pain'],
    uses_ta: ['மூட்டு வலி', 'பல் வலி', 'மாதவிடாய் வலி'],
    symptoms_treated: ['Joint pain', 'Dental pain', 'Period pain'],
    why_prescribed: 'Prescribed when anti-inflammatory action is needed.',
    why_prescribed_ta: 'வீக்கம் குறைக்க தேவைப்படும்போது பரிந்துரைக்கப்படுகிறது.',
    how_it_works: 'Inhibits COX-1 and COX-2 enzymes, reducing prostaglandin synthesis.',
    how_it_works_ta: 'COX-1 மற்றும் COX-2 நொதிகளை தடுக்கிறது.',
    dosage_adult: '400mg every 6-8 hours', dosage_child: '10mg/kg every 6-8 hours',
    dosage_elderly: '200-400mg every 8 hours', dosage_frequency: 'Every 6-8 hours',
    before_after_food: 'After food',
    missed_dose_instructions: 'Take when remembered with food.',
    overdose_warning: 'Max 1200mg/day OTC. Overdose causes GI bleeding and kidney issues.',
    side_effects: ['Stomach upset', 'Heartburn', 'Dizziness'],
    side_effects_ta: ['வயிற்று தொந்தரவு', 'நெஞ்செரிச்சல்'],
    serious_side_effects: ['GI bleeding', 'Kidney failure'],
    warnings: ['Always take with food', 'Avoid in kidney disease', 'Avoid in 3rd trimester pregnancy'],
    contraindications: ['Peptic ulcer', 'Kidney disease', 'Aspirin allergy'],
    drug_interactions: ['Aspirin', 'Warfarin', 'Lithium'],
    min_age_years: 6, pregnancy_safety: 'unsafe', breastfeeding_safe: false, child_safe: true, driving_safe: true,
    storage_instructions: 'Store below 30°C.', storage_temp: 'Below 30°C', expiry_months: 36,
    price_inr: 45.00, pack_size: '10 tablets',
    manufacturer_id: '2', is_available: true, image_url: null,
    is_new: false, is_featured: false, is_trending: true, is_emergency: false,
    rating: 4.5, view_count: 9870, created_at: '2024-01-02T00:00:00Z', updated_at: '2024-06-02T00:00:00Z',
  },
  {
    id: '3', name: 'Amoxicillin 500mg', name_ta: 'அமாக்ஸிசிலின் 500மிகி',
    generic_name: 'Amoxicillin Trihydrate', brand_name: 'Mox / Amoxil',
    slug: 'amoxicillin-500mg', barcode: '8901234567893',
    category_id: '4', medicine_type: 'capsule', prescription_type: 'prescription',
    description: 'Broad-spectrum penicillin antibiotic for bacterial infections.',
    description_ta: 'பாக்டீரியா நோய்த்தொற்றுகளுக்கான நுண்ணுயிர் எதிர்ப்பி.',
    short_description: 'Antibiotic for throat, ear, and urinary infections.',
    uses: ['Throat infection', 'Ear infection', 'UTI', 'Pneumonia'],
    uses_ta: ['தொண்டை நோய்த்தொற்று', 'காது நோய்த்தொற்று', 'சிறுநீர் பாதை நோய்த்தொற்று'],
    symptoms_treated: ['Throat pain', 'Ear pain', 'Burning urination'],
    why_prescribed: 'First-choice antibiotic for many common bacterial infections.',
    why_prescribed_ta: 'பல பொதுவான பாக்டீரியா நோய்த்தொற்றுகளுக்கான முதல் தேர்வு நுண்ணுயிர் எதிர்ப்பி.',
    how_it_works: 'Inhibits bacterial cell wall synthesis by binding to PBPs.',
    how_it_works_ta: 'பாக்டீரியா செல் சுவர் உற்பத்தியை தடுக்கிறது.',
    dosage_adult: '500mg three times daily', dosage_child: '25-50mg/kg/day in 3 doses',
    dosage_elderly: '500mg twice daily', dosage_frequency: 'Every 8 hours',
    before_after_food: 'With or without food',
    missed_dose_instructions: 'Take when remembered. Continue full course.',
    overdose_warning: 'May cause seizures and kidney damage. Seek emergency care.',
    side_effects: ['Diarrhea', 'Nausea', 'Vomiting', 'Skin rash'],
    side_effects_ta: ['வயிற்றுப்போக்கு', 'குமட்டல்', 'வாந்தி', 'சருமத்தில் தடிப்பு'],
    serious_side_effects: ['Anaphylaxis', 'C. difficile colitis', 'Liver damage'],
    warnings: ['Complete full course', 'Inform about penicillin allergy', 'Do not stop early'],
    contraindications: ['Penicillin allergy', 'Mononucleosis'],
    drug_interactions: ['Warfarin', 'Oral contraceptives', 'Methotrexate'],
    min_age_years: 0, pregnancy_safety: 'safe', breastfeeding_safe: true, child_safe: true, driving_safe: true,
    storage_instructions: 'Store below 25°C.', storage_temp: 'Below 25°C', expiry_months: 24,
    price_inr: 85.00, pack_size: '10 capsules',
    manufacturer_id: '2', is_available: true, image_url: null,
    is_new: false, is_featured: false, is_trending: false, is_emergency: false,
    rating: 4.4, view_count: 8560, created_at: '2024-01-03T00:00:00Z', updated_at: '2024-06-03T00:00:00Z',
  },
  {
    id: '4', name: 'Cetirizine 10mg', name_ta: 'செட்டிரிஸின் 10மிகி',
    generic_name: 'Cetirizine Hydrochloride', brand_name: 'Zyrtec',
    slug: 'cetirizine-10mg', barcode: '8901234567895',
    category_id: '9', medicine_type: 'tablet', prescription_type: 'otc',
    description: '24-hour antihistamine for allergies without significant drowsiness.',
    description_ta: '24 மணி நேர ஒவ்வாமை நிவாரணம் தரும் மருந்து.',
    short_description: '24-hour allergy relief.',
    uses: ['Hay fever', 'Hives', 'Allergic rhinitis', 'Itching'],
    uses_ta: ['ஒவ்வாமை', 'படை நோய்', 'மூக்கு ஒழுகல்'],
    symptoms_treated: ['Sneezing', 'Runny nose', 'Itchy eyes', 'Hives'],
    why_prescribed: 'Second-generation antihistamine with minimal sedation.',
    why_prescribed_ta: 'தூக்கம் கட்டாயப்படுத்தாத நவீன ஒவ்வாமை மருந்து.',
    how_it_works: 'Selectively blocks H1 histamine receptors.',
    how_it_works_ta: 'H1 ஹிஸ்டமின் ரிசெப்டர்களை தேர்வாக தடுக்கிறது.',
    dosage_adult: '10mg once daily', dosage_child: '5mg once daily (6-12 years)',
    dosage_elderly: '5mg once daily', dosage_frequency: 'Once daily',
    before_after_food: 'With or without food',
    missed_dose_instructions: 'Take when remembered. Never double.',
    overdose_warning: 'Excessive drowsiness, agitation. Seek medical care.',
    side_effects: ['Drowsiness (mild)', 'Dry mouth', 'Headache'],
    side_effects_ta: ['மிதமான தூக்கம்', 'வாய் வறட்சி', 'தலைவலி'],
    serious_side_effects: ['Severe allergic reaction (rare)'],
    warnings: ['Avoid driving after taking', 'Avoid alcohol', 'Caution in kidney disease'],
    contraindications: ['Known allergy to cetirizine'],
    drug_interactions: ['Alcohol', 'CNS depressants'],
    min_age_years: 6, pregnancy_safety: 'caution', breastfeeding_safe: false, child_safe: true, driving_safe: false,
    storage_instructions: 'Store below 30°C.', storage_temp: 'Below 30°C', expiry_months: 36,
    price_inr: 42.00, pack_size: '10 tablets',
    manufacturer_id: '2', is_available: true, image_url: null,
    is_new: false, is_featured: false, is_trending: true, is_emergency: false,
    rating: 4.6, view_count: 6890, created_at: '2024-01-04T00:00:00Z', updated_at: '2024-06-04T00:00:00Z',
  },
  {
    id: '5', name: 'Vitamin C 500mg', name_ta: 'வைட்டமின் சி 500மிகி',
    generic_name: 'Ascorbic Acid', brand_name: 'Limcee',
    slug: 'vitamin-c-500mg', barcode: '8901234567899',
    category_id: '5', medicine_type: 'tablet', prescription_type: 'otc',
    description: 'Essential antioxidant vitamin for immunity and collagen synthesis.',
    description_ta: 'நோய் எதிர்ப்பு சக்தி மற்றும் கொலாஜன் உற்பத்திக்கான அத்தியாவசிய ஆன்டிஆக்ஸிடன்ட் வைட்டமின்.',
    short_description: 'Immune-boosting Vitamin C supplement.',
    uses: ['Immunity support', 'Collagen synthesis', 'Iron absorption', 'Wound healing'],
    uses_ta: ['நோய் எதிர்ப்பு சக்தி', 'கொலாஜன் உற்பத்தி', 'இரும்பு உறிஞ்சல்'],
    symptoms_treated: ['Frequent colds', 'Slow wound healing', 'Fatigue'],
    why_prescribed: 'Prescribed for vitamin C deficiency and immune support.',
    why_prescribed_ta: 'வைட்டமின் சி குறைபாடு மற்றும் நோய் எதிர்ப்பு சக்திக்கு.',
    how_it_works: 'Acts as antioxidant cofactor for collagen and immune enzyme synthesis.',
    how_it_works_ta: 'கொலாஜன் மற்றும் நோய் எதிர்ப்பு என்சைம் உற்பத்திக்கு ஆன்டிஆக்ஸிடன்டாக செயல்படுகிறது.',
    dosage_adult: '500mg once daily', dosage_child: '100-250mg once daily',
    dosage_elderly: '500mg once daily', dosage_frequency: 'Once daily',
    before_after_food: 'With or without food',
    missed_dose_instructions: 'Take when remembered. Water-soluble so less critical.',
    overdose_warning: 'Over 2000mg/day may cause kidney stones and diarrhea.',
    side_effects: ['Nausea', 'Diarrhea at high doses', 'Stomach cramps'],
    side_effects_ta: ['குமட்டல்', 'வயிற்றுப்போக்கு'],
    serious_side_effects: ['Kidney stones (high dose, susceptible individuals)'],
    warnings: ['Do not exceed 2000mg/day', 'Drink plenty of water'],
    contraindications: ['Known allergy to ascorbic acid'],
    drug_interactions: ['Iron supplements (enhances absorption)', 'Warfarin'],
    min_age_years: 0, pregnancy_safety: 'safe', breastfeeding_safe: true, child_safe: true, driving_safe: true,
    storage_instructions: 'Store below 25°C away from light.', storage_temp: 'Below 25°C', expiry_months: 24,
    price_inr: 58.00, pack_size: '20 tablets',
    manufacturer_id: '1', is_available: true, image_url: null,
    is_new: false, is_featured: false, is_trending: true, is_emergency: false,
    rating: 4.6, view_count: 7320, created_at: '2024-01-05T00:00:00Z', updated_at: '2024-06-05T00:00:00Z',
  },
  {
    id: '6', name: 'ORS Sachets', name_ta: 'ORS சாக்கெட்',
    generic_name: 'Oral Rehydration Salts', brand_name: 'Electral',
    slug: 'ors-sachets', barcode: '8901234567900',
    category_id: '11', medicine_type: 'powder', prescription_type: 'otc',
    description: 'Life-saving WHO rehydration therapy for diarrhea-related dehydration.',
    description_ta: 'வயிற்றுப்போக்கு நீரிழப்புக்கு உயிர் காக்கும் WHO மருந்து.',
    short_description: 'WHO rehydration solution for diarrhea.',
    uses: ['Diarrhea', 'Vomiting dehydration', 'Heat exhaustion', 'Cholera'],
    uses_ta: ['வயிற்றுப்போக்கு', 'வாந்தி நீரிழப்பு', 'வெப்ப சோர்வு'],
    symptoms_treated: ['Dehydration', 'Weakness', 'Diarrhea'],
    why_prescribed: 'Primary treatment for mild to moderate dehydration.',
    why_prescribed_ta: 'மிதமான நீரிழப்புக்கான முதன்மை சிகிச்சை.',
    how_it_works: 'Glucose-sodium co-transport replaces fluid and electrolytes lost during diarrhea.',
    how_it_works_ta: 'குளுக்கோஸ்-சோடியம் இணை போக்குவரத்து நீரிழப்பை மாற்றுகிறது.',
    dosage_adult: '1 sachet in 200ml water after each loose stool', dosage_child: '75ml/kg over 4 hours for moderate dehydration',
    dosage_elderly: '1 sachet in 200ml water as needed', dosage_frequency: 'After each loose stool',
    before_after_food: 'Anytime',
    missed_dose_instructions: 'Continue giving as needed during active diarrhea.',
    overdose_warning: 'Extremely safe. Seek care if symptoms worsen.',
    side_effects: ['Nausea if taken too quickly'],
    side_effects_ta: ['வேகமாக குடித்தால் குமட்டல்'],
    serious_side_effects: ['Hypernatremia in kidney failure patients'],
    warnings: ['Use clean water only', 'Use full sachet', 'Discard solution after 24 hours'],
    contraindications: ['Kidney failure (under supervision)'],
    drug_interactions: [],
    min_age_years: 0, pregnancy_safety: 'safe', breastfeeding_safe: true, child_safe: true, driving_safe: true,
    storage_instructions: 'Store at room temperature. Prepared solution within 24 hours.', storage_temp: 'Room temperature', expiry_months: 24,
    price_inr: 18.00, pack_size: '5 sachets',
    manufacturer_id: '9', is_available: true, image_url: null,
    is_new: false, is_featured: false, is_trending: false, is_emergency: true,
    rating: 4.9, view_count: 5420, created_at: '2024-01-06T00:00:00Z', updated_at: '2024-06-06T00:00:00Z',
  },
  {
    id: '7', name: 'Metformin 500mg', name_ta: 'மெட்ஃபார்மின் 500மிகி',
    generic_name: 'Metformin Hydrochloride', brand_name: 'Glycomet',
    slug: 'metformin-500mg', barcode: '8901234567897',
    category_id: '6', medicine_type: 'tablet', prescription_type: 'prescription',
    description: 'First-line medication for Type 2 Diabetes that lowers blood sugar safely.',
    description_ta: 'டைப் 2 நீரிழிவு நோய்க்கான முதல் வரிசை மருந்து.',
    short_description: 'First-line diabetes medicine.',
    uses: ['Type 2 Diabetes', 'Prediabetes', 'PCOS', 'Insulin resistance'],
    uses_ta: ['டைப் 2 நீரிழிவு', 'முன் நீரிழிவு', 'PCOS'],
    symptoms_treated: ['High blood sugar', 'Excessive thirst', 'Frequent urination'],
    why_prescribed: 'Foundation of Type 2 diabetes treatment without causing hypoglycemia.',
    why_prescribed_ta: 'ரத்தச் சர்க்கரை குறைவு இல்லாமல் நீரிழிவுக்கான அடிப்படை சிகிச்சை.',
    how_it_works: 'Suppresses hepatic glucose production and increases insulin sensitivity.',
    how_it_works_ta: 'கல்லீரல் குளுக்கோஸ் உற்பத்தியை அடக்கி இன்சுலின் உணர்திறனை அதிகரிக்கிறது.',
    dosage_adult: '500mg twice daily with meals', dosage_child: 'Not recommended under 10 years',
    dosage_elderly: '500mg once or twice daily', dosage_frequency: 'Twice daily with meals',
    before_after_food: 'Always after meals',
    missed_dose_instructions: 'Take when remembered with food. Monitor blood sugar.',
    overdose_warning: 'Lactic acidosis risk. Seek emergency care immediately.',
    side_effects: ['Nausea', 'Diarrhea', 'Metallic taste', 'Loss of appetite'],
    side_effects_ta: ['குமட்டல்', 'வயிற்றுப்போக்கு', 'உலோக சுவை'],
    serious_side_effects: ['Lactic acidosis (rare)', 'Vitamin B12 deficiency'],
    warnings: ['Monitor kidney function', 'Stop before surgery', 'Regular blood sugar monitoring'],
    contraindications: ['Kidney disease (eGFR < 30)', 'Liver disease', 'Heart failure'],
    drug_interactions: ['Alcohol', 'Contrast dye', 'Cimetidine'],
    min_age_years: 10, pregnancy_safety: 'safe', breastfeeding_safe: true, child_safe: false, driving_safe: true,
    storage_instructions: 'Store below 25°C.', storage_temp: 'Below 25°C', expiry_months: 36,
    price_inr: 78.00, pack_size: '20 tablets',
    manufacturer_id: '3', is_available: true, image_url: null,
    is_new: false, is_featured: true, is_trending: true, is_emergency: false,
    rating: 4.5, view_count: 5980, created_at: '2024-01-07T00:00:00Z', updated_at: '2024-06-07T00:00:00Z',
  },
  {
    id: '8', name: 'Salbutamol Inhaler', name_ta: 'சால்புட்டமால் இன்ஹேலர்',
    generic_name: 'Albuterol', brand_name: 'Asthalin',
    slug: 'salbutamol-inhaler', barcode: '8901234567901',
    category_id: '11', medicine_type: 'inhaler', prescription_type: 'prescription',
    description: 'Fast-acting rescue inhaler for asthma attacks.',
    description_ta: 'ஆஸ்துமா தாக்குதலுக்கு உடனடி நிவாரணம் தரும் காப்பு இன்ஹேலர்.',
    short_description: 'Emergency rescue inhaler for asthma.',
    uses: ['Asthma attack', 'Bronchospasm', 'COPD exacerbation', 'Exercise-induced asthma'],
    uses_ta: ['ஆஸ்துமா தாக்குதல்', 'மூச்சுக்குழாய் இறுக்கம்', 'COPD அவசர நிலை'],
    symptoms_treated: ['Wheezing', 'Shortness of breath', 'Chest tightness'],
    why_prescribed: 'Rescue bronchodilator providing rapid relief in acute asthma.',
    why_prescribed_ta: 'கடுமையான ஆஸ்துமாவில் உடனடி நிவாரணம் தரும் மருந்து.',
    how_it_works: 'Stimulates beta-2 receptors causing bronchial smooth muscle relaxation.',
    how_it_works_ta: 'பீட்டா-2 ரிசெப்டர்களை தூண்டி மூச்சுக்குழாயை திறக்கிறது.',
    dosage_adult: '1-2 puffs every 4-6 hours as needed', dosage_child: '1-2 puffs with spacer',
    dosage_elderly: '1-2 puffs every 4-6 hours', dosage_frequency: 'As needed',
    before_after_food: 'Not applicable (inhaled)',
    missed_dose_instructions: 'Use when symptoms occur.',
    overdose_warning: 'Tremors, rapid heartbeat, low potassium. Emergency care needed.',
    side_effects: ['Tremors', 'Rapid heartbeat', 'Headache', 'Nervousness'],
    side_effects_ta: ['நடுக்கம்', 'இதய துடிப்பு அதிகமாதல்', 'தலைவலி'],
    serious_side_effects: ['Paradoxical bronchospasm', 'Cardiac arrhythmia'],
    warnings: ['Seek emergency if no relief after 3 doses', 'Carry always', 'Controller therapy also needed'],
    contraindications: ['Allergy to salbutamol'],
    drug_interactions: ['Beta-blockers', 'Diuretics', 'MAO inhibitors'],
    min_age_years: 2, pregnancy_safety: 'safe', breastfeeding_safe: true, child_safe: true, driving_safe: true,
    storage_instructions: 'Store below 25°C. Keep cap on.', storage_temp: 'Below 25°C', expiry_months: 24,
    price_inr: 185.00, pack_size: '200 dose inhaler',
    manufacturer_id: '2', is_available: true, image_url: null,
    is_new: false, is_featured: true, is_trending: false, is_emergency: true,
    rating: 4.8, view_count: 4870, created_at: '2024-01-08T00:00:00Z', updated_at: '2024-06-08T00:00:00Z',
  },
]

const MOCK_CATEGORIES: Category[] = [
  { id: '1', name: 'Pain Relief', name_ta: 'வலி நிவாரணி', slug: 'pain-relief', icon: 'Zap', color: '#F59E0B', medicine_count: 5, created_at: '' },
  { id: '2', name: 'Fever', name_ta: 'காய்ச்சல்', slug: 'fever', icon: 'Thermometer', color: '#EF4444', medicine_count: 4, created_at: '' },
  { id: '3', name: 'Cold & Cough', name_ta: 'சளி இருமல்', slug: 'cold-cough', icon: 'Wind', color: '#06B6D4', medicine_count: 6, created_at: '' },
  { id: '4', name: 'Antibiotics', name_ta: 'நுண்ணுயிர் எதிர்ப்பு', slug: 'antibiotics', icon: 'Shield', color: '#8B5CF6', medicine_count: 8, created_at: '' },
  { id: '5', name: 'Vitamins', name_ta: 'வைட்டமின்கள்', slug: 'vitamins', icon: 'Star', color: '#10B981', medicine_count: 7, created_at: '' },
  { id: '6', name: 'Diabetes', name_ta: 'நீரிழிவு', slug: 'diabetes', icon: 'Activity', color: '#6366F1', medicine_count: 5, created_at: '' },
  { id: '7', name: 'Heart & BP', name_ta: 'இதயம் & இரத்த அழுத்தம்', slug: 'heart-bp', icon: 'Heart', color: '#EC4899', medicine_count: 6, created_at: '' },
  { id: '8', name: 'Stomach', name_ta: 'வயிறு', slug: 'stomach', icon: 'Circle', color: '#14B8A6', medicine_count: 4, created_at: '' },
  { id: '9', name: 'Allergy', name_ta: 'ஒவ்வாமை', slug: 'allergy', icon: 'Eye', color: '#F97316', medicine_count: 5, created_at: '' },
  { id: '10', name: 'Children', name_ta: 'குழந்தைகள்', slug: 'children', icon: 'Baby', color: '#84CC16', medicine_count: 8, created_at: '' },
  { id: '11', name: 'Emergency', name_ta: 'அவசரம்', slug: 'emergency', icon: 'AlertTriangle', color: '#EF4444', medicine_count: 5, created_at: '' },
  { id: '12', name: 'Skin Care', name_ta: 'தோல் பராமரிப்பு', slug: 'skin-care', icon: 'Droplet', color: '#A78BFA', medicine_count: 4, created_at: '' },
  { id: '13', name: 'Sleep', name_ta: 'தூக்கம்', slug: 'sleep', icon: 'Moon', color: '#4F46E5', medicine_count: 3, created_at: '' },
  { id: '14', name: 'Eye & Ear', name_ta: 'கண் & காது', slug: 'eye-ear', icon: 'Eye', color: '#0EA5E9', medicine_count: 4, created_at: '' },
  { id: '15', name: 'Hospital Grade', name_ta: 'மருத்துவமனை தரம்', slug: 'hospital-grade', icon: 'Building', color: '#64748B', medicine_count: 6, created_at: '' },
  { id: '16', name: 'Headache', name_ta: 'தலைவலி', slug: 'headache', icon: 'Brain', color: '#7C3AED', medicine_count: 5, created_at: '' },
]

function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL
  return !!url && url !== 'your_supabase_project_url_here' && url.startsWith('https://')
}

// ─── getMedicines ─────────────────────────────────────────────────────────────
export async function getMedicines(options: GetMedicinesOptions = {}): Promise<GetMedicinesResult> {
  if (!isSupabaseConfigured()) {
    let filtered = [...MOCK_MEDICINES]
    if (options.search) {
      const q = options.search.toLowerCase()
      filtered = filtered.filter(m => m.name.toLowerCase().includes(q) || (m.generic_name ?? '').toLowerCase().includes(q))
    }
    if (options.isTrending) filtered = filtered.filter(m => m.is_trending)
    if (options.isFeatured) filtered = filtered.filter(m => m.is_featured)
    if (options.isEmergency) filtered = filtered.filter(m => m.is_emergency)
    if (options.isNew) filtered = filtered.filter(m => m.is_new)
    if (options.sortBy === 'rating') filtered.sort((a, b) => b.rating - a.rating)
    if (options.sortBy === 'view_count') filtered.sort((a, b) => b.view_count - a.view_count)
    return { data: filtered, count: filtered.length }
  }

  try {
    let query = supabase
      .from('medicines')
      .select('*, category:categories(*), manufacturer:manufacturers(*)', { count: 'exact' })

    if (options.search) {
      query = query.textSearch('name', options.search, { type: 'websearch' })
    }
    if (options.category) {
      const { data: cat } = await supabase.from('categories').select('id').eq('slug', options.category).single()
      if (cat) query = query.eq('category_id', cat.id)
    }
    if (options.isNew !== undefined) query = query.eq('is_new', options.isNew)
    if (options.isTrending !== undefined) query = query.eq('is_trending', options.isTrending)
    if (options.isFeatured !== undefined) query = query.eq('is_featured', options.isFeatured)
    if (options.isEmergency !== undefined) query = query.eq('is_emergency', options.isEmergency)
    if (options.type) query = query.eq('medicine_type', options.type)

    const sortBy = options.sortBy ?? 'view_count'
    const ascending = options.sortDir === 'asc'
    query = query.order(sortBy, { ascending })

    const page = options.page ?? 1
    const limit = options.limit ?? 20
    query = query.range((page - 1) * limit, page * limit - 1)

    const { data, error, count } = await query
    if (error) throw error
    return { data: (data as Medicine[]) ?? [], count: count ?? 0 }
  } catch (err) {
    console.error('[medicineService] getMedicines failed, using mock data:', err)
    return { data: MOCK_MEDICINES, count: MOCK_MEDICINES.length }
  }
}

// ─── getMedicineBySlug ────────────────────────────────────────────────────────
export async function getMedicineBySlug(slug: string): Promise<Medicine | null> {
  if (!isSupabaseConfigured()) {
    return MOCK_MEDICINES.find(m => m.slug === slug) ?? null
  }
  try {
    const { data, error } = await supabase
      .from('medicines')
      .select('*, category:categories(*), manufacturer:manufacturers(*), reviews(*, profiles(username, full_name, avatar_url))')
      .eq('slug', slug)
      .single()
    if (error) throw error
    return data as Medicine
  } catch (err) {
    console.error('[medicineService] getMedicineBySlug failed:', err)
    return MOCK_MEDICINES.find(m => m.slug === slug) ?? null
  }
}

// ─── getMedicineByBarcode ─────────────────────────────────────────────────────
export async function getMedicineByBarcode(barcode: string): Promise<Medicine | null> {
  if (!isSupabaseConfigured()) {
    return MOCK_MEDICINES.find(m => m.barcode === barcode) ?? null
  }
  try {
    const { data, error } = await supabase
      .from('medicines')
      .select('*, category:categories(*), manufacturer:manufacturers(*)')
      .eq('barcode', barcode)
      .single()
    if (error) throw error
    return data as Medicine
  } catch (err) {
    console.error('[medicineService] getMedicineByBarcode failed:', err)
    return null
  }
}

// ─── searchMedicines ──────────────────────────────────────────────────────────
export async function searchMedicines(query: string): Promise<Medicine[]> {
  if (!isSupabaseConfigured()) {
    const q = query.toLowerCase()
    return MOCK_MEDICINES.filter(m =>
      m.name.toLowerCase().includes(q) ||
      (m.generic_name ?? '').toLowerCase().includes(q) ||
      (m.brand_name ?? '').toLowerCase().includes(q)
    ).slice(0, 8)
  }
  try {
    const { data, error } = await supabase
      .from('medicines')
      .select('id, name, name_ta, generic_name, slug, medicine_type, prescription_type, price_inr, rating, is_new, is_trending, is_emergency, category:categories(name, slug)')
      .or(`name.ilike.%${query}%,generic_name.ilike.%${query}%,brand_name.ilike.%${query}%`)
      .limit(8)
    if (error) throw error
    return (data as Medicine[]) ?? []
  } catch (err) {
    console.error('[medicineService] searchMedicines failed:', err)
    return []
  }
}

// ─── getPopularMedicines ──────────────────────────────────────────────────────
export async function getPopularMedicines(limit = 10): Promise<Medicine[]> {
  const result = await getMedicines({ sortBy: 'view_count', sortDir: 'desc', limit })
  return result.data
}

// ─── getNewlyAdded ────────────────────────────────────────────────────────────
export async function getNewlyAdded(limit = 10): Promise<Medicine[]> {
  const result = await getMedicines({ sortBy: 'created_at', sortDir: 'desc', limit })
  return result.data
}

// ─── getRecentlyUpdated ───────────────────────────────────────────────────────
export async function getRecentlyUpdated(limit = 10): Promise<Medicine[]> {
  const result = await getMedicines({ sortBy: 'updated_at', sortDir: 'desc', limit })
  return result.data
}

// ─── getFeatured ──────────────────────────────────────────────────────────────
export async function getFeatured(limit = 6): Promise<Medicine[]> {
  const result = await getMedicines({ isFeatured: true, limit })
  return result.data
}

// ─── getTrending ──────────────────────────────────────────────────────────────
export async function getTrending(limit = 10): Promise<Medicine[]> {
  const result = await getMedicines({ isTrending: true, limit })
  return result.data
}

// ─── getEmergencyMedicines ────────────────────────────────────────────────────
export async function getEmergencyMedicines(limit = 10): Promise<Medicine[]> {
  const result = await getMedicines({ isEmergency: true, limit })
  return result.data
}

// ─── getByCategory ────────────────────────────────────────────────────────────
export async function getByCategory(categorySlug: string, limit = 20): Promise<Medicine[]> {
  const result = await getMedicines({ category: categorySlug, limit })
  return result.data
}

// ─── getRelatedMedicines ──────────────────────────────────────────────────────
export async function getRelatedMedicines(categoryId: string, excludeId: string): Promise<Medicine[]> {
  if (!isSupabaseConfigured()) {
    return MOCK_MEDICINES.filter(m => m.category_id === categoryId && m.id !== excludeId).slice(0, 6)
  }
  try {
    const { data, error } = await supabase
      .from('medicines')
      .select('*, category:categories(*)')
      .eq('category_id', categoryId)
      .neq('id', excludeId)
      .limit(6)
    if (error) throw error
    return (data as Medicine[]) ?? []
  } catch (err) {
    console.error('[medicineService] getRelatedMedicines failed:', err)
    return []
  }
}

// ─── getAllCategories ─────────────────────────────────────────────────────────
export async function getAllCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return MOCK_CATEGORIES
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name')
    if (error) throw error
    return (data as Category[]) ?? []
  } catch (err) {
    console.error('[medicineService] getAllCategories failed:', err)
    return MOCK_CATEGORIES
  }
}

// ─── incrementViewCount ───────────────────────────────────────────────────────
export async function incrementViewCount(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return
  try {
    await supabase.rpc('increment_view_count', { medicine_id: id })
  } catch {
    // Non-critical, ignore
  }
}

// ─── Bookmark functions ───────────────────────────────────────────────────────
export async function addBookmark(userId: string, medicineId: string): Promise<void> {
  const { error } = await supabase.from('bookmarks').insert({ user_id: userId, medicine_id: medicineId })
  if (error) throw error
}

export async function removeBookmark(userId: string, medicineId: string): Promise<void> {
  const { error } = await supabase.from('bookmarks').delete().eq('user_id', userId).eq('medicine_id', medicineId)
  if (error) throw error
}

export async function isBookmarked(userId: string, medicineId: string): Promise<boolean> {
  const { data } = await supabase.from('bookmarks').select('id').eq('user_id', userId).eq('medicine_id', medicineId).single()
  return !!data
}

export async function getUserBookmarks(userId: string): Promise<Medicine[]> {
  try {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('medicines(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data?.map((b: { medicines: Medicine }) => b.medicines).filter(Boolean) as Medicine[] ?? []
  } catch (err) {
    console.error('[medicineService] getUserBookmarks failed:', err)
    return []
  }
}

// ─── Admin functions ──────────────────────────────────────────────────────────
export async function createMedicine(data: MedicineInsert): Promise<Medicine> {
  const { data: created, error } = await supabase.from('medicines').insert(data).select().single()
  if (error) throw error
  return created as Medicine
}

export async function updateMedicine(id: string, data: Partial<MedicineInsert>): Promise<Medicine> {
  const { data: updated, error } = await supabase.from('medicines').update(data).eq('id', id).select().single()
  if (error) throw error
  return updated as Medicine
}

export async function deleteMedicine(id: string): Promise<void> {
  const { error } = await supabase.from('medicines').delete().eq('id', id)
  if (error) throw error
}

export async function uploadMedicineImage(file: File, medicineId: string): Promise<string> {
  const ext = file.name.split('.').pop()
  const path = `${medicineId}/image.${ext}`
  const { error: uploadError } = await supabase.storage.from('medicine-images').upload(path, file, { upsert: true })
  if (uploadError) throw uploadError
  const { data: urlData } = supabase.storage.from('medicine-images').getPublicUrl(path)
  return urlData.publicUrl
}
