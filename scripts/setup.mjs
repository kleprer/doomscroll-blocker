#!/usr/bin/env node
// Поднимает весь проект одной командой (нужны Docker Desktop и Node 20+):
//
//   node scripts/setup.mjs                    # .env + docker compose + сборка расширения
//   node scripts/setup.mjs --skip-extension   # без сборки расширения
//
// Повторный запуск безопасен.
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const shell = process.platform === 'win32';
const skipExtension = process.argv.includes('--skip-extension');
const HEALTH_URL = process.env.HEALTH_URL ?? 'http://localhost:8080/api/v1/health';

function fail(message) {
  console.error(`\nОшибка: ${message}`);
  process.exit(1);
}

function run(cmd, args, cwd = root) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell });
  if (r.status !== 0) fail(`команда «${cmd} ${args.join(' ')}» завершилась с кодом ${r.status ?? r.error?.message}.`);
}

function available(cmd, args) {
  return spawnSync(cmd, args, { stdio: 'ignore', shell }).status === 0;
}

// 1. окружение
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 20) fail(`нужен Node.js 20+, сейчас ${process.versions.node}.`);
if (!available('docker', ['compose', 'version'])) fail('не найден «docker compose». Установите и запустите Docker Desktop.');

// 2. .env
const envPath = resolve(root, '.env');
if (!existsSync(envPath)) {
  copyFileSync(resolve(root, '.env.example'), envPath);
  console.log('Создан .env из .env.example (логин admin, пароль из примера). Поменяйте пароль в .env при необходимости.');
}
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
if ((env.ADMIN_INIT_PASSWORD ?? '').length < 12) fail('ADMIN_INIT_PASSWORD в .env должен быть не короче 12 символов.');

// 3. бэкенд + админка
run('docker', ['compose', 'up', '-d', '--build']);

process.stdout.write('\nЖдём, пока бэкенд ответит на /health');
let healthy = false;
for (let i = 0; i < 90 && !healthy; i++) {
  try {
    const res = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(2000) });
    healthy = res.ok;
  } catch {
    /* ещё не поднялся */
  }
  if (!healthy) {
    process.stdout.write('.');
    await new Promise((r) => setTimeout(r, 2000));
  }
}
if (!healthy) fail('бэкенд не ответил за 3 минуты. Смотрите: docker compose logs backend --tail 50');
console.log(' готово.');

// 4. расширение
if (!skipExtension) {
  run('npm', ['ci', '--no-audit', '--no-fund'], resolve(root, 'frontend'));
  run('npm', ['run', 'build'], resolve(root, 'frontend'));
}

console.log(`
Готово.
  Бэкенд:   http://localhost:8080/api/v1/health   (Swagger: http://localhost:8080/swagger-ui.html)
  Админка:  http://localhost:5174                  (логин ${env.ADMIN_INIT_USERNAME || 'admin'}, пароль из .env)
${skipExtension ? '' : `
Осталось загрузить расширение в Chrome:
  chrome://extensions → «Режим разработчика» → «Загрузить распакованное» → папка ${resolve(root, 'frontend', 'dist')}
Затем откройте youtube.com, x.com или reddit.com и обновите вкладку.
`}Остановить: docker compose down`);
