@echo off
REM NexusERP PDV - Iniciador rápido
title NexusERP PDV

if not exist node_modules (
  echo Instalando dependências...
  call npm install
)
if not exist .env (
  copy .env.example .env >nul
)

echo.
echo ===========================================
echo   NexusERP PDV  -  http://localhost:3535
echo ===========================================
echo   Login:    admin / admin
echo   Operador: caixa / caixa
echo ===========================================
echo.

call npm run dev
