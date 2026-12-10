const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables if not already loaded
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  require('dotenv').config();
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Check if credentials are empty or placeholders
const isPlaceholder = (val) => {
  if (!val) return true;
  const upper = val.toUpperCase();
  return (
    upper.includes('PLACEHOLDER') ||
    upper.includes('YOUR_SUPABASE') ||
    upper.includes('ANON_OR_SERVICE') ||
    !val.startsWith('http')
  );
};

let supabase;

if (isPlaceholder(supabaseUrl) || isPlaceholder(supabaseKey)) {
  console.log('🔌 Supabase URL/Key are placeholders. Using local persistent mock database client.');

  const DB_FILE = path.join(__dirname, 'mock-db.json');

  const readDB = () => {
    try {
      if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
        return [];
      }
      const content = fs.readFileSync(DB_FILE, 'utf8');
      return JSON.parse(content);
    } catch (err) {
      console.error('Error reading mock database:', err);
      return [];
    }
  };

  const writeDB = (data) => {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error('Error writing mock database:', err);
    }
  };

  class MockQueryBuilder {
    constructor(table) {
      this.table = table;
      this.filters = [];
      this.operation = 'select'; // select, insert, update, delete
      this.payload = null;
      this.isSingle = false;
      this.selectOptions = {};
    }

    select(columns = '*', options = {}) {
      // If we are chaining select after insert/update, don't overwrite operation
      if (this.operation !== 'insert' && this.operation !== 'update') {
        this.operation = 'select';
      }
      this.selectOptions = options;
      return this;
    }

    or(filterStr) {
      this.filters.push((items) => {
        // e.g. name.ilike.%q%,genericName.ilike.%q%...
        const match = filterStr.match(/\.%([^%]+)%/);
        if (!match) return items;
        const q = match[1].toLowerCase();
        return items.filter(item => {
          const name = (item.name || '').toLowerCase();
          const genericName = (item.genericName || '').toLowerCase();
          const nameTa = (item.nameTa || '').toLowerCase();
          const genericNameTa = (item.genericNameTa || '').toLowerCase();
          const type = (item.type || '').toLowerCase();
          const mfg = (item.manufacturer || '').toLowerCase();
          const mfgTa = (item.manufacturerTa || '').toLowerCase();
          
          // Extensively search inside details, symptoms, and avoidance conditions!
          const symptomsEn = (item.symptomsEn || '').toLowerCase();
          const symptomsTa = (item.symptomsTa || '').toLowerCase();
          const avoidEn = (item.whenToAvoidEn || '').toLowerCase();
          const avoidTa = (item.whenToAvoidTa || '').toLowerCase();
          
          const usageEn = (item.detailsEn?.usage || '').toLowerCase();
          const howItWorksEn = (item.detailsEn?.howItWorks || '').toLowerCase();
          const bodyImpactEn = (item.detailsEn?.bodyImpact || '').toLowerCase();
          const sideEffectsEn = (item.detailsEn?.sideEffects || '').toLowerCase();
          const warningsEn = (item.detailsEn?.warnings || '').toLowerCase();
          const dosageEn = (item.detailsEn?.dosage || '').toLowerCase();

          const usageTa = (item.detailsTa?.usage || '').toLowerCase();
          const howItWorksTa = (item.detailsTa?.howItWorks || '').toLowerCase();
          const bodyImpactTa = (item.detailsTa?.bodyImpact || '').toLowerCase();
          const sideEffectsTa = (item.detailsTa?.sideEffects || '').toLowerCase();
          const warningsTa = (item.detailsTa?.warnings || '').toLowerCase();
          const dosageTa = (item.detailsTa?.dosage || '').toLowerCase();

          return (
            name.includes(q) || 
            genericName.includes(q) || 
            nameTa.includes(q) || 
            genericNameTa.includes(q) ||
            type.includes(q) ||
            mfg.includes(q) ||
            mfgTa.includes(q) ||
            symptomsEn.includes(q) ||
            symptomsTa.includes(q) ||
            avoidEn.includes(q) ||
            avoidTa.includes(q) ||
            usageEn.includes(q) ||
            howItWorksEn.includes(q) ||
            bodyImpactEn.includes(q) ||
            sideEffectsEn.includes(q) ||
            warningsEn.includes(q) ||
            dosageEn.includes(q) ||
            usageTa.includes(q) ||
            howItWorksTa.includes(q) ||
            bodyImpactTa.includes(q) ||
            sideEffectsTa.includes(q) ||
            warningsTa.includes(q) ||
            dosageTa.includes(q)
          );
        });
      });
      return this;
    }

    eq(column, value) {
      this.filters.push((items) => {
        return items.filter(item => item[column] == value);
      });
      return this;
    }

    single() {
      this.isSingle = true;
      return this;
    }

    insert(rows) {
      this.operation = 'insert';
      this.payload = Array.isArray(rows) ? rows : [rows];
      return this;
    }

    update(updateObj) {
      this.operation = 'update';
      this.payload = updateObj;
      return this;
    }

    delete() {
      this.operation = 'delete';
      return this;
    }

    async then(onFulfilled, onRejected) {
      try {
        let db = readDB();
        let resultData = [];
        let count = null;
        let error = null;

        if (this.operation === 'select') {
          let filtered = [...db];
          for (const filter of this.filters) {
            filtered = filter(filtered);
          }

          if (this.selectOptions.count === 'exact') {
            count = filtered.length;
          }

          if (this.selectOptions.head === true) {
            resultData = null;
          } else if (this.isSingle) {
            if (filtered.length === 0) {
              error = { code: 'PGRST116', message: 'JSON object not found' };
              resultData = null;
            } else {
              resultData = filtered[0];
            }
          } else {
            resultData = filtered;
          }
        } else if (this.operation === 'insert') {
          const newRows = this.payload.map((row, idx) => {
            const id = (Date.now() + idx).toString();
            return {
              id,
              _id: id,
              ...row,
            };
          });
          db.push(...newRows);
          writeDB(db);

          if (this.isSingle) {
            resultData = newRows[0];
          } else {
            resultData = newRows;
          }
        } else if (this.operation === 'update') {
          let indicesToUpdate = [];
          db.forEach((item, index) => {
            let testArr = [item];
            for (const filter of this.filters) {
              testArr = filter(testArr);
            }
            if (testArr.length > 0) {
              indicesToUpdate.push(index);
            }
          });

          const updatedRows = [];
          indicesToUpdate.forEach(idx => {
            db[idx] = {
              ...db[idx],
              ...this.payload,
              id: db[idx].id,
              _id: db[idx]._id || db[idx].id,
            };
            updatedRows.push(db[idx]);
          });

          writeDB(db);

          if (this.isSingle) {
            resultData = updatedRows.length > 0 ? updatedRows[0] : null;
            if (!resultData) {
              error = { code: 'PGRST116', message: 'No item updated' };
            }
          } else {
            resultData = updatedRows;
          }
        } else if (this.operation === 'delete') {
          const remaining = db.filter(item => {
            let testArr = [item];
            for (const filter of this.filters) {
              testArr = filter(testArr);
            }
            return testArr.length === 0;
          });

          writeDB(remaining);
          resultData = { message: 'Deleted' };
        }

        const result = { data: resultData, count, error };
        return onFulfilled(result);
      } catch (err) {
        if (onRejected) {
          return onRejected(err);
        }
        throw err;
      }
    }
  }

  supabase = {
    from: (table) => new MockQueryBuilder(table)
  };

} else {
  console.log('🔌 Connected to live Supabase cloud database.');
  supabase = createClient(supabaseUrl, supabaseKey);
}

module.exports = supabase;
