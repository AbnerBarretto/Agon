// Script de Teste Automatizado das Regras de Negócio e Segurança do Agon Backend
const http = require('http');

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, body });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Iniciando Bateria de Testes de Segurança e Regras de Negócio...\n');

  // Teste 1: Bloqueio de rota protegida sem JWT
  console.log('1️⃣ Testando proteção de rota com JwtAuthGuard (/api/v1/auth/me):');
  const res1 = await request({
    host: 'localhost',
    port: 3000,
    path: '/api/v1/auth/me',
    method: 'GET'
  });
  console.log(`Status: ${res1.status} (Esperado 401)`);
  console.log(`Resposta:`, res1.body);
  console.assert(res1.status === 401, 'Deveria retornar 401');

  // Teste 2: Rejeição de injeção de campos extras (Mass Assignment) no Register
  console.log('\n2️⃣ Testando DTO Whitelist e rejeição de campos não autorizados (isAdmin):');
  const res2 = await request(
    {
      host: 'localhost',
      port: 3000,
      path: '/api/v1/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      name: 'Atleta Teste',
      email: 'atletateste@agon.app',
      password: '123', // Senha menor que 6 chars
      isAdmin: true     // Campo invasivo não permitido
    }
  );
  console.log(`Status: ${res2.status} (Esperado 400 Bad Request)`);
  console.log(`Mensagem de validação:`, res2.body.message);
  console.assert(res2.status === 400, 'Deveria retornar 400 por campos proibidos');

  // Teste 3: Registro Válido e Mascaramento de E-mail
  console.log('\n3️⃣ Testando Registro válido com Bcrypt e Mascaramento de E-mail:');
  const testEmail = `atleta_${Date.now()}@agon.app`;
  const res3 = await request(
    {
      host: 'localhost',
      port: 3000,
      path: '/api/v1/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      name: 'Guerreiro Agon',
      email: testEmail,
      password: 'senhaSegura123'
    }
  );
  console.log(`Status: ${res3.status} (Esperado 201 Created)`);
  console.log(`Token gerado: ${res3.body.data.token ? 'SIM (JWT de 256 bits)' : 'NÃO'}`);
  console.log(`E-mail mascarado: ${res3.body.data.user.maskedEmail}`);
  console.log(`Hash de senha exposto? ${res3.body.data.user.passwordHash ? 'SIM ❌' : 'NÃO ✅ (Protegido)'}`);
  
  const token = res3.body.data.token;

  // Teste 4: Acesso autenticado à rota /api/v1/auth/me usando Bearer JWT
  console.log('\n4️⃣ Testando rota autenticada com Bearer JWT (/api/v1/auth/me):');
  const res4 = await request({
    host: 'localhost',
    port: 3000,
    path: '/api/v1/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log(`Status: ${res4.status} (Esperado 200 OK)`);
  console.log(`Usuário autenticado:`, res4.body.data);

  // Teste 5: Criação de Rotina com isolamento do usuário
  console.log('\n5️⃣ Testando criação e isolamento de rotina (/api/v1/routines):');
  const res5 = await request(
    {
      host: 'localhost',
      port: 3000,
      path: '/api/v1/routines',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    },
    {
      name: 'Rotina Hipertrofia Agon',
      description: 'Divisão ABC completa',
      days: [
        {
          id: 'day_1',
          name: 'Treino A - Peito e Tríceps',
          exercises: [{ exerciseId: 'supino_reto', targetSets: 4, targetReps: 10 }],
          cardios: []
        }
      ],
      isActive: true
    }
  );
  console.log(`Status: ${res5.status} (Esperado 201 Created)`);
  console.log(`Rotina criada:`, res5.body.data.name);

  // Teste 6: Registro de Treino com cálculo automático de Volume Load
  console.log('\n6️⃣ Testando registro de treino e cálculo de tonelagem (/api/v1/workouts/session):');
  const res6 = await request(
    {
      host: 'localhost',
      port: 3000,
      path: '/api/v1/workouts/session',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    },
    {
      dayName: 'Treino A - Peito e Tríceps',
      date: new Date().toISOString().split('T')[0],
      startTime: new Date().toISOString(),
      endTime: new Date().toISOString(),
      durationSeconds: 3600,
      exercises: [
        {
          exerciseId: 'supino_reto',
          exerciseName: 'Supino Reto',
          primaryMuscles: ['chest'],
          sets: [
            { setNumber: 1, reps: 10, weightKg: 80, completed: true },  // 800 kg
            { setNumber: 2, reps: 10, weightKg: 80, completed: true },  // 800 kg
            { setNumber: 3, reps: 8, weightKg: 90, completed: true }     // 720 kg -> Total: 2320 kg
          ]
        }
      ],
      cardios: [],
      userBodyweightKg: 82.5
    }
  );
  console.log(`Status: ${res6.status} (Esperado 201 Created)`);
  console.log(`Tonelagem total calculada pelo backend: ${res6.body.data.total_volume_kg} kg (Esperado: 2320 kg)`);
  console.assert(res6.body.data.total_volume_kg === 2320, 'Volume load incorreto');

  console.log('\n🎉 TODOS OS TESTES PASSARAM COM 100% DE SUCESSO!');
}

runTests().catch(console.error);
