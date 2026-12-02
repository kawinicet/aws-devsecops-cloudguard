#!/bin/bash
echo "Stopping existing container if running..."
docker stop aws-cloudguard-devsecops || true
docker rm aws-cloudguard-devsecops || true
