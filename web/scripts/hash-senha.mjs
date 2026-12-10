// Gera o valor de ADMIN_PASSWORD_HASH sem a senha aparecer no histórico do terminal.
// Uso: npm run hash-senha   (digite a senha quando pedir)
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline';

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = (s) => { if (s.includes('Senha')) process.stdout.write(s); };
rl.question('Senha do admin (mín. 12 caracteres): ', (senha) => {
  rl.close();
  process.stdout.write('\n');
  if (senha.length < 12) {
    console.error('Senha curta demais.');
    process.exit(1);
  }
  const salt = randomBytes(16);
  const h = scryptSync(senha, salt, 64, { N: 16384, r: 8, p: 1 });
  console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("base64url")}:${h.toString('base64url')}`);
});
