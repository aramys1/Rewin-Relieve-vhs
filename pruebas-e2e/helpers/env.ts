import fs from 'node:fs';
import path from 'node:path';

/**
 * Carga pruebas-e2e/.env (si existe) sin dependencias externas y expone los
 * valores que usan las pruebas. Cada variable puede sobrescribirse desde la
 * terminal antes de ejecutar Playwright.
 */
const envPath = path.resolve(__dirname, '..', '.env');

if (fs.existsSync(envPath)) {
  for (const linea of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const coincidencia = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!coincidencia) continue;
    const [, clave, valor] = coincidencia;
    if (process.env[clave] === undefined) {
      process.env[clave] = valor.replace(/^["']|["']$/g, '');
    }
  }
}

const baseURL = (process.env.BASE_URL ?? 'http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/')
  .replace(/\/?$/, '/');

// QA_RUN debe ser el mismo durante toda la ejecución: identifica los datos temporales.
if (!process.env.QA_RUN) {
  process.env.QA_RUN = String(Math.floor(10_000_000 + Math.random() * 89_999_999));
}

export const env = {
  baseURL,
  password: process.env.PRA_PASSWORD ?? 'Presenta26!',
  clientA: process.env.PRA_CLIENT_A ?? '2-5738-8201',
  clientB: process.env.PRA_CLIENT_B ?? '2-5738-8202',
  empty: process.env.PRA_EMPTY ?? '2-5738-8203',
  employee: process.env.PRA_EMPLOYEE ?? '2-5738-8204',
  admin: process.env.PRA_ADMIN ?? '2-5738-8205',
  absent: process.env.PRA_ABSENT ?? '2-5738-8302',
  movieA: process.env.PRA_MOVIE_A ?? 'E.T. the Extra-Terrestrial',
  movieB: process.env.PRA_MOVIE_B ?? 'Ghost',
  movieC: process.env.PRA_MOVIE_C ?? 'Home Alone',
  movieD: process.env.PRA_MOVIE_D ?? 'Speed',
  qaPassword: process.env.QA_PASSWORD ?? 'QApass2026!',
  qaRun: process.env.QA_RUN,
  // Prefijo de cédulas y títulos temporales; permite limpiar solo lo de esta ejecución.
  qaPrefix: `QA${process.env.QA_RUN}`,
};
