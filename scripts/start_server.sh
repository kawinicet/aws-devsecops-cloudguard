#!/bin/bash
set -e
cd /home/ubuntu/aws-devsecops-cicd-project
echo "Building and starting hardened Docker container..."
docker build -t aws-cloudguard-devsecops:latest .
docker run -d \
  --name aws-cloudguard-devsecops \
  --restart unless-stopped \
  -p 80:3000 \
  aws-cloudguard-devsecops:latest
