@echo off
title Bot WhatsApp Ultimate
color 0A

:menu
cls
echo ============================================
echo   BOT WHATSAPP ULTIMATE - MENU
echo ============================================
echo.
echo 1. Demarrer le bot
echo 2. Demarrer en mode debug
echo 3. Nettoyer le cache
echo 4. Voir les logs
echo 5. Backup base de donnees
echo 6. Quitter
echo.
set /p choice="Choisissez une option (1-6): "

if "%choice%"=="1" goto start
if "%choice%"=="2" goto debug
if "%choice%"=="3" goto clean
if "%choice%"=="4" goto logs
if "%choice%"=="5" goto backup
if "%choice%"=="6" goto end

goto menu

:start
cls
echo Demarrage du bot...
echo.
node bot-ultimate.js
pause
goto menu

:debug
cls
echo Demarrage en mode debug...
echo.
set DEBUG=*
node bot-ultimate.js
pause
goto menu

:clean
cls
echo Nettoyage du cache...
echo.
if exist ".wwebjs_auth" (
    rmdir /s /q .wwebjs_auth
    echo OK - .wwebjs_auth supprime
)
if exist ".wwebjs_cache" (
    rmdir /s /q .wwebjs_cache
    echo OK - .wwebjs_cache supprime
)
echo.
echo Cache nettoye !
pause
goto menu

:logs
cls
echo Affichage des logs...
echo.
if exist "logs\bot.log" (
    type logs\bot.log
) else (
    echo Aucun log trouve
)
echo.
pause
goto menu

:backup
cls
echo Backup de la base de donnees...
echo.
if exist "database\bot.db" (
    copy database\bot.db database\bot.backup.%date:~-4,4%%date:~-7,2%%date:~-10,2%.db
    echo OK - Backup cree : bot.backup.%date:~-4,4%%date:~-7,2%%date:~-10,2%.db
) else (
    echo ERREUR - Base de donnees introuvable
)
echo.
pause
goto menu

:end
cls
echo Au revoir !
timeout /t 2
exit
