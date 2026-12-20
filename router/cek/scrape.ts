/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint cek (pindahan plugin cek)
 */
import { ok, q, pick, rand, wrap, bad, Handler } from '../_ayaka';

const nameOf = (req: any) => {
    const n = q(req, 'nama', 'name', 'text', 'q');
    if (!n) throw bad("Parameter 'nama' wajib diisi. Contoh: ?nama=Budi");
    return n.slice(0, 60);
};
const tierOf = (p: number, t: string[]) => (p >= 90 ? t[0] : p >= 70 ? t[1] : p >= 50 ? t[2] : p >= 30 ? t[3] : t[4]);

export const CEK_PERCENT: Record<string, { label: string; desc: string; tiers: string[] }> = {
    cekbaik: { label: "kebaikan", desc: "Cek seberapa baik kamu", tiers: ["Mantappp! kamu adalah orang paling Baik di dunia ini! 😇✨", "Baik hati dan tidak sombong! 💝", "Lumayan baik 😊", "Sedikit baik 🙂", "Hmm, perlu introspeksi ?? 🤔"] },
    cekbucin: { label: "kebucinan", desc: "Cek seberapa bucin kamu", tiers: ["BUCIN AKUT! Udah gabisa diselamatkan 😭💔", "Bucin parah nih~ 🥺", "Lumayan bucin 💕", "Sedikit bucin 😊", "Santai aja, gak bucin 😎"] },
    cekcantik: { label: "kecantikan", desc: "Cek seberapa cantik kamu", tiers: ["Cantik banget kayak bidadari! 👸✨", "Cantik banget! 💕", "Manis dan cantik~ 🌸", "Lumayan cantik 😊", "Tetep cantik kok! 💖"] },
    cekcreative: { label: "kecreativean", desc: "Cek tingkat kreativitas kamu", tiers: ["SUPER KREATIF! Artis sejati! 🎨✨", "Imajinatif banget! 💡", "Cukup kreatif 😊", "Biasa aja sih 🤔", "Kurang imajinasi nih 😅"] },
    cekcupu: { label: "kecupuan", desc: "Cek tingkat kecupuan kamu", tiers: ["CUPU PARAH! NOOB DETECTED! 🤡", "Masih newbie nih~ 😅", "Biasa aja lah 🤔", "Cukup jago! 💪", "PRO PLAYER! GG! 🏆"] },
    cekgabut: { label: "kegabutan", desc: "Cek tingkat keGabutan kamu", tiers: ["GABUT LEVEL MAX! Main bot aja~ 🥱", "Gabut parah nih! 😴", "Lumayan gabut 😅", "Agak sibuk dikit 📝", "Sibuk banget! Produktif! 💼"] },
    cekgacha: { label: "kegachaan", desc: "Cek hoki gacha kamu", tiers: ["HOKI PARAH! SSR GUARANTEED! ✨💎", "Lucky! Pasti dapet SR keatas! 🍀", "Hoki-hoki dikit 😊", "Hmm... pray harder! 🙏", "SIAL! Nanti aja gachanya! 💔"] },
    cekgamer: { label: "kegameran", desc: "Cek seberapa pro gamer kamu", tiers: ["PRO PLAYER! Esports level! 🏆", "Jago banget! 🎮", "Lumayan pro 👍", "Masih noob nih 😅", "Mending main masak-masakan 🍳"] },
    cekganteng: { label: "kegantengan", desc: "Cek seberapa ganteng kamu", tiers: ["Ganteng maksimal! 😍🔥", "Ganteng banget! 😎", "Lumayan ganteng~ 👍", "Biasa aja sih 😅", "Mungkin inner beauty? 🤭"] },
    cekgila: { label: "kegilaan", desc: "Cek seberapa gila kamu", tiers: ["GILA BENERAN! Masuk RSJ! 🤪", "Hampir gila 😵", "Lumayan waras 😅", "Normal kok 🙂", "Waras banget! 😇"] },
    cekhoki: { label: "kehokian", desc: "Cek seberapa hoki kamu", tiers: ["HOKI DEWA! Main gacha pasti menang! 🍀✨", "Hoki banget! 🎰", "Lumayan hoki 🍀", "Sedikit hoki 😊", "Sabar ya, lagi apes 😅"] },
    cekimut: { label: "keimutan", desc: "Cek seberapa imut kamu", tiers: ["IMUT BANGET! Kawaii~~ 🥺💕", "Imutnya kebangetan! 😍", "Lumayan imut~ 🌸", "Ada imutnya dikit 😊", "Mungkin cool bukan imut? 😎"] },
    cekintrovert: { label: "keintrovertan", desc: "Cek tingkat introvert kamu", tiers: ["Rumah adalah surga! Stay home~ 🏠", "Social battery terbatas 🔋", "Ambivert, balance~ ⚖️", "Cukup social butterfly 🦋", "Extrovert mode ON! 🎉"] },
    cekjahat: { label: "kejahatan", desc: "Cek seberapa jahat kamu", tiers: ["VILLAIN LEVEL! 😈👿", "Jahat banget! 💀", "Lumayan jahat 😏", "Sedikit nakal 😊", "Baik kok, gak jahat! 😇"] },
    cekjomblo: { label: "kejombloan", desc: "Cek tingkat kejombloan kamu", tiers: ["Jomblo abadi! Single is happiness~ 💔😎", "Strong independent person! 💪", "MasihPDKT mode ON 😍", "Ada yang naksir kayaknya~ 👀", "Soon taken! 💕"] },
    cekkaya: { label: "kekayaan", desc: "Cek seberapa kaya kamu", tiers: ["Sultan! Crazy rich! 💎", "Tajir melintir! 💰", "Lumayan berada 💵", "Cukup lah buat hidup 😊", "Semangat nabung! 🙏"] },
    cekkece: { label: "kekecean", desc: "Cek seberapa kece kamu", tiers: ["KECE BADAI! 😎🔥", "Kece banget! ✨", "Lumayan kece~ 👍", "Sedikit kece 😊", "Biasa aja, tapi tetep keren! 🙂"] },
    cekkpopers: { label: "kekpopersan", desc: "Cek tingkat kpopers kamu", tiers: ["ARMY/BLINK level max! 💜💗", "Stan berat nih! 🎤", "Casual listener~ 🎵", "Tau dikit-dikit aja 😅", "Bukan kpopers 🤷"] },
    ceklapar: { label: "kelaparan", desc: "Cek tingkat kelaparan kamu", tiers: ["LAPARRR! Makan sekarang! 🍔🍕🍜", "Perut keroncongan~ 😋", "Bisa lah ngemil 🍿", "Masih kenyang 😊", "Kekenyangan! 🤰"] },
    cekmalas: { label: "kemalasan", desc: "Cek seberapa malas kamu", tiers: ["SUPER MALAS! Raja rebahan! 🛏️", "Malas banget! 😴", "Lumayan malas 🥱", "Sedikit malas 😊", "Rajin banget! 💪"] },
    cekmesum: { label: "kemesuman", desc: "Cek seberapa mesum kamu", tiers: ["MESUM AKUT! Tobat mas! 😳🔞", "Mesum banget! 👀", "Lumayan mesum 😏", "Sedikit mesum 🙈", "Polos dan suci! 😇"] },
    cekngantuk: { label: "kengantukan", desc: "Cek tingkat ngantuk kamu", tiers: ["ZZZZZ... Tidur sana! 😴💤", "Mata 5 watt nih~ 😪", "Agak ngantuk dikit 🥱", "Masih fresh! ☕", "Melek banget! Insomnia? 👀"] },
    cekotaku: { label: "keotakuan", desc: "Cek tingkat otaku kamu", tiers: ["SUGOI! True otaku desu! 🎌✨", "Weeb level tinggi~ 🇯🇵", "Casual anime enjoyer 📺", "Tau anime dikit-dikit 🤔", "Normie detected! 😂"] },
    cekoverpower: { label: "keoverpoweran", desc: "Cek tingkat overpower kamu", tiers: ["OVERPOWER BANGET! LEGEND! 👑🔥", "Kuat banget nih! 💪", "Lumayan strong~ 😎", "Biasa aja sih 🤔", "Masih perlu latihan 📝"] },
    cekpelit: { label: "kepelitan", desc: "Cek seberapa pelit kamu", tiers: ["SUPER PELIT! Duit dijaga mati-matian! 💸", "Pelit banget! 🙊", "Lumayan pelit 😅", "Sedikit hemat 😊", "Dermawan banget! 🎁"] },
    cekprocastinator: { label: "keprocastinatoran", desc: "Cek tingkat suka menunda", tiers: ["Deadline? Besok aja deh~ 😴", "Master procrastination! 🦥", "Kadang nunda, kadang rajin 😅", "Cukup produktif! 💪", "Disiplin tinggi! Salut! 🏆"] },
    cekpsikopat: { label: "kepsikopatan", desc: "Cek seberapa psikopat kamu", tiers: ["PSIKOPAT AKUT! Jauhi! 😈", "Hati-hati sama orang ini 👀", "Ada sisi gelapnya 🌑", "Sedikit misterius 🤔", "Normal dan baik hati 😇"] },
    cekrezeki: { label: "kerezekian", desc: "Cek tingkat rezeki kamu hari ini", tiers: ["Rezeki melimpah! Jackpot! 💰🎉", "Rezeki lancar hari ini~ 💵", "Rezeki cukup, bersyukurlah 🙏", "Rezeki pas-pasan 😅", "Sabar ya, rezeki akan datang~ 🫂"] },
    ceksabar: { label: "kesabaran", desc: "Cek tingkat kesabaran kamu", tiers: ["Sabar level dewa! Zen master~ 🧘", "Sangat sabar! Terpuji 👏", "Cukup sabar 😊", "Kadang emosian dikit 😅", "Gampang marah nih... 😤"] },
    ceksetia: { label: "kesetiaan", desc: "Cek tingkat kesetiaan kamu", tiers: ["Setia sampai mati! 💍💕", "Sangat setia dan tulus! ❤️", "Cukup setia~ 😊", "Hmm... kadang goyah 😅", "Playboy/Playgirl mode? 😏"] },
    ceksexy: { label: "kesexyan", desc: "Cek seberapa sexy kamu", tiers: ["SEXY ABIS! 🔥🔥🔥", "Hot banget! 😏", "Lumayan menggoda~ 😊", "Biasa aja sih 🙂", "Mungkin cute bukan sexy 😅"] },
    ceksial: { label: "kesialan", desc: "Cek seberapa sial kamu", tiers: ["SIAL BANGET! Mending di rumah aja! 😭", "Lagi apes nih~ 😢", "Lumayan sial 😓", "Sedikit sial 😕", "Gak sial, hoki dong! 🍀"] },
    ceksocmed: { label: "kesocmedan", desc: "Cek tingkat kecanduan sosmed", tiers: ["Kecanduan parah! Detox needed! 📱💀", "Scroll terus tanpa henti~ 📲", "Normal usage 👍", "Cukup sehat nih 🌿", "Digital detox master! 🧘"] },
    cektsundere: { label: "ketsunderean", desc: "Cek tingkat tsundere kamu", tiers: ["BAKA! B-BUKAN BERARTI AKU SUKA! 😤💢", "Hmph! Jangan salah paham ya! 😳", "Y-yah terserah kamu deh... 👉👈", "Agak tsundere dikit~ 😊", "Bukan tsundere, jujur aja kok 💕"] },
    cekwibu: { label: "kewibuan", desc: "Cek seberapa wibu kamu", tiers: ["WIBU SEJATI! Ara ara~ 🎌", "Wibu parah! Kimochi~ 😍", "Lumayan wibu 🌸", "Sedikit wibu 😊", "Bukan wibu, normal! 😎"] },
    cekyandere: { label: "keyanderean", desc: "Cek tingkat yandere kamu", tiers: ["Kamu milikku selamanya~ 🔪💕", "Jangan dekati dia ya... 👁️", "Overprotective sedikit~ 🫂", "Agak posesif 😅", "Normal kok, santai~ 😊"] },
};

