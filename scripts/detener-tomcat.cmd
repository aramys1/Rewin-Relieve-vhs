@echo off
setlocal
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-25.0.3.9-hotspot"
set "CATALINA_HOME=C:\Dev\apache-tomcat-10.1.56-windows-x64\apache-tomcat-10.1.56"
call "%CATALINA_HOME%\bin\shutdown.bat"
echo Tomcat 10.1 detenido (puerto de apagado 8006).
endlocal
