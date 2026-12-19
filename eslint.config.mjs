import globals from 'globals';
import fs from 'node:fs';
import * as espree from 'espree';
import * as scope from 'eslint-scope';
// أسماء boot.js (سكربت عادي بالنطاق العام)
const ast = espree.parse(fs.readFileSync('src/public/boot.js', 'utf8'), { ecmaVersion: 2022, range: true });
const boot = {}; scope.analyze(ast, { ecmaVersion: 2022 }).globalScope.variables.forEach(v => { boot[v.name] = 'readonly'; });
export default [{
  files: ['src/js/**/*.js'],
  languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.browser, ...boot, firebase: 'readonly', XLSX: 'readonly', html2canvas: 'readonly', jspdf: 'readonly', jsPDF: 'readonly' } },
  rules: { 'no-undef': 'error', 'no-import-assign': 'error', 'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-const-assign': 'error', 'no-unused-vars': 'off' }
}];
