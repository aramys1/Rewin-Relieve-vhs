import { execFile } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const ejecutar = promisify(execFile);

const raizProyecto = path.resolve(__dirname, '..', '..');
const java = process.env.JAVA_BIN
  ?? (process.env.JAVA_HOME
    ? path.join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
    : 'java');

const ojdbc = path.join(
  os.homedir(),
  '.m2',
  'repository',
  'com',
  'oracle',
  'database',
  'jdbc',
  'ojdbc11',
  '23.3.0.23.09',
  'ojdbc11-23.3.0.23.09.jar',
);

const separador = process.platform === 'win32' ? ';' : ':';
const classpath = [path.join(raizProyecto, 'target', 'classes'), ojdbc].join(separador);
const runner = path.join(__dirname, '..', 'oracle', 'SqlRunner.java');

export type Fila = Record<string, string | null>;

type Resultado = { columns?: string[]; rows?: (string | null)[][]; updated?: number };

/**
 * Ejecuta una o varias sentencias contra la misma base Oracle de la aplicación
 * y devuelve las filas de cada SELECT con las columnas en minúsculas.
 */
export async function sql(sentencias: string): Promise<Fila[][]> {
  const { stdout } = await ejecutar(java, ['-cp', classpath, runner, sentencias], {
    cwd: raizProyecto,
    maxBuffer: 20 * 1024 * 1024,
    timeout: 120_000,
    windowsHide: true,
  });

  const salida = stdout.trim();
  const inicio = salida.indexOf('[');
  if (inicio < 0) {
    throw new Error(`Respuesta inesperada de SqlRunner: ${salida.slice(0, 400)}`);
  }

  const resultados = JSON.parse(salida.slice(inicio)) as Resultado[];
  return resultados.map((resultado) => {
    if (!resultado.rows) return [];
    const columnas = (resultado.columns ?? []).map((c) => c.toLowerCase());
    return resultado.rows.map((fila) =>
      Object.fromEntries(columnas.map((columna, indice) => [columna, fila[indice] ?? null])),
    );
  });
}

/** Primera fila de un SELECT o null. */
export async function sqlFila(sentencias: string): Promise<Fila | null> {
  const resultados = await sql(sentencias);
  return resultados[0]?.[0] ?? null;
}

/** Número devuelto por un SELECT COUNT(*) ... AS total. */
export async function contar(sentencias: string): Promise<number> {
  const fila = await sqlFila(sentencias);
  const valor = fila?.total ?? Object.values(fila ?? {})[0] ?? '0';
  return Number(valor);
}
