const fs = require('node:fs');
const path = require('node:path');

const destination = path.join(__dirname, 'public');
fs.mkdirSync(destination, {recursive: true});
for (const file of ['index.html', 'style.css', 'script.js']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(destination, file));
}
