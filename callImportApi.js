const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

const filePath = path.resolve('member-test.csv');
fs.writeFileSync(filePath, 'nom,prenom,numero_national,email,telephone,numero_adhesion,date_adhesion,federation\nDoe,John,12345678,john@example.com,0600000000,adh123,2024-01-01,Federation A');

(async () => {
  const formData = new (require('form-data'))();
  formData.append('file', fs.createReadStream(filePath));

  try {
    const res = await fetch('http://localhost:3000/api/import/membres', {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders()
    });
    console.log('status', res.status);
    console.log(await res.text());
  } catch (error) {
    console.error('fetch error', error);
  }
})();
