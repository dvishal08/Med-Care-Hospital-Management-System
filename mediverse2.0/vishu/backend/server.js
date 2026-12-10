const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const supabase = require('./config/supabaseClient');

// Load environment variables
dotenv.config();

// Intercept console.log and console.error to feed the live developer dashboard
global.logQueue = [];
const originalLog = console.log;
const originalError = console.error;

console.log = (...args) => {
  originalLog(...args);
  const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
  global.logQueue.push({ type: 'info', time: new Date().toLocaleTimeString(), message: msg });
  if (global.logQueue.length > 50) global.logQueue.shift();
};

console.error = (...args) => {
  originalError(...args);
  const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
  global.logQueue.push({ type: 'error', time: new Date().toLocaleTimeString(), message: msg });
  if (global.logQueue.length > 50) global.logQueue.shift();
};

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Serve Static Uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/medicines', require('./routes/medicines'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/dev', require('./routes/dev'));

// Basic health check route
app.get('/', (req, res) => {
  res.send('MediVerse Backend is running.');
});

// Seed Demo Data Function
const seedDemoData = async () => {
  try {
    const { count, error: countError } = await supabase
      .from('medicines')
      .select('*', { count: 'exact', head: true });

    if (countError && countError.code === 'PGRST116') {
      console.log('Medicines table might not exist or is empty.');
    }

    if (count === 0 || countError) {
      console.log('No medicines detected. Seeding demo data to Supabase...');
      
      const demoMedicines = [
        {
          name: 'Paracetamol',
          nameTa: 'பாரசிடமால்',
          genericName: 'Paracetamol 500mg',
          genericNameTa: 'பாரசிடமால் 500mg',
          manufacturer: 'GSK Consumer Healthcare',
          manufacturerTa: 'ஜிஎஸ்கே நுகர்வோர் சுகாதாரப் பாதுகாப்பு',
          price: 20,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Used for reducing fever and treating mild to moderate pain (headache, muscle ache, arthritis, backache, toothache, cold).',
            dosage: 'Adults: 1-2 tablets (500mg - 1000mg) every 4-6 hours as needed. Do not exceed 4000mg (8 tablets) in 24 hours.',
            sideEffects: 'Generally safe, but rare side effects include skin rash, swelling, or nausea. Severe liver damage can occur if overdosed.',
            warnings: 'Do not take with other Paracetamol-containing drugs. Avoid alcohol, which increases liver toxicity risk.',
            ageLimit: 'Safe for children above 2 months under pediatric dose guidelines. Adult dose applies only to ages 12 and above.',
            pregnancySafety: 'Considered safe during all stages of pregnancy when used at the lowest effective dose for the shortest duration.',
            storageInstructions: 'Store below 30°C in a dry place. Keep out of reach of children.',
            expiryAwareness: 'Always check the expiration date. Consuming expired paracetamol can lead to chemical degradation and loss of efficacy.',
            foodRelation: 'Take after food to prevent stomach upset.',
            howItWorks: 'Blocks pain pathways and inhibits fever-inducing chemicals in the central nervous system.',
            bodyImpact: 'brain'
          },
          detailsTa: {
            usage: 'காய்ச்சலைக் குறைக்கவும் மற்றும் லேசான முதல் மிதமான வலியை (தலைவலி, தசை வலி, மூட்டுவலி, முதுகுவலி, பல்வலி, சளி) தணிக்கவும் பயன்படுகிறது.',
            dosage: 'முதியவர்கள்: தேவைக்கேற்ப 4-6 மணி நேரத்திற்கு ஒருமுறை 1-2 மாத்திரைகள் (500mg - 1000mg). 24 மணிநேரத்தில் 4000mg (8 மாத்திரைகள்) தாண்டக்கூடாது.',
            sideEffects: 'பொதுவாக பாதுகாப்பானது, ஆனால் அரிதான பக்கவிளைவுகளில் தோல் தடிப்பு, வீக்கம் அல்லது குமட்டல் ஆகியவை அடங்கும். அதிகப்படியான அளவு கல்லீரல் பாதிப்பை ஏற்படுத்தலாம்.',
            warnings: 'பாரசிடமால் கொண்ட பிற மருந்துகளுடன் சேர்த்து எடுக்க வேண்டாம். கல்லீரல் பாதிப்பு அபாயத்தை அதிகரிக்கும் என்பதால் மது அருந்துவதைத் தவிர்க்கவும்.',
            ageLimit: 'குழந்தைகளுக்கான வழிகாட்டுதலின் கீழ் 2 மாதங்களுக்கு மேற்பட்ட குழந்தைகளுக்கு பாதுகாப்பானது. முதியவர்கள் அளவு 12 வயது மற்றும் அதற்கு மேற்பட்டவர்களுக்கு மட்டுமே பொருந்தும்.',
            pregnancySafety: 'கர்ப்ப காலத்தில் குறைந்தபட்சம் தேவையான அளவில், குறுகிய காலத்திற்கு பயன்படுத்தும் போது இது பாதுகாப்பானதாக கருதப்படுகிறது.',
            storageInstructions: '30°C-க்கு கீழ் உலர்ந்த இடத்தில் சேமிக்கவும். குழந்தைகளின் கைகளுக்கு எட்டாதவாறு வைக்கவும்.',
            expiryAwareness: 'எப்போதும் காலாவதி தேதியை சரிபார்க்கவும். காலாவதியான பாரசிடமால் வேதியியல் சிதைவு மற்றும் செயல்திறன் இழப்புக்கு வழிவகுக்கும்.',
            foodRelation: 'வயிற்று எரிச்சலைத் தவிர்க்க உணவு உண்ட பின் உட்கொள்ளவும்.',
            howItWorks: 'மத்திய நரம்பு மண்டலத்தில் வலி சமிக்ஞைகள் மற்றும் காய்ச்சலைத் தூண்டும் வேதிப்பொருட்களைத் தடுக்கிறது.',
            bodyImpact: 'brain'
          }
        },
        {
          name: 'Dolo 650',
          nameTa: 'டோலோ 650',
          genericName: 'Paracetamol 650mg',
          genericNameTa: 'பாரசிடமால் 650mg',
          manufacturer: 'Micro Labs Limited',
          manufacturerTa: 'மைக்ரோ லேப்ஸ் லிமிடெட்',
          price: 30,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Prescribed widely for high fever, dengue/malaria fever, joint pain, and severe headaches.',
            dosage: '1 tablet (650mg) every 6 hours. Do not take more than 4 tablets in a day.',
            sideEffects: 'May cause skin irritation, dizziness, or allergic reactions. Heavy use damages liver enzymes.',
            warnings: 'Do not repeat within 4 hours. Avoid taking on empty stomach to protect gastric lining.',
            ageLimit: 'Recommended for children above 12 years and adults. Not for infants unless prescribed.',
            pregnancySafety: 'Safe during pregnancy under medical guidance, but avoid high dosage during third trimester.',
            storageInstructions: 'Keep in dry cupboard, protected from moisture and heat.',
            expiryAwareness: 'Check blister pack for EXP date. Do not consume if foil is broken or discolored.',
            foodRelation: 'Best taken after meals with a glass of water.',
            howItWorks: 'Inhibits prostaglandin synthesis in the brain to reduce body temperature and alleviate pain.',
            bodyImpact: 'brain'
          },
          detailsTa: {
            usage: 'அதிக காய்ச்சல், டெங்கு/மலேரியா காய்ச்சல், மூட்டு வலி மற்றும் கடுமையான தலைவலிக்கு பரவலாக பரிந்துரைக்கப்படுகிறது.',
            dosage: 'ஒவ்வொரு 6 மணி நேரத்திற்கும் 1 மாத்திரை (650mg). ஒரு நாளில் 4 மாத்திரைகளுக்கு மேல் எடுக்க வேண்டாம்.',
            sideEffects: 'தோல் எரிச்சல், தலைச்சுற்றல் அல்லது ஒவ்வாமை எதிர்வினைகளை ஏற்படுத்தலாம். அதிகப்படியான பயன்பாடு கல்லீரல் என்சைம்களை பாதிக்கும்.',
            warnings: '4 மணி நேரத்திற்குள் மீண்டும் எடுக்க வேண்டாம். வயிற்றுப் பகுதியை பாதுகாக்க வெறும் வயிற்றில் எடுப்பதைத் தவிர்க்கவும்.',
            ageLimit: '12 வயதுக்கு மேற்பட்ட குழந்தைகள் மற்றும் பெரியவர்களுக்கு பரிந்துரைக்கப்படுகிறது. மருத்துவர் பரிந்துரைக்காதவரை குழந்தைகளுக்கு கொடுக்கக் கூடாது.',
            pregnancySafety: 'மருத்துவ வழிகாட்டுதலின் கீழ் கர்ப்ப காலத்தில் பாதுகாப்பானது, ஆனால் மூன்றாவது மூன்று மாதங்களில் அதிக அளவைத் தவிர்க்கவும்.',
            storageInstructions: 'ஈரப்பதம் மற்றும் வெப்பத்திலிருந்து பாதுகாக்கப்பட்ட உலர்ந்த அலமாரியில் வைக்கவும்.',
            expiryAwareness: 'காலாவதி தேதியை மாத்திரை அட்டையில் சரிபார்க்கவும். பேக் உடைந்திருந்தாலோ அல்லது நிறமாற்றம் அடைந்திருந்தாலோ உட்கொள்ள வேண்டாம்.',
            foodRelation: 'உணவு உண்ட பின் ஒரு கிளாஸ் தண்ணீருடன் உட்கொள்வது சிறந்தது.',
            howItWorks: 'மூளையில் புரோஸ்டாக்லாண்டின் உற்பத்தியைத் தடுத்து காய்ச்சலைக் குறைத்து வலியைத் தணிக்கிறது.',
            bodyImpact: 'brain'
          }
        },
        {
          name: 'Cetirizine',
          nameTa: 'செட்டிரைசின்',
          genericName: 'Cetirizine Hydrochloride 10mg',
          genericNameTa: 'செட்டிரைசின் ஹைட்ரோகுளோரைடு 10mg',
          manufacturer: 'Cipla Ltd',
          manufacturerTa: 'சிப்லா லிமிடெட்',
          price: 45,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Provides relief from cold, runny nose, sneezing, watery eyes, skin allergies, and hives.',
            dosage: '1 tablet (10mg) daily, preferably at night because it causes mild drowsiness.',
            sideEffects: 'Drowsiness, dry mouth, headache, fatigue, and sometimes stomach discomfort.',
            warnings: 'Avoid driving or operating heavy machinery after consumption due to sedative effect. Do not mix with sleeping pills.',
            ageLimit: 'Suitable for adults and children aged 6 years and older. Use syrup formulation for younger children.',
            pregnancySafety: 'Considered relatively safe, but consult doctor. Recommended only if clearly needed.',
            storageInstructions: 'Store in dry environment away from heat.',
            expiryAwareness: 'Ensure active chemical potency is maintained by keeping in original container.',
            foodRelation: 'Can be taken with or without food. Usually taken at night.',
            howItWorks: 'Blocks histamine receptors in the body, preventing allergic symptoms like runny nose and sneezing.',
            bodyImpact: 'respiratory'
          },
          detailsTa: {
            usage: 'சளி, மூக்கு ஒழுகுதல், தும்மல், கண் எரிச்சல், தோல் ஒவ்வாமை மற்றும் தடிப்புகளிலிருந்து நிவாரணம் அளிக்கிறது.',
            dosage: 'தினமும் 1 மாத்திரை (10mg), முன்னுரிமையாக இரவில் எடுக்கவும் ஏனெனில் இது லேசான தூக்கத்தை ஏற்படுத்தும்.',
            sideEffects: 'தூக்கக் கலக்கம், வாய் வறட்சி, தலைவலி, சோர்வு மற்றும் சில நேரங்களில் வயிற்று அசௌகரியம்.',
            warnings: 'ஏற்படும் மயக்க விளைவு காரணமாக உட்கொண்ட பிறகு வாகனம் ஓட்டுவதையோ அல்லது கனரக இயந்திரங்களை இயக்குவதையோ தவிர்க்கவும்.',
            ageLimit: 'பெரியவர்கள் மற்றும் 6 வயது மற்றும் அதற்கு மேற்பட்ட குழந்தைகளுக்கு ஏற்றது. இளைய குழந்தைகளுக்கு சிரப் பயன்படுத்தவும்.',
            pregnancySafety: 'ஒப்பீட்டளவில் பாதுகாப்பானதாகக் கருதப்படுகிறது, ஆனால் மருத்துவரை அணுகவும். தேவைப்பட்டால் மட்டுமே பரிந்துரைக்கப்படுகிறது.',
            storageInstructions: 'வெப்பத்திலிருந்து விலகி உலர்ந்த சூழலில் சேமிக்கவும்.',
            expiryAwareness: 'அசல் கொள்கலனில் வைத்திருப்பதன் மூலம் செயலில் உள்ள வேதியியல் ஆற்றல் பராமரிக்கப்படுவதை உறுதிசெய்க.',
            foodRelation: 'உணவுடன் அல்லது உணவின்றி உட்கொள்ளலாம். பொதுவாக இரவில் பரிந்துரைக்கப்படுகிறது.',
            howItWorks: 'உடலில் உள்ள ஹிஸ்டமைன் ஏற்பிகளைத் தடுத்து, மூக்கு ஒழுகுதல் மற்றும் தும்மல் போன்ற ஒவ்வாமை அறிகுறிகளை நிறுத்துகிறது.',
            bodyImpact: 'respiratory'
          }
        },
        {
          name: 'Amoxicillin',
          nameTa: 'அமாக்ஸிலின்',
          genericName: 'Amoxicillin 500mg',
          genericNameTa: 'அமாக்ஸிலின் 500mg',
          manufacturer: 'Abbott Healthcare',
          manufacturerTa: 'அபோட் ஹெல்த்கேர்',
          price: 110,
          isDangerous: true,
          image: '',
          detailsEn: {
            usage: 'Antibiotic used to treat bacterial infections of ears, nose, throat, urinary tract, and skin.',
            dosage: 'Typically 1 capsule (500mg) three times daily for 5-7 days. Must complete the full course even if feeling better.',
            sideEffects: 'Diarrhea, nausea, vomiting, skin rash, yeast infection, or abdominal pain.',
            warnings: 'Do not use if allergic to penicillin. Overuse or incomplete courses lead to bacterial resistance.',
            ageLimit: 'Dosing depends strictly on weight for children. Adult dose for ages 12+.',
            pregnancySafety: 'Generally considered safe for pregnant women, but must be taken under prescription.',
            storageInstructions: 'Store below 25°C. Reconstituted suspensions must be refrigerated.',
            expiryAwareness: 'Never take expired antibiotics. Degradation can reduce antibacterial effect and create toxic sub-products.',
            foodRelation: 'Take immediately before or with a meal to reduce gastrointestinal discomfort.',
            howItWorks: 'Inhibits bacterial cell wall synthesis, leading to the destruction of the infecting bacteria.',
            bodyImpact: 'circulatory'
          },
          detailsTa: {
            usage: 'காதுகள், மூக்கு, தொண்டை, சிறுநீர் பாதை மற்றும் தோலின் பாக்டீரியா தொற்றுகளுக்கு சிகிச்சையளிக்கப் பயன்படும் ஒரு ஆண்டிபயாடிக்.',
            dosage: 'பொதுவாக 5-7 நாட்களுக்கு ஒரு நாளைக்கு மூன்று முறை 1 கேப்ஸ்யூல் (500mg). உடல்நிலை சீரானாலும் முழு কোর্ஸையும் முடிக்க வேண்டும்.',
            sideEffects: 'வயிற்றுப்போக்கு, குமட்டல், வாந்தி, தோல் தடிப்பு, ஈஸ்ட் தொற்று அல்லது வயிற்று வலி.',
            warnings: 'பென்சிலினுக்கு ஒவ்வாமை இருந்தால் பயன்படுத்த வேண்டாம். தவறான பயன்பாடு அல்லது பாதியில் நிறுத்துவது பாக்டீரியா எதிர்ப்பிற்கு வழிவகுக்கும்.',
            ageLimit: 'குழந்தைகளுக்கு மாத்திரை அளவு எடையைப் பொறுத்தது. 12+ வயதினருக்கான பெரியவர்கள் அளவு பொருந்தும்.',
            pregnancySafety: 'பொதுவாக கர்ப்பிணிப் பெண்களுக்கு பாதுகாப்பானதாகக் கருதப்படுகிறது, ஆனால் மருத்துவரின் பரிந்துரையின் பேரில் மட்டுமே எடுக்க வேண்டும்.',
            storageInstructions: '25°C-க்கு கீழே சேமிக்கவும். சிரப் மருந்துகளை குளிர்சாதன பெட்டியில் வைக்க வேண்டும்.',
            expiryAwareness: 'காலாவதியான ஆன்டிபயாடிக்குகளை ஒருபோதும் எடுக்க வேண்டாம். இது செயல்திறனைக் குறைப்பதுடன் நச்சுத்தன்மையை உருவாக்கலாம்.',
            foodRelation: 'வயிற்று உபாதைகளைக் குறைக்க உணவுக்கு சற்று முன்பாக அல்லது உணவுடன் சேர்த்து உட்கொள்ளவும்.',
            howItWorks: 'பாக்டீரியாக்களின் செல் சுவர் உற்பத்தியைத் தடுத்து, அவற்றை அழிக்கிறது.',
            bodyImpact: 'circulatory'
          }
        },
        {
          name: 'ORS',
          nameTa: 'ஓஆர்எஸ் (உப்புச் சர்க்கரை கரைசல்)',
          genericName: 'Oral Rehydration Salts',
          genericNameTa: 'வாய்வழி நீரேற்ற உப்புகள்',
          manufacturer: 'FDC Limited',
          manufacturerTa: 'எஃப்டிசி லிமிடெட்',
          price: 20,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Used to restore fluids and electrolytes lost due to dehydration, diarrhea, vomiting, or heavy sweating during exercise.',
            dosage: 'Dissolve entire packet in 1 liter of clean drinking water. Drink small sips throughout the day.',
            sideEffects: 'Extremely safe. Rare side effects include mild vomiting if consumed too quickly.',
            warnings: 'Do not boil or heat the solution after mixing. Use only clean drinking water. Discard unused solution after 24 hours.',
            ageLimit: 'Safe for all age groups, including infants, under appropriate consumption rates.',
            pregnancySafety: 'Entirely safe during pregnancy and lactation. Excellent for preventing dehydration.',
            storageInstructions: 'Store unmixed powder packets in a cool, dry place. Keep mixed solution covered.',
            expiryAwareness: 'Ensure powder is free-flowing and has no clumps. Hardened powder may indicate moisture entry.',
            foodRelation: 'Sip continuously throughout the day, independent of food timings.',
            howItWorks: 'Restores electrolyte balance and hydration status in cells via sodium-glucose cotransport mechanism.',
            bodyImpact: 'digestive'
          },
          detailsTa: {
            usage: 'நீர்ச்சத்து குறைபாடு, வயிற்றுப்போக்கு, வாந்தி அல்லது உடற்பயிற்சியின் போது அதிக வியர்வை காரணமாக இழந்த திரவங்கள் மற்றும் எலக்ட்ரோலைட்டுகளை மீட்டெடுக்கப்ப்படுகிறது.',
            dosage: 'முழு பாக்கெட்டையும் 1 லிட்டர் சுத்தமான குடிநீரில் கரைக்கவும். நாள் முழுவதும் சிறிய அளவில் பருகவும்.',
            sideEffects: 'மிகவும் பாதுகாப்பானது. மிக விரைவாக குடித்தால் லேசான வாந்தி ஏற்படுவது அரிதான பக்கவிளைவாகும்.',
            warnings: 'கரைத்த பிறகு கரைசலை கொதிக்க வைக்கவோ அல்லது சூடாக்கவோ கூடாது. சுத்தமான குடிநீரை மட்டுமே பயன்படுத்தவும். 24 மணி நேரத்திற்குப் பிறகு பயன்படுத்தாத கரைசலை ஊற்றிவிடவும்.',
            ageLimit: 'கைக்குழந்தைகள் உட்பட அனைத்து வயதினருக்கும் தகுந்த அளவில் பாதுகாப்பானது.',
            pregnancySafety: 'கர்ப்பம் மற்றும் பாலூட்டும் காலங்களில் முற்றிலும் பாதுகாப்பானது. நீரிழப்பைத் தடுக்க சிறந்தது.',
            storageInstructions: 'கரைக்காத தூள் பாக்கெட்டுகளை குளிர்ந்த, உலர்ந்த இடத்தில் சேமிக்கவும். கரைத்த கரைசலை மூடி வைக்கவும்.',
            expiryAwareness: 'தூள் கட்டியாக இல்லாமல் இருப்பதை உறுதிசெய்யவும். கெட்டியான தூள் ஈரப்பதம் உள்ளே நுழைந்ததைக் குறிக்கலாம்.',
            foodRelation: 'உணவைப் பொருட்படுத்தாமல் நாள் முழுவதும் தொடர்ந்து பருகி வரவும்.',
            howItWorks: 'சோடியம்-குளுக்கோஸ் கடத்தல் மூலம் செல்களில் நீர்ச்சத்து மற்றும் எலக்ட்ரோலைட் சமநிலையை மீட்டெடுக்கிறது.',
            bodyImpact: 'digestive'
          }
        },
        {
          name: 'Vitamin C',
          nameTa: 'வைட்டமின் சி',
          genericName: 'Ascorbic Acid 500mg',
          genericNameTa: 'அஸ்கார்பிக் அமிலம் 500mg',
          manufacturer: 'Abbott Healthcare (Limcee)',
          manufacturerTa: 'அபோட் ஹெல்த்கேர் (லிம்சி)',
          price: 40,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Treats Vitamin C deficiency, boosts immunity, improves skin health, promotes wound healing, and acts as a powerful antioxidant.',
            dosage: '1 chewable tablet daily, or as advised by a doctor. Chew thoroughly before swallowing.',
            sideEffects: 'Rare in daily doses. Megadoses can cause diarrhea, stomach cramps, and kidney stones.',
            warnings: 'Patients with kidney stones should avoid high doses. Consult doctor if taking iron supplements.',
            ageLimit: 'Safe for children above 4 years with age-appropriate dose. Chewable tablets suitable for ages 6+.',
            pregnancySafety: 'Recommended daily allowance is safe and essential. Avoid extreme megadoses.',
            storageInstructions: 'Keep in a dry place below 25°C, away from light to prevent oxidation.',
            expiryAwareness: 'Oxidized Vitamin C tablets turn yellow or brown and lose active health benefits.',
            foodRelation: 'Best taken in the morning after breakfast for optimal absorption.',
            howItWorks: 'Acts as an antioxidant, supports immune cell function, and promotes collagen synthesis.',
            bodyImpact: 'digestive'
          },
          detailsTa: {
            usage: 'வைட்டமின் சி குறைபாட்டிற்கு சிகிச்சையளிக்கிறது, நோய் எதிர்ப்பு சக்தியை அதிகரிக்கிறது, தோல் ஆரோக்கியத்தை மேம்படுத்துகிறது, காயங்களை குணமாக்குகிறது.',
            dosage: 'தினமும் 1 மெல்லும் மாத்திரை, அல்லது மருத்துவர் அறிவுறுத்தியபடி. விழுங்குவதற்கு முன் நன்றாக மென்று சாப்பிடவும்.',
            sideEffects: 'தினசரி அளவில் பக்கவிளைவுகள் அரிது. மிக அதிக அளவு வயிற்றுப்போக்கு, வயிற்றுப் பிடிப்பு மற்றும் சிறுநீரகக் கற்களை ஏற்படுத்தலாம்.',
            warnings: 'சிறுநீரகக் கற்கள் உள்ளவர்கள் அதிக அளவுகளைத் தவிர்க்க வேண்டும். இரும்புச்சத்து மாத்திரைகள் எடுத்தால் மருத்துவரை அணுகவும்.',
            ageLimit: 'வயதுக்கு ஏற்ற அளவில் 4 வயதுக்கு மேற்பட்ட குழந்தைகளுக்கு பாதுகாப்பானது. 6+ வயதினருக்கு மெல்லும் மாத்திரைகள் ஏற்றது.',
            pregnancySafety: 'பரிந்துரைக்கப்பட்ட தினசரி அளவு பாதுகாப்பானது மற்றும் அவசியமானது. மிக அதிக அளவுகளைத் தவிர்க்கவும்.',
            storageInstructions: 'ஆக்ஸிஜனேற்றத்தைத் தடுக்க ஒளியிலிருந்து விலகி 25°C-க்கு கீழே உலர்ந்த இடத்தில் வைக்கவும்.',
            expiryAwareness: 'ஆக்ஸிஜனேற்றப்பட்ட வைட்டமின் சி மாத்திரைகள் மஞ்சள் அல்லது பழுப்பு நிறமாக மாறி, அவற்றின் செயலில் உள்ள ஆரோக்கிய நன்மைகளை இழக்கும்.',
            foodRelation: 'சிறந்த உறிஞ்சுதலுக்கு காலையில் காலை உணவுக்கு பின் எடுத்துக்கொள்வது சிறந்தது.',
            howItWorks: 'ஆன்டிஆக்ஸிடன்ட்டாக செயல்பட்டு, நோய் எதிர்ப்பு செல்களின் செயல்பாட்டை ஆதரிக்கிறது மற்றும் கொலாஜன் உற்பத்தியை ஊக்குவிக்கிறது.',
            bodyImpact: 'digestive'
          }
        },
        {
          name: 'Metformin',
          nameTa: 'மெட்ஃபார்மின் / கிளைகோமெட்',
          genericName: 'Metformin Hydrochloride 500mg',
          genericNameTa: 'மெட்ஃபார்மின் ஹைட்ரோகுளோரைடு 500mg',
          manufacturer: 'USV Private Limited',
          manufacturerTa: 'யுஎஸ்வி பிரைவேட் லிமிடெட்',
          price: 15,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Used to control blood sugar levels in patients with type 2 diabetes mellitus.',
            dosage: '1 tablet daily with dinner or breakfast, or as prescribed by a medical doctor.',
            sideEffects: 'Nausea, diarrhea, abdominal bloating, or metallic taste in the mouth.',
            warnings: 'Avoid excessive alcohol. High risk of lactic acidosis in kidney patients.',
            ageLimit: 'Safe for children above 10 years and adults under medical guidance.',
            pregnancySafety: 'Often switched to insulin during pregnancy, consult your doctor before use.',
            storageInstructions: 'Store below 25°C in a dry place.',
            expiryAwareness: 'Discard if the blister foil is torn or if tablets show discolouration.',
            foodRelation: 'Take strictly with or immediately after meals to reduce stomach upset.',
            howItWorks: 'Lowers glucose production in the liver and improves body insulin sensitivity.',
            bodyImpact: 'digestive'
          },
          detailsTa: {
            usage: 'வகை 2 நீரிழிவு நோயில் இரத்த சர்க்கரை அளவைக் கட்டுப்படுத்தப் பயன்படுகிறது.',
            dosage: 'தினமும் இரவு உணவு அல்லது காலை உணவுடன் 1 மாத்திரை, அல்லது மருத்துவர் அறிவுறுத்தியபடி.',
            sideEffects: 'குமட்டல், வயிற்றுப்போக்கு, வயிற்று உப்புசம், வாயில் உலோகச் சுவை.',
            warnings: 'அதிகப்படியான மதுவைத் தவிர்க்கவும். சிறுநீரக நோயாளிகளுக்கு லாக்டிக் அசிடோசிஸ் ஏற்படும் அபாயம் உள்ளது.',
            ageLimit: '10 வயதுக்கு மேற்பட்ட குழந்தைகள் மற்றும் பெரியவர்களுக்கு மருத்துவ வழிகாட்டுதலின் கீழ் பாதுகாப்பானது.',
            pregnancySafety: 'பொதுவாக இன்சுலினுக்கு மாற்றப்படும், பயன்படுத்துவதற்கு முன் மருத்துவரை அணுகவும்.',
            storageInstructions: '25°C-க்கு கீழ் உலர்ந்த இடத்தில் சேமிக்கவும்.',
            expiryAwareness: 'மாத்திரை அட்டை கிழிந்திருந்தாலோ அல்லது நிறமாற்றம் அடைந்திருந்தாலோ பயன்படுத்த வேண்டாம்.',
            foodRelation: 'வயிற்று கோளாறுகளைத் தவிர்க்க கண்டிப்பாக உணவுடன் அல்லது உணவுக்குப் பிறகு உடனடியாக எடுத்துக்கொள்ள வேண்டும்.',
            howItWorks: 'கல்லீரலில் குளுக்கோஸ் உற்பத்தியைக் குறைக்கிறது மற்றும் உடலின் இன்சுலின் உணர்திறனை மேம்படுத்துகிறது.',
            bodyImpact: 'digestive'
          }
        },
        {
          name: 'Atorvastatin',
          nameTa: 'அடோர்வாஸ்டாடின்',
          genericName: 'Atorvastatin Calcium 10mg',
          genericNameTa: 'அடோர்வாஸ்டாடின் கால்சியம் 10mg',
          manufacturer: 'Pfizer Ltd',
          manufacturerTa: 'ஃபைசர் லிமிடெட்',
          price: 65,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Used to lower high cholesterol and reduce the risk of heart attacks or stroke.',
            dosage: 'Usually 1 tablet daily, preferably in the evening or at bedtime.',
            sideEffects: 'Muscle pain, headache, nasal inflammation, or increased liver enzymes.',
            warnings: 'Inform doctor immediately if unexplained muscle pain or weakness occurs. Avoid grapefruit juice.',
            ageLimit: 'Recommended for adults and children above 10 years with familial hypercholesterolemia.',
            pregnancySafety: 'Highly unsafe in pregnancy. Can cause fetal damage. Discontinue if pregnant.',
            storageInstructions: 'Store in a dry place below 30°C.',
            expiryAwareness: 'Check expiration date. Do not take if pills are powdery or brittle.',
            foodRelation: 'Can be taken with or without food at any time of day, but keep the timing consistent.',
            howItWorks: 'Blocks the HMG-CoA reductase enzyme in the liver, reducing bad cholesterol (LDL) production.',
            bodyImpact: 'circulatory'
          },
          detailsTa: {
            usage: 'அதிக கொழுப்பைக் குறைக்கவும், மாரடைப்பு அபாயத்தைக் குறைக்கவும் பயன்படுகிறது.',
            dosage: 'பொதுவாக தினமும் 1 மாத்திரை, முன்னுரிமையாக மாலை அல்லது படுக்கை நேரத்தில்.',
            sideEffects: 'தசை வலி, தலைவலி, மூக்கடைப்பு, கல்லீரல் என்சைம்கள் அதிகரிப்பு.',
            warnings: 'விவரிக்க முடியாத தசை வலி அல்லது பலவீனம் ஏற்பட்டால் உடனடியாக மருத்துவரிடம் தெரிவிக்கவும். கிரேப்ஃபுரூட் சாற்றைத் தவிர்க்கவும்.',
            ageLimit: 'குடும்ப வகை இரத்தக் கொழுப்பு நோய் உள்ள பெரியவர்கள் மற்றும் 10 வயதுக்கு மேற்பட்ட குழந்தைகளுக்கு பரிந்துரைக்கப்படுகிறது.',
            pregnancySafety: 'கர்ப்ப காலத்தில் மிகவும் பாதுகாப்பற்றது. கருவில் உள்ள குழந்தைக்கு பாதிப்பை ஏற்படுத்தும். கர்ப்பமானால் உடனே நிறுத்தவும்.',
            storageInstructions: '30°C-க்கு கீழே உலர்ந்த இடத்தில் சேமிக்கவும்.',
            expiryAwareness: 'காலாவதி தேதியைச் சரிபார்க்கவும். மாத்திரைகள் தூளாகவோ அல்லது உடையக்கூடியதாகவோ இருந்தால் எடுக்க வேண்டாம்.',
            foodRelation: 'உணவுடன் அல்லது உணவின்றி நாளின் எந்த நேரத்திலும் எடுக்கலாம், ஆனால் ஒரே நேரத்தை கடைபிடிக்கவும்.',
            howItWorks: 'கல்லீரலில் உள்ள HMG-CoA ரிடக்டேஸ் என்ற நொதியைத் தடுத்து, கெட்ட கொழுப்பின் (LDL) உற்பத்தியைக் குறைக்கிறது.',
            bodyImpact: 'circulatory'
          }
        },
        {
          name: 'Ibuprofen',
          nameTa: 'ஐபுபுரோஃபென்',
          genericName: 'Ibuprofen 400mg',
          genericNameTa: 'ஐபுபுரோஃபென் 400mg',
          manufacturer: 'Abbott Healthcare',
          manufacturerTa: 'அபோட் ஹெல்த்கேர்',
          price: 18,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Non-steroidal anti-inflammatory drug (NSAID) used to relieve pain, swelling, and joint stiffness.',
            dosage: '1 tablet 2-3 times daily after food, as directed by doctor. Do not exceed 1200mg/day.',
            sideEffects: 'Heartburn, stomach upset, nausea, headache, or mild dizziness.',
            warnings: 'Long term use increases risk of stomach ulcers and heart disease. Avoid if you have active stomach bleeding.',
            ageLimit: 'Adult dose for children above 12 years. Pediatric suspension is preferred for younger children.',
            pregnancySafety: 'Avoid during the third trimester of pregnancy as it can harm the fetal heart and kidneys.',
            storageInstructions: 'Store away from direct light and moisture, below 25°C.',
            expiryAwareness: 'Expired Ibuprofen degrades chemically and can increase risk of stomach irritation.',
            foodRelation: 'Must be taken with food, milk, or antacids to protect the stomach lining.',
            howItWorks: 'Blocks COX enzymes, reducing the synthesis of inflammatory prostaglandins that trigger pain and swelling.',
            bodyImpact: 'brain'
          },
          detailsTa: {
            usage: 'வலி, வீக்கம் மற்றும் மூட்டு இறுக்கத்தை தணிக்க பயன்படும் ஸ்டெராய்டல்லாத அழற்சி எதிர்ப்பு மருந்து (NSAID).',
            dosage: 'உணவுக்குப் பின் ஒரு நாளைக்கு 2-3 முறை 1 மாத்திரை, அல்லது மருத்துவர் அறிவுறுத்தலின்படி. ஒரு நாளைக்கு 1200mg-க்கு மேல் எடுக்கக்கூடாது.',
            sideEffects: 'நெஞ்செரிச்சல், வயிற்று உபாதை, குமட்டல், தலைவலி, லேசான தலைச்சுற்றல்.',
            warnings: 'நீண்ட கால பயன்பாடு வயிற்று புண் மற்றும் இதய நோய் அபாயத்தை அதிகரிக்கிறது. வயிற்றில் இரத்தப்போக்கு இருந்தால் தவிர்க்கவும்.',
            ageLimit: '12 வயதுக்கு மேற்பட்ட குழந்தைகளுக்கு பெரியவர்கள் அளவு. இளைய குழந்தைகளுக்கு திரவ மருந்து பரிந்துரைக்கப்படுகிறது.',
            pregnancySafety: 'கர்ப்பத்தின் மூன்றாவது மூன்று மாதங்களில் தவிர்க்கவும், ஏனெனில் இது கருவின் இதயம் மற்றும் சிறுநீரகங்களை பாதிக்கும்.',
            storageInstructions: 'நேரடி ஒளி மற்றும் ஈரப்பதத்திலிருந்து விலகி, 25°C-க்கு கீழே சேமிக்கவும்.',
            expiryAwareness: 'காலாவதியான ஐபுபுரோஃபென் வேதியியல் ரீதியாக சிதைந்து வயிற்று எரிச்சல் அபாயத்தை அதிகரிக்கும்.',
            foodRelation: 'வயிற்றுப் பகுதியை பாதுகாக்க கண்டிப்பாக உணவு, பால் அல்லது ஆன்டாசிட்களுடன் எடுத்துக்கொள்ள வேண்டும்.',
            howItWorks: 'COX நொதிகளைத் தடுத்து, வலி மற்றும் வீக்கத்தைத் தூண்டும் அழற்சி புரோஸ்டாக்லாண்டின்களின் உற்பத்தியைக் குறைக்கிறது.',
            bodyImpact: 'brain'
          }
        },
        {
          name: 'Pantoprazole',
          nameTa: 'பான்டோபிரசோல்',
          genericName: 'Pantoprazole Sodium 40mg',
          genericNameTa: 'பான்டோபிரசோல் சோடியம் 40mg',
          manufacturer: 'Alkem Laboratories',
          manufacturerTa: 'அல்கெம் லேபாரட்டரிஸ்',
          price: 50,
          isDangerous: false,
          image: '',
          detailsEn: {
            usage: 'Used to treat acid reflux, heartburn, gastroesophageal reflux disease (GERD), and stomach ulcers.',
            dosage: '1 tablet daily in the morning, at least 1 hour before breakfast.',
            sideEffects: 'Headache, diarrhea, flatulence, dry mouth, or joint pain.',
            warnings: 'Long-term use may cause low magnesium levels and increase risk of bone fractures.',
            ageLimit: 'Suitable for adults and children aged 12 years and older under doctor advice.',
            pregnancySafety: 'Use only if clearly needed. Consult doctor before taking.',
            storageInstructions: 'Store in a dry place protected from light, below 30°C.',
            expiryAwareness: 'Check foil pack expiry. Expired PPIs lose ability to control gastric acid production.',
            foodRelation: 'Take strictly on an empty stomach, at least 1 hour before the first meal of the day.',
            howItWorks: 'Inhibits proton pumps in the stomach lining, drastically reducing gastric acid secretion.',
            bodyImpact: 'digestive'
          },
          detailsTa: {
            usage: 'அமிலத்தன்மை, நெஞ்செரிச்சல் (GERD) மற்றும் வயிற்றுப் புண்களுக்கு சிகிச்சையளிக்கப் பயன்படுகிறது.',
            dosage: 'தினமும் காலையில், காலை உணவுக்கு 1 மணி நேரத்திற்கு முன் 1 மாத்திரை.',
            sideEffects: 'தலைவலி, வயிற்றுப்போக்கு, வாய்வுத் தொல்லை, வாய் வறட்சி, மூட்டு வலி.',
            warnings: 'நீண்ட கால பயன்பாடு மெக்னீசியம் அளவைக் குறைந்து எலும்பு முறிவு அபாயத்தை அதிகரிக்கலாம்.',
            ageLimit: 'மருத்துவர் அறிவுறுத்தலின் பேரில் பெரியவர்கள் மற்றும் 12 வயதுக்கு மேற்பட்ட குழந்தைகளுக்கு ஏற்றது.',
            pregnancySafety: 'தேவைப்பட்டால் மட்டுமே பயன்படுத்தவும். எடுத்துக்கொள்வதற்கு முன் மருத்துவரை அணுகவும்.',
            storageInstructions: 'ஒளியிலிருந்து பாதுகாக்கப்பட்ட உலர்ந்த இடத்தில், 30°C-க்கு கீழே சேமிக்கவும்.',
            expiryAwareness: 'காலாவதி தேதியைச் சரிபார்க்கவும். காலாவதியான மாத்திரைகள் வயிற்று அமிலத்தைக் கட்டுப்படுத்தும் ஆற்றலை இழக்கின்றன.',
            foodRelation: 'நாளின் முதல் உணவுக்கு குறைந்தது 1 மணி நேரத்திற்கு முன் வெறும் வயிற்றில் மட்டுமே உட்கொள்ள வேண்டும்.',
            howItWorks: 'வயிற்றுச் சுவரில் உள்ள புரோட்டான் பம்புகளைத் தடுத்து, இரைப்பை அமிலச் சுரப்பைத் தீவிரமாகக் குறைக்கிறது.',
            bodyImpact: 'digestive'
          }
        }
      ];

      const { error: insertError } = await supabase.from('medicines').insert(demoMedicines);
      if (insertError) {
        console.error('Failed to insert demo data into Supabase:', insertError.message);
      } else {
        console.log('Demo medicines seeded successfully!');
      }
    } else {
      console.log('Supabase already contains medicine data. Skipping seeding.');
    }
  } catch (error) {
    console.error('Error seeding demo data:', error.message);
  }
};

// Seed immediately on startup
setTimeout(() => {
  seedDemoData();
}, 2000);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
