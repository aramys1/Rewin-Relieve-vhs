import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL
  || 'http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/').replace(/\/?$/, '/');
const PASSWORD = __ENV.PRA_PASSWORD || 'Presenta26!';
const CLIENTE = __ENV.PRA_CLIENT_A || '2-5738-8201';
const PELICULA = __ENV.PRA_MOVIE_A || 'E.T. the Extra-Terrestrial';

// LOAD=moderate ejecuta la rampa hasta 10 usuarios; sin LOAD se usa el humo de 30 s.
const moderada = __ENV.LOAD === 'moderate';

export const options = moderada
  ? {
      scenarios: {
        carga_gradual: {
          executor: 'ramping-vus',
          startVUs: 0,
          stages: [
            { duration: '30s', target: 5 },
            { duration: '1m', target: 5 },
            { duration: '1m', target: 10 },
            { duration: '30s', target: 10 },
            { duration: '30s', target: 0 },
          ],
          gracefulRampDown: '15s',
        },
      },
      thresholds: {
        checks: ['rate>0.99'],
        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<2000'],
      },
    }
  : {
      vus: 1,
      duration: '30s',
      thresholds: {
        checks: ['rate>0.99'],
        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<2000'],
      },
    };

export default function () {
  const catalogo = http.get(`${BASE_URL}catalogo.jsp`);
  check(catalogo, {
    'catálogo responde 200': (r) => r.status === 200,
    'catálogo contiene tarjetas': (r) => r.body.includes('release-card'),
  });

  const busqueda = http.get(
    `${BASE_URL}catalogo.jsp?tipo=nombre&buscar=${encodeURIComponent(PELICULA)}`,
  );
  check(busqueda, {
    'búsqueda responde 200': (r) => r.status === 200,
    'búsqueda encuentra la película': (r) => r.body.includes(PELICULA),
  });

  // Cada usuario virtual conserva su propia cookie de sesión.
  const login = http.post(
    `${BASE_URL}login.jsp`,
    { usuario: CLIENTE, password: PASSWORD },
    { redirects: 0 },
  );
  check(login, {
    'login responde 302': (r) => r.status === 302,
    'login redirige al inicio': (r) =>
      String(r.headers.Location || '').includes('index.jsp'),
  });

  const historial = http.get(`${BASE_URL}cliente-historial.jsp`);
  check(historial, {
    'historial responde 200': (r) => r.status === 200,
    'historial muestra la película del cliente': (r) => r.body.includes(PELICULA),
  });

  sleep(1);
}
