import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';
const base = __ENV.BASE_URL;
const movie = __ENV.PRA_MOVIE_A || 'Back to the Future';
if (!base || !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(base)) throw new Error('BASE_URL debe apuntar al entorno local');
if (!__ENV.PRA_CLIENT_A || !__ENV.PRA_PASSWORD) throw new Error('Faltan credenciales de Práctica');
const duration = new Trend('request_duration_custom', true);
export const options = {
  scenarios: { consultas: __ENV.LOAD === 'moderate' ? { executor: 'ramping-vus', startVUs: 1, stages: [{ duration: '30s', target: 5 }, { duration: '30s', target: 10 }, { duration: '30s', target: 0 }], gracefulRampDown: '10s' } : { executor: 'constant-vus', vus: 1, duration: '30s' } },
  thresholds: { http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '20s' }], checks: [{ threshold: 'rate>0.99', abortOnFail: true, delayAbortEval: '20s' }], http_req_duration: [{ threshold: 'p(95)<2000', abortOnFail: true, delayAbortEval: '20s' }] },
  summaryTrendStats: ['count', 'avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)']
};
export default function () {
  let r = http.get(base + 'catalogo.jsp'); duration.add(r.timings.duration);
  check(r, { 'catálogo contiene películas': x => x.status === 200 && x.body.includes('release-card') && !x.body.includes('No fue posible buscar') });
  r = http.get(base + 'catalogo.jsp?tipo=nombre&buscar=' + encodeURIComponent(movie)); duration.add(r.timings.duration);
  check(r, { 'búsqueda encuentra película': x => x.status === 200 && x.body.includes(movie) && x.body.includes('release-card') });
  http.get(base + 'logout.jsp');
  r = http.post(base + 'login.jsp', { usuario: __ENV.PRA_CLIENT_A, password: __ENV.PRA_PASSWORD }, { redirects: 0 }); duration.add(r.timings.duration);
  check(r, { 'login redirige al cliente': x => x.status === 302 && /index\.jsp/.test(x.headers.Location || '') });
  r = http.get(base + 'cliente-historial.jsp'); duration.add(r.timings.duration);
  check(r, { 'historial autenticado correcto': x => x.status === 200 && x.body.includes(movie) && !x.body.includes('No fue posible cargar el historial') });
  sleep(1);
}