const percentHandler = (key: string): Handler => wrap(async (req, res) => {
    const nama = nameOf(req);
    const c = CEK_PERCENT[key];
    const persen = rand(0, 100);
    return ok(res, { nama, cek: c.label, persen, hasil: tierOf(persen, c.tiers), text: `Tingkat ${c.label} ${nama}: ${persen}%\n${tierOf(persen, c.tiers)}` });
});

const ranged = (fn: () => { [k: string]: any }): Handler => wrap(async (req, res) => {
    const nama = nameOf(req);
    return ok(res, { nama, ...fn() });
});

const desc5 = (v: number, th: number[], t: string[]) => { for (let i = 0; i < th.length; i++) if (v >= th[i]) return t[i]; return t[t.length - 1]; };

const PERSONALITIES: [string, string, string][] = [
    ['INTJ', 'The Architect', 'Visioner, strategis, dan independen'], ['INTP', 'The Logician', 'Analitis, inovatif, dan ingin tahu'],
    ['ENTJ', 'The Commander', 'Tegas, ambisius, dan pemimpin alami'], ['ENTP', 'The Debater', 'Cerdas, penasaran, dan suka tantangan'],
    ['INFJ', 'The Advocate', 'Idealis, bijaksana, dan penuh empati'], ['INFP', 'The Mediator', 'Kreatif, idealis, dan setia'],
    ['ENFJ', 'The Protagonist', 'Karismatik, inspiratif, dan peduli'], ['ENFP', 'The Campaigner', 'Antusias, kreatif, dan sosial'],
    ['ISTJ', 'The Logistician', 'Bertanggung jawab, praktis, dan teliti'], ['ISFJ', 'The Defender', 'Setia, suportif, dan reliable'],
    ['ESTJ', 'The Executive', 'Terorganisir, tegas, dan tradisional'], ['ESFJ', 'The Consul', 'Peduli, sosial, dan loyal'],
    ['ISTP', 'The Virtuoso', 'Fleksibel, observan, dan praktis'], ['ISFP', 'The Adventurer', 'Artistik, sensitif, dan spontan'],
    ['ESTP', 'The Entrepreneur', 'Energik, perceptive, dan berani'], ['ESFP', 'The Entertainer', 'Spontan, energik, dan fun']
];

