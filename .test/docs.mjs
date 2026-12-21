import fs from 'fs';
const P = (name, required, description, example) => ({ name, required, description, example });
const TGL = [P('tanggal', true, 'Tanggal lahir (1-31)', '12'), P('bulan', true, 'Bulan lahir (1-12)', '5'), P('tahun', true, 'Tahun lahir', '2000')];
const NT = [P('nama', true, 'Nama', 'Ayaka'), ...TGL];
const PAS = [P('nama1', true, 'Nama orang pertama', 'Budi'), P('tanggal1', true, 'Tanggal lahir 1', '1'), P('bulan1', true, 'Bulan lahir 1', '2'), P('tahun1', true, 'Tahun lahir 1', '2000'), P('nama2', true, 'Nama orang kedua', 'Ani'), P('tanggal2', true, 'Tanggal lahir 2', '3'), P('bulan2', true, 'Bulan lahir 2', '4'), P('tahun2', true, 'Tahun lahir 2', '2001')];
const EMO = [P('emoji', true, 'Emoji', '😀')];
const LIM = [P('limit', false, 'Jumlah berita (default 10)', '10')];
const D = {
 primbon: {
  arahrejeki: ['Primbon Arah Rejeki', TGL], artitarot: ['Arti Kartu Tarot', TGL], cekpenyakit: ['Cek Potensi Penyakit', TGL], harinaas: ['Primbon Hari Naas', TGL],
  harisangar: ['Hari Sangar / Taliwangke', TGL], nagahari: ['Rahasia Naga Hari', TGL], pekerjaanwetonlahir: ['Pekerjaan Sesuai Weton', TGL], rejekiweton: ['Rejeki Hoki Weton', TGL],
  tanggaljadianpernikahan: ['Makna Tanggal Jadian / Pernikahan', TGL], wetonjawa: ['Cek Weton Jawa', TGL], artimimpi: ['Tafsir Mimpi', [P('mimpi', true, 'Kata kunci mimpi', 'ular')]],
  artinama: ['Arti Nama', [P('nama', true, 'Nama', 'Ayaka')]], kecocokannama: ['Kecocokan Nama & Tanggal Lahir', NT],
  kecocokanpasangan: ['Kecocokan Nama Pasangan', [P('cowo', true, 'Nama cowok', 'Budi'), P('cewe', true, 'Nama cewek', 'Ani')]],
  nomerhoki: ['Nomor HP Hoki (Bagua Shuzi)', [P('nomer', true, 'Nomor HP', '081234567891')]], potensikeberuntungan: ['Potensi Keberuntungan', NT],
  sifatkarakter: ['Sifat Karakter Tanggal Lahir', NT], ramalancinta: ['Ramalan Cinta', PAS], ramalanjodoh: ['Ramalan Jodoh', PAS], suamiistri: ['Ramalan Suami Istri', PAS] },
 emoji: { apple: ['Emoji Apple', EMO, 'image'], google: ['Emoji Google', EMO, 'image'], twitter: ['Emoji Twitter (Twemoji)', EMO, 'image'], facebook: ['Emoji Facebook', EMO, 'image'],
  noto: ['Emoji Noto', EMO, 'image'], 'noto-animated': ['Emoji Noto Animasi (GIF)', EMO, 'image'], microsoft: ['Emoji Microsoft Fluent 3D', EMO, 'image'],
  emojimix: ['Emoji Mix (Emoji Kitchen)', [P('emoji1', true, 'Emoji pertama', '😀'), P('emoji2', true, 'Emoji kedua', '😍')], 'image'] },
 news: Object.fromEntries([['cnn', 'CNN Indonesia'], ['cnbc', 'CNBC Indonesia'], ['detik', 'Detik News'], ['antara', 'Antara News'], ['tempo', 'Tempo'], ['republika', 'Republika'], ['okezone', 'Okezone'], ['sindonews', 'SINDOnews'], ['inews', 'iNews'], ['indozone', 'Indozone'], ['koranfajar', 'Koran Fajar'], ['daily', 'Berita Harian']].map(([k, n]) => [k, ['Berita ' + n, LIM]])),
 tools: { '2fa': ['Kode 2FA (TOTP)', [P('secret', true, 'Secret base32', 'JBSWY3DPEHPK3PXP')]], cekredirect: ['Cek Redirect URL', [P('url', true, 'URL', 'https://bit.ly/3x')]],
  countdown: ['Countdown Tanggal', [P('tanggal', true, 'Tanggal target (YYYY-MM-DD)', '2027-01-01')]], 'create-temp-mail': ['Buat Email Sementara', []],
  'cek-msg-tmp-mail': ['Cek Pesan Email Sementara', [P('token', true, 'Token dari create-temp-mail', '')]], cuaca: ['Cuaca', [P('kota', true, 'Nama kota', 'Denpasar')]],
  cvuang: ['Konversi Mata Uang', [P('from', true, 'Mata uang asal', 'USD'), P('to', true, 'Mata uang tujuan', 'IDR'), P('amount', false, 'Jumlah', '10')]],
  'decode-qr': ['Decode QR Code', [P('url', true, 'URL gambar QR', 'https://api.qrserver.com/v1/create-qr-code/?data=ayaka')]], 'email-check': ['Cek Email', [P('email', true, 'Alamat email', 'test@gmail.com')]],
  'random-address': ['Alamat Acak', [P('negara', false, 'Kode negara (us, gb, au, ...)', 'us')]], styletext: ['Style Text', [P('text', true, 'Teks', 'Ayaka')]],
  tinyurl: ['TinyURL', [P('url', true, 'URL', 'https://google.com')]], webp2png: ['WebP ke PNG', [P('url', true, 'URL gambar webp', 'https://www.gstatic.com/webp/gallery/1.webp')], 'image'],
  whois: ['Whois Domain', [P('domain', true, 'Domain', 'google.com')]], 'subdomain-finder': ['Subdomain Finder', [P('domain', true, 'Domain', 'github.com')]] },
 islamic: { kisahnabi: ['Kisah Nabi', [P('nabi', false, 'Nama nabi (kosong = acak)', 'Musa')]], tafsirsurah: ['Tafsir Surah', [P('surah', true, 'Nomor surah 1-114', '1'), P('ayat', false, 'Nomor ayat', '2')]],
  niatshubuh: ['Niat Sholat Subuh', []], niatdzuhur: ['Niat Sholat Dzuhur', []], niatashar: ['Niat Sholat Ashar', []], niatmaghrib: ['Niat Sholat Maghrib', []], niatisya: ['Niat Sholat Isya', []] },
 search: { gempa: ['Info Gempa BMKG', [P('jenis', false, 'terkini | terbaru | dirasakan', 'terkini')]], jarak: ['Jarak Antar Kota', [P('from', true, 'Kota asal', 'Denpasar'), P('to', true, 'Kota tujuan', 'Surabaya')]] },
 stalker: { npm: ['Stalk NPM Package', [P('package', true, 'Nama package', 'axios')]], repo: ['Stalk Repo GitHub', [P('repo', true, 'owner/nama', 'axios/axios')]],
  roblox: ['Stalk Roblox', [P('username', true, 'Username', 'Roblox')]], genshin: ['Stalk Genshin Impact', [P('uid', true, 'UID', '800000000')]] },
 game: {}, random: {}
};
const GAME = 'family100-2 kuisislami kuismerdeka singkatan tebak-genshin tebakanime tebakbuah tebakchara tebakclubbola tebakdrakor tebakemoji tebakepep tebakheroml tebakhewan tebakjenaka tebakjkt48 tebakkalimat tebakkode tebaklagu tebaklirik tebaklogo tebakmakanan tebakmeme tebaknamatokoh tebaknegara tebakpemainbola tebakpokemon tebakpop tebakpresiden tebaktempat tebakwallet tekateki'.split(' ');
for (const k of GAME) D.game[k] = ['Game ' + k.replace(/^tebak-?/, 'Tebak ').replace(/^kuis/, 'Kuis ').replace(/-2$/, ' v2'), []];
const RND = 'bacot bijak katabucin katadilan katasenja motivasi ngawur nyindir quotes quotesjawa sunda batak aceh minangkabau china taugasih quotesanime wallhp wallhp2 darkjokes'.split(' ');
for (const k of RND) D.random[k] = ['Random ' + k, []];
const FILE = { primbon: 'scrape', emoji: 'scrape', news: 'scrape', game: 'extra', random: 'extra', tools: 'extra', islamic: 'extra', search: 'extra', stalker: 'extra' };
for (const [folder, items] of Object.entries(D)) {
  const f = `endpoint/${folder}.json`; const list = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : [];
  let n = 0;
  for (const [k, [name, params, response]] of Object.entries(items)) {
    const ep = `/api/v1/${folder}/${k}`; if (list.some(e => e.endpoint === ep)) continue;
    list.push({ name, endpoint: ep, filename: FILE[folder], method: 'GET', params, response: response || 'json' }); n++;
  }
  fs.writeFileSync(f, JSON.stringify(list, null, 2) + '\n'); console.log(folder, '+' + n);
}
