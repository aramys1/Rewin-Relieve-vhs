@echo off
setlocal
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot"
set "CATALINA_HOME=C:\Dev\apache-tomcat-10.1.56-windows-x64\apache-tomcat-10.1.56"
set "APP=ProyectoProgramacionFinal-1.0-SNAPSHOT"

cd /d "%~dp0.."

echo [1/3] Compilando el WAR con Java 25...
call mvnw.cmd -q clean package
if errorlevel 1 (
  echo ERROR: fallo la compilacion Maven.
  exit /b 1
)

echo [2/3] Desplegando %APP% en Tomcat 10.1...
if exist "%CATALINA_HOME%\webapps\%APP%" rmdir /s /q "%CATALINA_HOME%\webapps\%APP%"
copy /y "target\%APP%.war" "%CATALINA_HOME%\webapps\" >nul
if errorlevel 1 (
  echo ERROR: no se pudo copiar el WAR.
  exit /b 1
)

echo [3/3] Iniciando Tomcat (puerto 8082)...
call "%CATALINA_HOME%\bin\startup.bat"

echo.
echo Aplicacion: http://localhost:8082/%APP%/
echo Registro de Tomcat: %CATALINA_HOME%\logs\catalina.*.log
endlocal
