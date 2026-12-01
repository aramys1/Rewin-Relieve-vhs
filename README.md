# Proyecto Final de Programación

Aplicación web Java con JSP, Maven y Apache Tomcat 10.1.

## Requisitos

- Visual Studio Code
- Extensión **Community Server Connector** (Red Hat)
- Java 25, que es la versión configurada en el proyecto
- Apache Tomcat 10.1 (la extensión puede gestionar la instalación)
- Acceso a la base de datos Oracle configurada por el proyecto

## Abrir y ejecutar en VS Code

1. Abre esta carpeta como proyecto en VS Code:

   ```text
   ProyectoFinalProgramacionRepositorio-main
   ```

2. Abre el panel **Community Server Connector** en la barra lateral.
3. Inicia el servidor `apache-tomcat-10.1.1` con clic derecho y selecciona **Start** si todavía no aparece como `Started`.
4. Compila y prepara el proyecto Maven. Desde la terminal integrada ejecuta:

   ```powershell
   .\mvnw.cmd clean package
   ```

   Esto genera el directorio desplegable:

   ```text
   target\ProyectoProgramacionFinal-1.0-SNAPSHOT
   ```

5. En **Community Server Connector**, agrega o despliega ese directorio en `apache-tomcat-10.1.1`.
6. Confirma que tanto el servidor como el despliegue indiquen `Started` y `Synchronized`.
7. Abre la aplicación en el navegador:

   ```text
   http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/
   ```

   También puedes abrir la página de inicio directamente:

   ```text
   http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/index.jsp
   ```

## Datos actuales del servidor local

| Configuración | Valor |
| --- | --- |
| Servidor | Apache Tomcat 10.1.1 |
| Host | `localhost` |
| Puerto HTTP | `8082` |
| Contexto de la aplicación | `/ProyectoProgramacionFinal-1.0-SNAPSHOT` |
| Directorio desplegado | `target/ProyectoProgramacionFinal-1.0-SNAPSHOT` |

## Si aparece un error 404

- Verifica que uses el puerto **8082**, no el puerto predeterminado `8080`.
- Incluye siempre el contexto `/ProyectoProgramacionFinal-1.0-SNAPSHOT` en la URL.
- Asegúrate de que el directorio de `target` figure como `Started` y `Synchronized` debajo de Tomcat.
- Si cambiaste archivos Java, ejecuta otra vez `./mvnw.cmd clean package` y vuelve a sincronizar o redeplegar la aplicación.
- Si cambiaste solamente un JSP, sincroniza o redepliega desde Community Server Connector; según la configuración, Tomcat puede detectar el cambio automáticamente.

## Detener el proyecto

En el panel **Community Server Connector**, haz clic derecho en `apache-tomcat-10.1.1` y selecciona **Stop**.

## Ejecución verificada en este equipo

| Elemento | Valor |
| --- | --- |
| JDK | `C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot` (Java 25) |
| Maven | 3.9.16 |
| Tomcat | `C:\Dev\apache-tomcat-10.1.56-windows-x64\apache-tomcat-10.1.56` (puerto 8082, apagado 8006) |
| Aplicación | `http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/` |

Para compilar, desplegar e iniciar todo en un solo paso:

```powershell
.\scripts\iniciar-tomcat.cmd
```

Para detenerlo: `.\scripts\detener-tomcat.cmd`. Las tareas equivalentes están
en **Terminal > Ejecutar tarea** de VS Code.

## Pruebas automatizadas

La carpeta `pruebas-e2e` contiene los 21 casos de Playwright y el script de
carga de k6. Consulta `pruebas-e2e/README.md` para instalarlos y ejecutarlos, y
`pruebas-e2e/RESULTADOS.md` para los resultados de la última ejecución.

## Base de datos

La conexión Oracle se implementa en `src/main/java/com/conexion/ConexionDB.java`. Para ejecutar las funciones que consultan o modifican datos, la red y las credenciales configuradas allí deben tener acceso válido a la base de datos.
