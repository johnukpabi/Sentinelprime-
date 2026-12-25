/*
 * Sentinel FX Prime 2.3.60 host start gate.
 * Deliberately refuses to run until retained state is present.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
let hasState = false;
try {
  hasState = fs.statSync(dataDir).isDirectory() && fs.readdirSync(dataDir).length > 0;
} catch (_) {}

if (!hasState) {
  console.error('[prime] Refusing to start an empty Prime host. Transfer the existing data folder first.');
  process.exit(12);
}

require('./prime-loader.js');
