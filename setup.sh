#!/bin/bash
# EV Fleet Dashboard — one-command setup
# Run this once to install all backend dependencies
# Usage: bash setup.sh

echo "================================================"
echo "  EV Fleet Dashboard — Dependency Installer"
echo "================================================"

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "ERROR: Node.js is not installed."
  echo "Download from https://nodejs.org (v18 or higher recommended)"
  exit 1
fi

# Check npm
if ! command -v npm &> /dev/null; then
  echo "ERROR: npm is not installed. It normally comes with Node.js."
  exit 1
fi

echo ""
echo "Node version : $(node -v)"
echo "npm  version : $(npm -v)"
echo ""

# Install backend dependencies
echo "Installing backend dependencies..."
cd Backend && npm install

echo ""
echo "================================================"
echo "  All dependencies installed successfully!"
echo ""
echo "  To start the server, run:"
echo "    cd Backend && npm start"
echo ""
echo "  Then open: http://localhost:3000"
echo "================================================"
