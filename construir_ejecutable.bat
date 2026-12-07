@echo off
setlocal
title Compilando Kiroku
cd /d "%~dp0"

if exist ".venv\Scripts\python.exe" goto entorno_local
where py >nul 2>nul
if not errorlevel 1 goto lanzador_python
where python >nul 2>nul
if not errorlevel 1 goto python_sistema
echo [ERROR] Instala Python 3.12 para compilar la aplicacion.
pause
exit /b 1

:entorno_local
set "PYTHON_EXE=%CD%\.venv\Scripts\python.exe"
set "PYTHON_ARGS="
goto compilar

:lanzador_python
set "PYTHON_EXE=py"
set "PYTHON_ARGS=-3"
goto compilar

:python_sistema
set "PYTHON_EXE=python"
set "PYTHON_ARGS="

:compilar
echo [INFO] Limpiando archivos temporales y documentos previos para una distribucion limpia...
if exist "uploads" rd /s /q "uploads"
if exist "converted_files" rd /s /q "converted_files"
if exist "build" rd /s /q "build"
if exist "dist" rd /s /q "dist"

echo [INFO] Instalando las dependencias de escritorio en el mismo Python...
"%PYTHON_EXE%" %PYTHON_ARGS% -m pip install -r requirements-desktop.txt
if errorlevel 1 goto error_dependencias

echo [INFO] Empaquetando Kiroku. Cierra la aplicacion antes de compilar.
"%PYTHON_EXE%" %PYTHON_ARGS% -m PyInstaller --noconfirm --clean Kiroku.spec
if errorlevel 1 goto error_compilacion

if exist "dist\Kiroku\uploads" rd /s /q "dist\Kiroku\uploads"
if exist "dist\Kiroku\converted_files" rd /s /q "dist\Kiroku\converted_files"

echo.
echo [OK] Aplicacion creada en dist\Kiroku\Kiroku.exe
echo Para trasladarla, copia la carpeta completa dist\Kiroku (esta 100%% limpia).
pause
exit /b 0

:error_dependencias
echo [ERROR] No se pudieron instalar las dependencias. Revisa la conexion y Python.
pause
exit /b 1

:error_compilacion
echo [ERROR] No se pudo compilar. Revisa el mensaje anterior.
pause
exit /b 1
