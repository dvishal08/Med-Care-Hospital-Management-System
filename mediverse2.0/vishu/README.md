# MediVerse 🏥

A full-stack, AI-powered Medicine Information Web Application featuring bilingual guides in **Tamil** and **English**, OCR scanning of medicine packages, barcode parsing, native voice reading, an interactive SVG body mapping interface, and a contextual AI pharmacist chatbot.

---

## Technical Stack

- **Frontend**: React + Vite + Tailwind CSS v3 + Framer Motion (Animations)
- **Scanner**: Tesseract.js (Client-side OCR) + HTML5-QRCode (Barcode/QR code scanning)
- **Backend**: Node.js + Express.js
- **Database**: MongoDB (Mongoose Schema)
- **AI features**: Gemini API (`@google/generative-ai`) with a robust mock-AI fallback

---

## Directory Structure

```text
vishu/
├── backend/
│   ├── config/db.js           # MongoDB connection configuration
│   ├── models/Medicine.js     # Mongoose Schema (English & Tamil fields)
│   ├── routes/
│   │   ├── medicines.js       # Medicines CRUD + fuzzy label matching
│   │   └── ai.js              # Gemini Chatbot & OCR Raw Analyzer
│   ├── uploads/               # Saved images from Admin Panel
│   ├── .env                   # Environment keys (PORT, MONGODB_URI, GEMINI_API_KEY)
│   ├── package.json           # Express dependencies
│   └── server.js              # Express app + Auto DB seeder
└── frontend/
    ├── src/
    │   ├── components/        # Reusable UI parts (Scanner, BodyVisualizer, Navbar)
    │   ├── context/           # Dark mode & Tamil/English toggles
    │   ├── pages/             # App views (Home, Search, Details, Admin, Emergency)
    │   ├── App.jsx            # Router and layout controller
    │   └── main.jsx           # Mounting entry
    ├── index.html             # SEO header template
    └── tailwind.config.js     # Tailwind v3 theme tokens
```

---

## Installation & Running Setup

Ensure you have **MongoDB** running locally on your computer:
```bash
# Default local instance link:
mongodb://127.0.0.1:27017/mediverse
```

### 1. Launch Backend API Server
Open a terminal in the `backend/` directory:
```bash
# Move to backend folder
cd backend

# Install dependencies
npm install

# Start server in development mode (launches server.js with nodemon)
npm run dev
```
The backend server runs on `http://localhost:5000`.
*On startup, the server automatically seeds the database with realistic demo entries (Paracetamol, Dolo 650, Cetirizine, Amoxicillin, ORS, Vitamin C) if empty.*

### 2. Launch Frontend Application
Open a new terminal window/tab in the `frontend/` directory:
```bash
# Move to frontend folder
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```
Vite will launch the site at `http://localhost:5173`. Open this URL in your web browser.

---

## Premium Features Overview

1. **Bilingual Toggle**: Instantly translate the interface, medical usages, and instructions between Tamil and English.
2. **Text-to-Speech**: Integrated SpeechSynthesis button speaks out dosages, side effects, and precautions using native English and Tamil voices.
3. **Emergency Red Alerts**: Flashing red alarm panel highlights high-risk medications (e.g. antibiotics or custom dangerous tags) warning users against self-medicating.
4. **Body Visualizer**: Displays how a medication targets specific physiological regions (Nervous, Respiratory, Digestive, Circulatory) using glowing, pulsating vector layers.
5. **AI Pharmacist Chatbot**: A contextual assistant drawer powered by Gemini (or local DB-backed mock chatbot fallback) answering custom questions like *"Can I take this after food?"*.
