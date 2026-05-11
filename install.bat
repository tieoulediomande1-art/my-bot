@echo off
echo ============================================
echo   BOT WHATSAPP ULTIMATE - INSTALLATION
echo ============================================
echo.

REM Vérifier Node.js
echo [1/5] Verification de Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERREUR: Node.js n'est pas installe !
    echo Telechargez-le sur https://nodejs.org
    pause
    exit /b 1
)
echo OK - Node.js installe
echo.

REM Créer les dossiers nécessaires
echo [2/5] Creation des dossiers...
if not exist "database" mkdir database
if not exist "logs" mkdir logs
if not exist "viewonce_media" mkdir viewonce_media
echo OK - Dossiers crees
echo.

REM Copier .env.example vers .env
echo [3/5] Configuration du fichier .env...
if not exist ".env" (
    copy .env.example .env
    echo OK - Fichier .env cree
    echo IMPORTANT: Editez .env pour ajouter vos cles API !
) else (
    echo INFO - .env existe deja
)
echo.

REM Installer les dépendances
echo [4/5] Installation des dependances...
echo Cela peut prendre plusieurs minutes...
call npm install
if errorlevel 1 (
    echo ERREUR lors de l'installation des dependances
    pause
    exit /b 1
)
echo OK - Dependances installees
echo.

REM Vérifier l'installation
echo [5/5] Verification...
if exist "node_modules" (
    echo OK - Installation reussie !
) else (
    echo ERREUR - node_modules introuvable
    pause
    exit /b 1
)
echo.

echo ============================================
echo   INSTALLATION TERMINEE !
echo ============================================
echo.
echo PROCHAINES ETAPES:
echo.
echo 1. Editez le fichier .env avec vos cles API
echo 2. Lancez le bot avec: npm start
echo 3. Scannez le QR code avec WhatsApp
echo.
echo Pour obtenir les cles API gratuites:
echo - OpenWeather: https://openweathermap.org
echo - NewsAPI: https://newsapi.org
echo.
echo AIDE: Consultez GUIDE-ULTIMATE.md
echo.
pause
