import globals from 'globals';
// كل ملفات app/js تشتغل كنطاق عام واحد، فنفحصها مجمّعة (tools/check.mjs يجهز .tmp/bundle.js)
export default [{
  files: ['**/*.js'],
  languageOptions: {
    ecmaVersion: 2022, sourceType: 'script',
    globals: { ...globals.browser, firebase: 'readonly', XLSX: 'readonly', html2canvas: 'readonly', jspdf: 'readonly', jsPDF: 'readonly' }
  },
  rules: { 'no-undef': 'error', 'no-redeclare': 'error', 'no-dupe-keys': 'error', 'no-unreachable': 'warn', 'no-const-assign': 'error', 'no-use-before-define': 'off' }
}];