export const cekRoutes: Record<string, Handler> = {
    ...Object.fromEntries(Object.keys(CEK_PERCENT).map(k => [k, percentHandler(k)])),
    cekberat: ranged(() => { const kg = rand(40, 99); return { berat_kg: kg, hasil: desc5(kg, [90, 70, 55, 45], ['Big boy/girl! 💪', 'Berisi dan sehat! 😊', 'Ideal banget! 👍', 'Langsing nih~ 🌸', 'Kurus banget, makan yang banyak! 🍔']) }; }),
    cektinggi: ranged(() => { const cm = rand(150, 199); return { tinggi_cm: cm, hasil: desc5(cm, [190, 175, 165, 155], ['TINGGI BANGET! Model basketball! 🏀', 'Tinggi ideal! 😎', 'Lumayan tinggi 👍', 'Standard kok 🙂', 'Imut dan mungil! 🥺']) }; }),
    cekpintar: ranged(() => { const iq = rand(70, 169); return { iq, hasil: desc5(iq, [150, 130, 110, 90], ['JENIUS! Einstein level! 🧠✨', 'Sangat cerdas! 🎓', 'Di atas rata-rata! 👍', 'Normal, rata-rata 😊', 'Tetap semangat belajar! 📚']) }; }),
    cekumur: ranged(() => { const u = rand(5, 84); return { umur_mental: u, hasil: desc5(u, [60, 40, 20], ['Bijaksana seperti orang tua! 🧓', 'Dewasa dan matang~ 🧑', 'Jiwa muda! 🧒', 'Masih seperti anak kecil~ 👶']) }; }),
    ceksisaumur: ranged(() => { const t = rand(20, 99); return { tahun: t, bulan: rand(0, 11), hari: rand(0, 29), hasil: t > 80 ? 'Panjang umur banget! 🎉' : t > 60 ? 'Lumayan panjang~ ✨' : t > 40 ? 'Cukup lah ya 😊' : 'Jaga kesehatan ya! 🙏' }; }),
    cekkarma: ranged(() => { const p = rand(0, 100); return { persen: p, hasil: desc5(p, [80, 60, 40, 20], ['Karma baik! Surga menantimu~ ✨', 'Cukup baik, terus tingkatkan! 🙏', 'Netral, perbanyak kebaikan~ ⚖️', 'Hati-hati dengan karma buruk! ⚠️', 'Wah perlu banyak tobat nih... 😱']) }; }),
    cekfemboy: ranged(() => { const p = rand(0, 100); return { persen: p, hasil: desc5(p, [90, 70, 50, 30], ['Femboy sejati! 🎀✨', 'Femboy banget~ 💅', 'Ada bakat femboy 😳', 'Sedikit femboy 🤭', 'Bukan femboy sama sekali 😎']) }; }),
    cekkepribadian: ranged(() => { const [tipe, julukan, sifat] = pick(PERSONALITIES); return { tipe, julukan, sifat }; }),
    cekjodoh: wrap(async (req, res) => {
        let a = q(req, 'nama1'), b = q(req, 'nama2');
        if (!a || !b) { const parts = q(req, 'text', 'nama', 'q').split(/[&,]/).map(s => s.trim()).filter(Boolean); a = a || parts[0]; b = b || parts[1]; }
        if (!a || !b) throw bad("Parameter 'nama1' dan 'nama2' wajib diisi. Contoh: ?nama1=Budi&nama2=Ani");
        const p = rand(0, 100);
        return ok(res, { nama1: a, nama2: b, persen: p, hasil: desc5(p, [90, 70, 50, 30], ['Jodoh banget! Langsung nikah aja! 💍', 'Cocok banget! 💕', 'Lumayan cocok~ 😊', 'Hmm, perlu usaha lebih 🤔', 'Mungkin cari yang lain? 😅']) });
    })
};
