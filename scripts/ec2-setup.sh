#!/bin/bash
# ============================================================================
# AWS EC2 Ubuntu 24.04 / 22.04 Bootstrap Script (Paste in EC2 User Data or run via SSH)
# ============================================================================
set -e

echo "🚀 Updating Ubuntu packages..."
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg git

echo "🐳 Installing Docker Engine..."
sudo apt-get install -y docker.io docker-compose
sudo systemctl enable docker
sudo systemctl start docker
sudo usermod -aG docker ubuntu || true

echo "✅ AWS EC2 Instance is ready for DevSecOps CI/CD Deployment!"
docker --version
