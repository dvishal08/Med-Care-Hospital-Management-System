import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Plus, Edit2, Trash2, Save, X, Image, ShieldAlert, Check } from 'lucide-react';

export default function AdminPanel() {
  const { isTamil, t } = useLanguage();
  const [medicines, setMedicines] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [genericName, setGenericName] = useState('');
  const [genericNameTa, setGenericNameTa] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [manufacturerTa, setManufacturerTa] = useState('');
  const [price, setPrice] = useState('');
  const [isDangerous, setIsDangerous] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [bodyImpact, setBodyImpact] = useState('brain');

  // English details
  const [usageEn, setUsageEn] = useState('');
  const [dosageEn, setDosageEn] = useState('');
  const [sideEffectsEn, setSideEffectsEn] = useState('');
  const [warningsEn, setWarningsEn] = useState('');
  const [ageLimitEn, setAgeLimitEn] = useState('');
  const [pregnancySafetyEn, setPregnancySafetyEn] = useState('');
  const [storageInstructionsEn, setStorageInstructionsEn] = useState('');
  const [expiryAwarenessEn, setExpiryAwarenessEn] = useState('');
  const [foodRelationEn, setFoodRelationEn] = useState('');
  const [howItWorksEn, setHowItWorksEn] = useState('');

  // Tamil details
  const [usageTa, setUsageTa] = useState('');
  const [dosageTa, setDosageTa] = useState('');
  const [sideEffectsTa, setSideEffectsTa] = useState('');
  const [warningsTa, setWarningsTa] = useState('');
  const [ageLimitTa, setAgeLimitTa] = useState('');
  const [pregnancySafetyTa, setPregnancySafetyTa] = useState('');
  const [storageInstructionsTa, setStorageInstructionsTa] = useState('');
  const [expiryAwarenessTa, setExpiryAwarenessTa] = useState('');
  const [foodRelationTa, setFoodRelationTa] = useState('');
  const [howItWorksTa, setHowItWorksTa] = useState('');

  useEffect(() => {
    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/medicines');
      if (res.ok) {
        const data = await res.json();
        setMedicines(data);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load medicines from repository.');
    }
  };

  const handleEditClick = (med) => {
    setEditingId(med._id);
    setName(med.name);
    setNameTa(med.nameTa || '');
    setGenericName(med.genericName);
    setGenericNameTa(med.genericNameTa || '');
    setManufacturer(med.manufacturer);
    setManufacturerTa(med.manufacturerTa || '');
    setPrice(med.price);
    setIsDangerous(med.isDangerous);
    setBodyImpact(med.detailsEn.bodyImpact || 'brain');

    // Populate details En
    setUsageEn(med.detailsEn.usage);
    setDosageEn(med.detailsEn.dosage);
    setSideEffectsEn(med.detailsEn.sideEffects);
    setWarningsEn(med.detailsEn.warnings);
    setAgeLimitEn(med.detailsEn.ageLimit);
    setPregnancySafetyEn(med.detailsEn.pregnancySafety);
    setStorageInstructionsEn(med.detailsEn.storageInstructions);
    setExpiryAwarenessEn(med.detailsEn.expiryAwareness);
    setFoodRelationEn(med.detailsEn.foodRelation || '');
    setHowItWorksEn(med.detailsEn.howItWorks || '');

    // Populate details Ta
    setUsageTa(med.detailsTa.usage);
    setDosageTa(med.detailsTa.dosage);
    setSideEffectsTa(med.detailsTa.sideEffects);
    setWarningsTa(med.detailsTa.warnings);
    setAgeLimitTa(med.detailsTa.ageLimit);
    setPregnancySafetyTa(med.detailsTa.pregnancySafety);
    setStorageInstructionsTa(med.detailsTa.storageInstructions);
    setExpiryAwarenessTa(med.detailsTa.expiryAwareness);
    setFoodRelationTa(med.detailsTa.foodRelation || '');
    setHowItWorksTa(med.detailsTa.howItWorks || '');

    setIsFormOpen(true);
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm(isTamil ? 'உறுதியாக இந்த மருந்தை நீக்க வேண்டுமா?' : 'Are you sure you want to delete this medicine?')) return;
    try {
      const res = await fetch(`http://localhost:5000/api/medicines/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSuccessMsg(isTamil ? 'மருந்து வெற்றிகரமாக நீக்கப்பட்டது!' : 'Medicine deleted successfully!');
        fetchMedicines();
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Delete operation failed.');
    }
  };

  const handleOpenAddForm = () => {
    setEditingId(null);
    setName('');
    setNameTa('');
    setGenericName('');
    setGenericNameTa('');
    setManufacturer('');
    setManufacturerTa('');
    setPrice('');
    setIsDangerous(false);
    setImageFile(null);
    setBodyImpact('brain');

    // Reset details En
    setUsageEn('');
    setDosageEn('');
    setSideEffectsEn('');
    setWarningsEn('');
    setAgeLimitEn('');
    setPregnancySafetyEn('');
    setStorageInstructionsEn('');
    setExpiryAwarenessEn('');
    setFoodRelationEn('');
    setHowItWorksEn('');

    // Reset details Ta
    setUsageTa('');
    setDosageTa('');
    setSideEffectsTa('');
    setWarningsTa('');
    setAgeLimitTa('');
    setPregnancySafetyTa('');
    setStorageInstructionsTa('');
    setExpiryAwarenessTa('');
    setFoodRelationTa('');
    setHowItWorksTa('');

    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Construct FormData for multipart image upload
    const formData = new FormData();
    formData.append('name', name);
    formData.append('nameTa', nameTa);
    formData.append('genericName', genericName);
    formData.append('genericNameTa', genericNameTa);
    formData.append('manufacturer', manufacturer);
    formData.append('manufacturerTa', manufacturerTa);
    formData.append('price', price);
    formData.append('isDangerous', isDangerous);
    formData.append('bodyImpact', bodyImpact);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const detailsEnObj = {
      usage: usageEn,
      dosage: dosageEn,
      sideEffects: sideEffectsEn,
      warnings: warningsEn,
      ageLimit: ageLimitEn,
      pregnancySafety: pregnancySafetyEn,
      storageInstructions: storageInstructionsEn,
      expiryAwareness: expiryAwarenessEn,
      foodRelation: foodRelationEn,
      howItWorks: howItWorksEn,
      bodyImpact: bodyImpact
    };

    const detailsTaObj = {
      usage: usageTa,
      dosage: dosageTa,
      sideEffects: sideEffectsTa,
      warnings: warningsTa,
      ageLimit: ageLimitTa,
      pregnancySafety: pregnancySafetyTa,
      storageInstructions: storageInstructionsTa,
      expiryAwareness: expiryAwarenessTa,
      foodRelation: foodRelationTa,
      howItWorks: howItWorksTa,
      bodyImpact: bodyImpact
    };

    formData.append('detailsEn', JSON.stringify(detailsEnObj));
    formData.append('detailsTa', JSON.stringify(detailsTaObj));

    try {
      const url = editingId 
        ? `http://localhost:5000/api/medicines/${editingId}`
        : 'http://localhost:5000/api/medicines';

      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: method,
        body: formData // Fetch sets content-type multipart/form-data automatically
      });

      if (res.ok) {
        setSuccessMsg(
          editingId 
            ? (isTamil ? 'விவரங்கள் மாற்றியமைக்கப்பட்டன!' : 'Medicine updated successfully!')
            : (isTamil ? 'புதிய மருந்து சேர்க்கப்பட்டது!' : 'New medicine added successfully!')
        );
        setIsFormOpen(false);
        fetchMedicines();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || 'Saving failed.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Server connection failed.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-200/50 dark:border-slate-800/50 pb-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">{t('adminTitle')}</h2>
          <p className="text-xs text-slate-400 mt-1">Configure and manage clinical database entities.</p>
        </div>
        {!isFormOpen && (
          <button
            onClick={handleOpenAddForm}
            className="flex items-center px-4 py-2.5 rounded-xl bg-medical-500 hover:bg-medical-600 text-white text-xs sm:text-sm font-bold shadow-md shadow-medical-500/25 transition-all"
          >
            <Plus className="h-4.5 w-4.5 mr-2" />
            {t('adminAddBtn')}
          </button>
        )}
      </div>

      {/* Messages */}
      {errorMsg && (
        <div className="flex items-center p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300 rounded-2xl border border-rose-200/30 text-xs font-semibold">
          <ShieldAlert className="h-5 w-5 mr-3 flex-shrink-0" />
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 rounded-2xl border border-emerald-200/30 text-xs font-semibold">
          <Check className="h-5 w-5 mr-3 flex-shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Add / Edit Form */}
      {isFormOpen ? (
        <form onSubmit={handleFormSubmit} className="glass-panel rounded-3xl p-6 border border-slate-200/40 dark:border-slate-800/40 shadow-xl space-y-6">
          <div className="flex justify-between items-center border-b border-slate-200/50 dark:border-slate-800/50 pb-3">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
              {editingId ? (isTamil ? 'விவரங்களை திருத்து' : 'Edit Medicine') : (isTamil ? 'புதிய மருந்து படிவம்' : 'Create New Medicine')}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form Grid */}
          <div className="grid sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formName')} (English)</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Paracetamol"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formName')} (Tamil)</label>
              <input
                type="text"
                value={nameTa}
                onChange={(e) => setNameTa(e.target.value)}
                required
                placeholder="எ.கா. பாரசிடமால்"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formPrice')}</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                placeholder="e.g. 50"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formGeneric')} (English)</label>
              <input
                type="text"
                value={genericName}
                onChange={(e) => setGenericName(e.target.value)}
                required
                placeholder="e.g. Paracetamol 500mg"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formGeneric')} (Tamil)</label>
              <input
                type="text"
                value={genericNameTa}
                onChange={(e) => setGenericNameTa(e.target.value)}
                required
                placeholder="எ.கா. பாரசிடமால் 500mg"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formOrgSystem')}</label>
              <select
                value={bodyImpact}
                onChange={(e) => setBodyImpact(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              >
                <option value="brain">Brain / Nervous System</option>
                <option value="respiratory">Respiratory / Allergies</option>
                <option value="digestive">Digestive / Gastrointestinal</option>
                <option value="circulatory">Circulatory / Antibiotics</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formMfg')} (English)</label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                required
                placeholder="e.g. Abbott Labs"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formMfg')} (Tamil)</label>
              <input
                type="text"
                value={manufacturerTa}
                onChange={(e) => setManufacturerTa(e.target.value)}
                required
                placeholder="எ.கா. அபோட் ஹெல்த்கேர்"
                className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('formImage')}</label>
              <label className="flex items-center justify-center border border-dashed border-slate-300 dark:border-slate-800 rounded-xl px-3.5 py-2 bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs cursor-pointer hover:bg-slate-100 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files[0])}
                  className="hidden"
                />
                <Image className="h-4 w-4 mr-2" />
                {imageFile ? imageFile.name : 'Select File'}
              </label>
            </div>
            <div className="flex items-center py-4 sm:col-span-3">
              <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <input
                  type="checkbox"
                  checked={isDangerous}
                  onChange={(e) => setIsDangerous(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-slate-300 text-medical-600 focus:ring-medical-500"
                />
                <span>{t('formDangerous')}</span>
              </label>
            </div>
          </div>

          <div className="w-full border-t border-slate-200/50 dark:border-slate-800/50 my-6" />

          {/* Details Section tabs: English Details */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 border-l-4 border-l-medical-500 pl-2">
              {t('formDetailsEn')}
            </h4>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formUsage')}</label>
                <textarea value={usageEn} onChange={(e) => setUsageEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formDosage')}</label>
                <textarea value={dosageEn} onChange={(e) => setDosageEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formSideEffects')}</label>
                <textarea value={sideEffectsEn} onChange={(e) => setSideEffectsEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formWarnings')}</label>
                <textarea value={warningsEn} onChange={(e) => setWarningsEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formAgeLimit')}</label>
                <textarea value={ageLimitEn} onChange={(e) => setAgeLimitEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formPregnancy')}</label>
                <textarea value={pregnancySafetyEn} onChange={(e) => setPregnancySafetyEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formStorage')}</label>
                <textarea value={storageInstructionsEn} onChange={(e) => setStorageInstructionsEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formExpiry')}</label>
                <textarea value={expiryAwarenessEn} onChange={(e) => setExpiryAwarenessEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formFoodRelation')}</label>
                <textarea value={foodRelationEn} onChange={(e) => setFoodRelationEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formHowItWorks')}</label>
                <textarea value={howItWorksEn} onChange={(e) => setHowItWorksEn(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
            </div>
          </div>

          <div className="w-full border-t border-slate-200/50 dark:border-slate-800/50 my-6" />

          {/* Details Section tabs: Tamil Details */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 border-l-4 border-l-teal-500 pl-2">
              {t('formDetailsTa')}
            </h4>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formUsage')} (தமிழ்)</label>
                <textarea value={usageTa} onChange={(e) => setUsageTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formDosage')} (தமிழ்)</label>
                <textarea value={dosageTa} onChange={(e) => setDosageTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formSideEffects')} (தமிழ்)</label>
                <textarea value={sideEffectsTa} onChange={(e) => setSideEffectsTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formWarnings')} (தமிழ்)</label>
                <textarea value={warningsTa} onChange={(e) => setWarningsTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formAgeLimit')} (தமிழ்)</label>
                <textarea value={ageLimitTa} onChange={(e) => setAgeLimitTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formPregnancy')} (தமிழ்)</label>
                <textarea value={pregnancySafetyTa} onChange={(e) => setPregnancySafetyTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formStorage')} (தமிழ்)</label>
                <textarea value={storageInstructionsTa} onChange={(e) => setStorageInstructionsTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formExpiry')} (தமிழ்)</label>
                <textarea value={expiryAwarenessTa} onChange={(e) => setExpiryAwarenessTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formFoodRelation')} (தமிழ்)</label>
                <textarea value={foodRelationTa} onChange={(e) => setFoodRelationTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{t('formHowItWorks')} (தமிழ்)</label>
                <textarea value={howItWorksTa} onChange={(e) => setHowItWorksTa(e.target.value)} required rows="2" className="w-full px-3.5 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-medical-500" />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200/50 dark:border-slate-800/50">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-850"
            >
              {t('formCancel')}
            </button>
            <button
              type="submit"
              className="flex items-center px-5 py-2 rounded-xl bg-medical-500 hover:bg-medical-600 text-white text-xs font-bold shadow-md shadow-medical-500/20"
            >
              <Save className="h-4 w-4 mr-2" />
              {t('formSave')}
            </button>
          </div>
        </form>
      ) : (
        /* Medicines List Table */
        <div className="glass-panel rounded-3xl overflow-hidden border border-slate-200/40 dark:border-slate-800/40 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/40 border-b border-slate-200/50 dark:border-slate-800/50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-4">{t('formName')}</th>
                  <th className="p-4">{t('formGeneric')}</th>
                  <th className="p-4">{t('formMfg')}</th>
                  <th className="p-4">{t('price')}</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-xs text-slate-700 dark:text-slate-300">
                {medicines.length > 0 ? (
                  medicines.map((med) => (
                    <tr key={med._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors">
                      <td className="p-4 font-bold text-slate-800 dark:text-slate-100">{isTamil ? med.nameTa : med.name}</td>
                      <td className="p-4 italic">{isTamil ? med.genericNameTa : med.genericName}</td>
                      <td className="p-4">{isTamil ? med.manufacturerTa : med.manufacturer}</td>
                      <td className="p-4 font-semibold">{t('currencySymbol')} {med.price}</td>
                      <td className="p-4 text-center">
                        {med.isDangerous ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-950/20">
                            High Risk
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-950/20">
                            Safe OTC
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => handleEditClick(med)}
                          className="inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-medical-600 dark:hover:text-medical-400 hover:bg-slate-50 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(med._id)}
                          className="inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-50 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-400 font-semibold">
                      No medicines registered. Click "Add New Medicine" to start.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
