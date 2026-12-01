import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const ejecutar = promisify(execFile);

const raizProyecto = path.resolve(__dirname, '..', '..');
const binarioJava = process.platform === 'win32' ? 'java.exe' : 'java';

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

/** Java con el que se compiló target\classes (69 = Java 25). */
function versionRequerida(): number {
  try {
    const clase = path.join(
      raizProyecto,
      'target',
      'classes',
      'com',
      'conexion',
      'ConexionDB.class',
    );
    const bytes = fs.readFileSync(clase);
    if (bytes.length < 8) return 25;
    return bytes.readUInt16BE(6) - 44;
  } catch {
    return 25;
  }
}

function versionMayor(salida: string): number | null {
  const coincidencia = salida.match(/version\s+"(?:1\.)?(\d+)/);
  return coincidencia ? Number(coincidencia[1]) : null;
}

/**
 * Candidatos en orden de preferencia: JAVA_BIN explícito, los JDK instalados
 * junto al JAVA_HOME (por ejemplo Adoptium), el propio JAVA_HOME y el PATH.
 */
function candidatosJava(): string[] {
  const candidatos: string[] = [];
  if (process.env.JAVA_BIN) candidatos.push(process.env.JAVA_BIN);

  const bases = new Set<string>();
  if (process.env.JAVA_HOME) {
    bases.add(path.dirname(path.resolve(process.env.JAVA_HOME)));
  }
  if (process.platform === 'win32') {
    bases.add('C:\\Program Files\\Eclipse Adoptium');
  }
  for (const base of bases) {
    try {
      for (const entrada of fs.readdirSync(base, { withFileTypes: true })) {
        if (entrada.isDirectory() && /^jdk|^jre/i.test(entrada.name)) {
          candidatos.push(path.join(base, entrada.name, 'bin', binarioJava));
        }
      }
    } catch {
      // Directorio inexistente o sin permisos: se ignora.
    }
  }

  if (process.env.JAVA_HOME) {
    candidatos.push(path.join(process.env.JAVA_HOME, 'bin', binarioJava));
  }
  candidatos.push(binarioJava);

  return [...new Set(candidatos)];
}

let javaCompatible: string | null = null;

/**
 * Elige un Java capaz de leer las clases compiladas del proyecto. El JAVA_HOME
 * del equipo puede ser anterior al JDK que compiló (17 frente a 25) y entonces
 * `java SqlRunner.java` falla con "class file has wrong version".
 */
function resolverJava(): string {
  if (javaCompatible) return javaCompatible;

  const requerida = versionRequerida();
  const probados: string[] = [];

  for (const candidato of candidatosJava()) {
    if (candidato !== binarioJava && !fs.existsSync(candidato)) continue;

    const resultado = spawnSync(candidato, ['-version'], {
      encoding: 'utf8',
      windowsHide: true,
    });
    const salida = `${resultado.stdout ?? ''}${resultado.stderr ?? ''}`;
    const mayor = versionMayor(salida);
    if (mayor === null) continue;

    probados.push(`${candidato} (Java ${mayor})`);
    if (mayor >= requerida) {
      javaCompatible = candidato;
      return candidato;
    }
  }

  throw new Error(
    `Ningún Java disponible puede leer target\\classes: se compiló para Java ${requerida} ` +
      `y se encontró ${probados.join(', ') || 'ninguno'}. ` +
      `Define JAVA_BIN con la ruta a un JDK ${requerida} o superior.`,
  );
}

/**
 * Ejecuta una o varias sentencias contra la misma base Oracle de la aplicación
 * y devuelve las filas de cada SELECT con las columnas en minúsculas.
 */
export async function sql(sentencias: string): Promise<Fila[][]> {
  const { stdout } = await ejecutar(resolverJava(), ['-cp', classpath, runner, sentencias], {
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
