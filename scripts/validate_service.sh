#!/bin/bash
set -e
echo "Waiting for application healthcheck..."
sleep 5
curl -f http://localhost/api/health
echo "Service is healthy and verified!"
