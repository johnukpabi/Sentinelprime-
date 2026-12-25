'use strict';
const path = require('path');
const { run } = require('./src/pipeline');
const root = __dirname;
const report = run({ root, manifestPath: path.join(root, 'data', 'manifest.json'), write: true });
process.stdout.write(JSON.stringify({ status: report.status, releaseEligible: report.releaseEligible, message: report.message || report.reason || null, runId: report.runId || null }, null, 2) + '\n');
process.exitCode = report.status === 'BLOCKED' ? 2 : 0;
