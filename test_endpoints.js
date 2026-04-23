const apiUrl = 'http://localhost:3000/api';

async function testAuth() {
  console.log('Testing /api/auth/login with missing data (expecting 400)...');
  const res1 = await fetch(`${apiUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  console.log(`Status: ${res1.status}`);
  console.log(`Body: ${await res1.text()}`);

  console.log('Testing /api/auth/login with wrong credentials (expecting 401)...');
  const res2 = await fetch(`${apiUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'wrong', password: 'wrong' })
  });
  console.log(`Status: ${res2.status}`);
  console.log(`Body: ${await res2.text()}`);

  console.log('Testing /api/documents without token (expecting 401)...');
  const res3 = await fetch(`${apiUrl}/documents`);
  console.log(`Status: ${res3.status}`);

  return 'Test complete';
}

testAuth().then(console.log).catch(console.error);
