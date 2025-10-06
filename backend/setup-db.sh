#!/bin/bash

# Script para configurar PostgreSQL en macOS
echo "🚀 Configurando PostgreSQL para el sistema de torneos de Taekwondo..."

# Verificar si PostgreSQL está instalado
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL no está instalado."
    echo "💡 Para instalar PostgreSQL en macOS:"
    echo "   brew install postgresql"
    echo "   brew services start postgresql"
    exit 1
fi

# Verificar si PostgreSQL está ejecutándose
if ! brew services list | grep postgresql | grep started &> /dev/null; then
    echo "🔄 Iniciando PostgreSQL..."
    brew services start postgresql
    sleep 3
fi

# Crear la base de datos
echo "🗄️  Creando base de datos..."
createdb taekwondo_tournament 2>/dev/null || echo "ℹ️  La base de datos ya existe"

# Crear usuario si es necesario
echo "👤 Configurando usuario..."
psql -d postgres -c "CREATE USER postgres WITH SUPERUSER PASSWORD 'password';" 2>/dev/null || echo "ℹ️  El usuario ya existe"

echo "✅ PostgreSQL configurado correctamente"
echo "📊 Para conectar:"
echo "   Host: localhost"
echo "   Port: 5432"
echo "   Database: taekwondo_tournament"
echo "   Username: postgres"
echo "   Password: password"