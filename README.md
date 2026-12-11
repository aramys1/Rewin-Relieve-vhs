# Rewind & Relieve VHS

Aplicación universitaria de alquiler de películas en VHS. El cliente puede consultar el catálogo, crear una cuenta, alquilar y devolver películas y consultar su historial. La gestión de películas y las vistas por rol forman parte de los flujos probados.

**Tecnologías:** Java 25, JSP, Jakarta Servlet, Maven, Apache Tomcat y Oracle Database. La automatización usa Playwright para pruebas funcionales y k6 para pruebas de carga HTTP.

## Pruebas y evidencia

| Herramienta | Cobertura | Evidencia registrada |
| --- | --- | --- |
| Playwright | 21 casos funcionales en siete grupos: catálogo, registro, devolución, carrito, gestión de películas, historial e inicio de sesión. | 21 de 21 aprobados en la ejecución documentada. Varios casos verifican la persistencia y la limpieza de datos en Oracle. |
| k6 | Escenarios de humo y carga gradual sobre catálogo, búsqueda, inicio de sesión e historial. | 896 ms y 869 ms de p95, respectivamente, con 0 % de errores HTTP en la ejecución documentada. |

[Cómo ejecutar las pruebas](pruebas-e2e/README.md) · [Resultados por caso y métricas](pruebas-e2e/RESULTADOS.md)

## Ejecutar en local

Necesitas JDK 25, Apache Tomcat 10.1 y acceso a un esquema Oracle compatible con los datos del proyecto. El empaquetado usa Maven Wrapper.

```powershell
git clone https://github.com/aramys1/Rewin-Relieve-vhs.git
cd Rewin-Relieve-vhs
.\mvnw.cmd clean package
```

En macOS o Linux, usa `./mvnw clean package`.

El paquete se genera en `target/ProyectoProgramacionFinal-1.0-SNAPSHOT.war`. Despliégalo en Tomcat con IntelliJ IDEA, VS Code con Community Server Connector o copiándolo a `webapps/` de tu instalación local. Puedes abrir [`pom.xml`](pom.xml) como proyecto Maven en IntelliJ IDEA.

En la configuración utilizada para las pruebas, el puerto HTTP es `8082` y el contexto es `/ProyectoProgramacionFinal-1.0-SNAPSHOT/`. La URL queda como [localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/](http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/). Si tu servidor usa otro puerto o contexto, ajusta la URL y el `BASE_URL` de la suite. Ante un 404, comprueba que el WAR esté desplegado y que el puerto y el contexto coincidan.

La conexión de la aplicación está en [`ConexionDB.java`](src/main/java/com/conexion/ConexionDB.java). Usa un entorno de pruebas y una configuración de Oracle a la que tengas acceso. Evita guardar credenciales propias en Git.

## Ejecutar Playwright

Con la aplicación desplegada, Oracle disponible y Node.js instalado:

```powershell
cd pruebas-e2e
npm ci
npx playwright install chromium
npx playwright test
npx playwright show-report
```

La [guía de pruebas](pruebas-e2e/README.md) explica cómo configurar las variables del entorno, ejecutar un caso específico y correr k6 después de Playwright.

## Estructura

- [`src/main/java/`](src/main/java/) contiene controladores, lógica y acceso a datos.
- [`src/main/webapp/`](src/main/webapp/) contiene JSP y recursos de la interfaz.
- [`pruebas-e2e/`](pruebas-e2e/) contiene las pruebas, sus utilidades y resultados.
- [`scripts/`](scripts/) contiene scripts de Tomcat para Windows. Revisa las rutas de JDK y Tomcat y el puerto de tu instalación antes de usarlos.
