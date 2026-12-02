const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const os = require('os');

const app = express();

// 1. Security Headers (Helmet) - DevSecOps Best Practice
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"]
      }
    }
  })
);

app.use(cors());
app.use(express.json({ limit: '10kb' })); // Prevent DoS payload attacks

// 2. Rate Limiting - Prevent Brute-Force & DDoS
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Serve static dashboard UI
app.use(express.static(path.join(__dirname, 'public')));

// In-memory state for Demo Simulation
const pipelineState = {
  version: process.env.APP_VERSION || 'v1.2.0-secure',
  commitSha: process.env.GIT_COMMIT || 'a8f9d2c',
  environment: process.env.AWS_ENV || 'AWS-EC2-FreeTier (ap-southeast-1)',
  lastDeployTime: new Date().toISOString(),
  securityGates: [
    { id: 'secret-scan', name: 'Gitleaks Secret Detection', category: 'Secret Scanning', status: 'PASSED', findings: 0, tool: 'Gitleaks v8' },
    { id: 'sast', name: 'Static Application Security Testing', category: 'SAST & Linter', status: 'PASSED', findings: 0, tool: 'ESLint Security / Semgrep' },
    { id: 'sca', name: 'Software Composition Analysis', category: 'Dependency Audit', status: 'PASSED', findings: 0, tool: 'npm audit (0 High/Critical)' },
    { id: 'unit-test', name: 'Automated Unit & API Security Tests', category: 'Testing', status: 'PASSED', findings: 0, tool: 'Jest + Supertest' },
    { id: 'container-scan', name: 'Docker Container Vulnerability Scan', category: 'Container Security', status: 'PASSED', findings: 0, tool: 'Aqua Trivy + AWS ECR Scan' },
    { id: 'dast', name: 'Runtime Security Headers & Rate Limit', category: 'Runtime Protection', status: 'PASSED', findings: 0, tool: 'Helmet.js + Express Rate Limit' }
  ],
  auditLogs: [
    { id: 1, timestamp: new Date().toISOString(), event: 'Container started with non-root user (nodejs:1001)', severity: 'INFO' },
    { id: 2, timestamp: new Date().toISOString(), event: 'Helmet security headers active (CSP, HSTS, X-Frame-Options)', severity: 'INFO' },
    { id: 3, timestamp: new Date().toISOString(), event: 'Trivy image scan verified: 0 CRITICAL / 0 HIGH CVEs', severity: 'SUCCESS' }
  ]
};

// --- REST API Endpoints ---

// Health Check Endpoint (Used by Docker HEALTHCHECK, AWS CodeDeploy & Load Balancer)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'HEALTHY',
    service: 'aws-devsecops-cloudguard',
    version: pipelineState.version,
    uptimeSeconds: Math.floor(process.uptime()),
    hostname: os.hostname(),
    platform: `${os.type()} ${os.release()}`,
    timestamp: new Date().toISOString()
  });
});

// Get DevSecOps Pipeline Status & Security Gates
app.get('/api/pipeline-status', (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      ...pipelineState,
      awsRegion: process.env.AWS_REGION || 'ap-southeast-1 (Singapore)',
      containerUser: process.env.USER || 'nodejs (Non-Root UID 1001)'
    }
  });
});

// Interactive Security Scanner Simulator (For Live Class Demo)
app.post('/api/simulate-scan', (req, res) => {
  const { scenario } = req.body;

  if (!scenario) {
    return res.status(400).json({ status: 'error', message: 'Scenario parameter is required' });
  }

  let result;
  if (scenario === 'secret-leak') {
    result = {
      scenario: 'Hardcoded AWS Secret Key in Commit',
      blocked: true,
      stageFailed: 'Stage 1: Gitleaks Secret Detection',
      tool: 'Gitleaks',
      severity: 'CRITICAL',
      finding: 'Detected AWS Access Key ID: AKIAIOSFODNN7EXAMPLE in src/config.js:14',
      actionTaken: 'Pipeline aborted immediately! Deployment to AWS EC2 blocked.',
      remediation: 'Remove hardcoded key, revoke IAM credential in AWS Console, and use AWS Systems Manager Parameter Store or GitHub Secrets.'
    };
  } else if (scenario === 'vulnerable-package') {
    result = {
      scenario: 'Vulnerable npm Dependency (CVE-2024-XXXX)',
      blocked: true,
      stageFailed: 'Stage 2: SCA Dependency Audit',
      tool: 'npm audit / Trivy FS',
      severity: 'HIGH',
      finding: 'Prototype Pollution vulnerability detected in outdated package version',
      actionTaken: 'CI Build failed at Security Gate #2. Container image creation prevented.',
      remediation: 'Run `npm audit fix` or upgrade package version in package.json.'
    };
  } else if (scenario === 'vulnerable-container') {
    result = {
      scenario: 'Vulnerable Base OS Image in Dockerfile',
      blocked: true,
      stageFailed: 'Stage 4: Trivy Container Image Scan',
      tool: 'Aqua Trivy & Amazon ECR Inspector',
      severity: 'CRITICAL',
      finding: 'CVE-2023-45853 (zlib buffer overflow) detected in unpatched base image',
      actionTaken: 'Image rejected from pushing to Amazon ECR / AWS EC2.',
      remediation: 'Use `node:20-alpine` with `apk upgrade --no-cache` and run container as non-root user.'
    };
  } else if (scenario === 'xss-attack') {
    result = {
      scenario: 'Runtime XSS / Injection Attack Attempt',
      blocked: true,
      stageFailed: 'Stage 6: Runtime Protection & Input Sanitization',
      tool: 'Helmet CSP & Input Validator',
      severity: 'MEDIUM',
      finding: 'Malicious <script> payload detected in request body',
      actionTaken: 'Request sanitized and blocked by Content-Security-Policy (CSP) headers.',
      remediation: 'Strict input validation and Helmet.js HTTP headers enforced.'
    };
  } else {
    result = {
      scenario: 'Clean Secure Code Commit (Golden Path)',
      blocked: false,
      stageFailed: 'None (All 6 Security Gates Passed)',
      tool: 'Full DevSecOps Pipeline (GitHub Actions + AWS)',
      severity: 'NONE',
      finding: '0 Secrets, 0 SAST errors, 0 Vulnerable Dependencies, 0 Container CVEs',
      actionTaken: 'Docker image built, pushed to registry, and deployed to AWS EC2 successfully!',
      remediation: 'No action needed. System is compliant with DevSecOps standards.'
    };
  }

  // Record in audit log
  pipelineState.auditLogs.unshift({
    id: Date.now(),
    timestamp: new Date().toISOString(),
    event: `[DEMO SIMULATION] ${result.scenario} -> ${result.blocked ? 'BLOCKED' : 'DEPLOYED'}`,
    severity: result.blocked ? 'WARNING' : 'SUCCESS'
  });
  if (pipelineState.auditLogs.length > 10) pipelineState.auditLogs.pop();

  return res.status(200).json({ status: 'success', result });
});

module.exports = app;
