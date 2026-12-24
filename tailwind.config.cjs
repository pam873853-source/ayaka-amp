// Tailwind dibuild jadi file CSS statis (css/tw.css) supaya browser tidak perlu
// menyusun ulang CSS setiap kali class berubah (jauh lebih ringan di HP).
// Build ulang setelah menambah class baru:  npm run build:css
module.exports = {
    content: ['./index.html', './js/**/*.js'],
    theme: { extend: {} },
    plugins: []
};
