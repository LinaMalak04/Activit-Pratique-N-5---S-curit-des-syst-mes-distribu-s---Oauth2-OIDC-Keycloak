@echo off
REM Demarre Keycloak 19.0.3 en mode developpement sur http://localhost:8180
REM (le port 8080 est deja occupe par Jenkins sur cette machine)
REM Keycloak 19 exige Java 11 ou 17 : on utilise le JDK 17 portable du dossier jdk17.
set "JAVA_HOME=%~dp0jdk17\jdk-17.0.21.1+2"
set "PATH=%JAVA_HOME%\bin;%PATH%"
REM Compte administrateur cree au premier demarrage (etape 3 du TP)
set KEYCLOAK_ADMIN=admin
set KEYCLOAK_ADMIN_PASSWORD=admin
cd /d "%~dp0keycloak-dist\keycloak-19.0.3"
call bin\kc.bat start-dev --http-port=8180
