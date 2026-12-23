// Copy the web app and the license into this folder so electron-builder can bundle them.
const fs = require('fs');
const path = require('path');

const here = name => path.join(__dirname, name);
fs.rmSync(here('www'), { recursive: true, force: true });
fs.cpSync(here('../www'), here('www'), { recursive: true });
fs.copyFileSync(here('../LICENSE'), here('LICENSE'));
