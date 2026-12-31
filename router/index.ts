/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 */
// Daftar semua router. Key = "<folder>/<filename>" sesuai file JSON di folder /endpoint
import ayaka from './ai/ayaka';
import duckai from './ai/duckai';
import nanobanana from './ai/nanobanana';
import facebook from './download/facebook';
import tiktok from './download/tiktok';
import spotify from './download/spotify';
import aio from './download/aio';
import getdl from './download/getdl';
import mediafire from './tools/mediafire';
import capcut from './download/capcut';
import instagramV2 from './download/instagram_v2';
import bilibili, { bilibiliStream } from './download/bilibili';
import twitter from './download/twitter';
import anichin, { anichinSearch } from './download/anichin';
import melolo, { meloloHome, meloloSearch, meloloStream } from './download/melolo';
import brat from './maker/brat';
import blueArchive from './random/blue_archive';
import yts from './search/yts';
import pinterest from './search/pinterest';
import capcutSearch from './search/capcut';
import tiktokSearch from './search/tiktok';
import ytmusic, { ytmusicAlbum, ytmusicArtist, ytmusicLyrics } from './search/ytmusic';
import shorturl from './tools/shorturl';
import ytcomment from './tools/ytcomment';
import getzip, { getzipDownload } from './tools/getzip';
import amfinder, { amfinderVideo } from './amfinder/preset';
import amSearch from './amfinder/search';
// scrapr (github.com/coflyn/scrapr, MIT)
import { mediaProxy } from './scrapr/_handler';
import { mediaTiktok, mediaInstagram, mediaTwitter, mediaSpotify, mediaApplemusic, mediaSoundcloud, mediaBandcamp, mediaPinterest, mediaThreads, mediaFacebook, mediaDouyin, mediaBilibili, mediaPixiv, mediaRednote, mediaReddit, mediaTerabox } from './download/scrapr';
import { resolverSfile, resolverMediafire, resolverUnshorten, resolverPixeldrain, resolverCatbox, resolverKrakenfiles, resolverGdrive } from './resolver/scrapr';
import { comicAsurascans, comicKomikcast, comicMangabats, comicMangadex, comicManhwaindo } from './comic/scrapr';
import { animeAnimetosho, animeGogoanime, animeNimegami } from './anime/scrapr';

// AyakaSync — pindahan dari github.com/pam873853-source/Scrape
import { animeWaifu, animeNeko, animeHusbu, animeMegumin, animeShinobu, animeWaifu2, animeQuote, animeOtakudesuSearch } from './anime/scrape';
import { funAlay, funHilih, funReverse, funApakah, funBisakah, funKapankah, funBucin, funDare, funTruth, funFakta, funJoke, funPantun, funQuote, funEmot, funDadu, funKoin, funCantikcek, funGantengcek, funCewek, funCowok, funJadian, funJodoh, funKhodam, funRate, funSuit, funZodiak } from './fun/scrape';
import { gameAsahotak, gameCaklontong, gameSiapakahaku, gameSusunkata, gameTebakkata, gameTebaktebakan, gameTebakkimia, gameTebakgambar, gameTebakbendera, gameFamily100, gameMath, gameTebakangka } from './game/scrape';
import { islamicBismillah, islamicIstighfar, islamicTasbih, islamicTahmid, islamicTakbir, islamicTahlil, islamicTahlilan, islamicDzikir, islamicWirid, islamicHadist, islamicAsmaulhusna, islamicDoa, islamicDoaharian, islamicNiatsholat, islamicSurah, islamicRandomayat, islamicJadwalsholat } from './islamic/scrape';
import { infoWaktu, infoTanggal } from './info/scrape';
import { makerBratfoto, makerFakegithub, makerFakenotif, makerFakecall, makerApplemusic, makerFaketiktok, makerIgprofile, makerIqc, makerMeledak } from './maker/scrape';
import { stalkerGithub, stalkerTiktok } from './stalker/scrape';
import { stickerStiker, stickerWm, stickerBrat, stickerBratvid } from './sticker/scrape';
import { searchStickerTelegramPack } from './sticker/telegram-pack';
// AyakaSync — pindahan dari scraping.zip (ai, canvas, cek, search)
import { cekRoutes } from './cek/scrape';
import { canvasRoutes } from './canvas/scrape';
import { fakeytprofileRoutes } from './canvas/fakeytprofile';
import { hatsuRoutes } from './comic/hatsu';
import { instagramStalkRoutes } from './stalker/instagram';
import { aiRoutes } from './ai/scrape';
import { searchRoutes } from './search/scrape';
// AyakaSync — pindahan dari Random.zip (folder random)
import { randomRoutes } from './random/scrape';

// AyakaSync — padanan endpoint plugin BetaBotz-MD2 (semua diproses server Ayaka sendiri)
import { gameExtraRoutes } from './game/extra';
import { newsRoutes } from './news/scrape';
import { randomKataRoutes, wallpaperRoutes } from './random/extra';
import { primbonRoutes } from './primbon/scrape';
import { emojiRoutes } from './emoji/scrape';
import { toolsExtraRoutes } from './tools/extra';
import { islamicExtraRoutes } from './islamic/extra';
import { searchExtraRoutes } from './search/extra';
import { stalkerExtraRoutes } from './stalker/extra';
import { convertRoutes } from './tools/freeconvert';
import { cdnRoutes } from './tools/cdn';
import { reactchRoutes } from './tools/reactch';
import { mailRoutes } from './mail/mail';
import { playchRoutes } from './download/playch';
import { freemakeRoutes } from './download/freemake';
import { dracinRoutes } from './download/dracin';
import { douyinDownloaderRoutes } from './download/douyin-downloader';
import { savetiktokRoutes } from './download/savetiktok-id';
import { pinedramaRoutes } from './download/pinedrama';
import { bmkgRoutes } from './info/bmkg';
import { ucbrowserRoutes } from './download/ucbrowser';
import { seomatorRoutes } from './tools/seomator';
import { web2apkRoutes } from './tools/web2apk';
import { imageRoutes } from './tools/imagetools';
import { ezRoutes } from './image/ezmaker';
// AyakaSync — kategori Berita (berita, cuaca, lirik, kurs, jadwal shalat, bola, brat, dll.)
import { beritaRoutes } from './berita/scrape';
// AyakaSync — Galaxy Arena (PlayFab)
import { galaxyArenaRoutes } from './stalker/galaxy_arena';
import { linktreeRoutes } from './stalker/linktree';
import { tiktokV2Routes } from './stalker/tiktok_v2';
// AyakaSync — MLBB Stalk (protokol game resmi Moonton, scraper zeprhx)
import { mlbbStalkRoutes } from './stalker/mlbb';
// AyakaSync — Google Chrome (permukaan guest resmi Chrome, scraper ayashiiiyo)
import { chromeRoutes } from './chrome/index';
// AyakaSync — iLoveIMG Upscale (AI upscale 2x/4x anonim, scraper ayashiiiyo)
import { iloveimgRoutes } from './tools/iloveimg/index';
// AyakaSync — Ebook BacaGratis (bacagratis.my.id)
import { ebookRoutes } from './search/ebook';
// AyakaSync — Apple Music (iTunes Search/Lookup + LRCLIB), diproses server Ayaka sendiri
import { applemusicRoutes } from './search/applemusic';
// AyakaSync — Wink AI (AI UHD / HD / super resolution), diproses server Ayaka sendiri
import { winkRoutes } from './tools/wink';
// AyakaSync — CapCut (download tanpa watermark, search, detail, stalk kreator), diproses server Ayaka sendiri
import { capcutDownloadRoutes, capcutSearchRoutes, capcutStalkRoutes } from './download/capcut_ayaka';
import { uploaderChalxzRoutes } from './tools/uploader-chalxz';
import { scanlyRoutes } from './tools/scanly';
// AyakaSync — Tools V2 (padanan plugin tools.zip, semua lewat server Ayaka)
import { toolsV2Routes } from './tools/v2';
// AyakaSync — Tools V3 (padanan plugin tools.zip versi Rust, plan FREE / PRO / MAX / ULTIMATE)
import { toolsV3Routes, TOOLS_V3_PLANS } from './tools/v3';
//@@IMPORTS@@

const prefixed = (folder: string, r: Record<string, any>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [`${folder}/${k}`, v]));

// Plan minimal per route (pro = semua plan berbayar, max = Max & Ultimate, ultimate = Ultimate saja)
export const routePlans: Record<string, 'pro' | 'max' | 'ultimate'> = { ...TOOLS_V3_PLANS };
// Versi API lewat path: /api/v2/tools/<nama> -> tools/<nama>-v2, /api/v3/tools/<nama> -> tools/<nama>-v3
// Alias (nama lain untuk endpoint yang sama). Tetap bisa dipanggil, tapi tidak dihitung
// di statistik total endpoint supaya angkanya sama dengan daftar menu Endpoint (folder /endpoint)
export const routeAliases: Record<string, string> = {
    'canvas/ytprofile': 'canvas/fakeytprofile',
    'stalker/ig': 'stalker/instagram',
    'download/savetiktok-id': 'download/savetiktok',
    'download/pinedrama/download': 'download/pinedrama',
    'tools/nsfw-scanner': 'tools/scanly'
};

export const routeVersions: Record<string, string> = {
    ...Object.fromEntries(Object.keys(toolsV2Routes).map(k => ['tools/' + k, '2'])),
    ...Object.fromEntries(Object.keys(toolsV3Routes).map(k => ['tools/' + k, '3'])),
};

export const routers: Record<string, (req: any, res: any) => any> = {
    ...prefixed('cek', cekRoutes),
    ...prefixed('canvas', canvasRoutes),
    ...prefixed('canvas', fakeytprofileRoutes),
    ...prefixed('comic', hatsuRoutes),
    ...prefixed('stalker', instagramStalkRoutes),
    ...prefixed('ai', aiRoutes),
    ...prefixed('search', searchRoutes),
    ...prefixed('random', randomRoutes),
    ...prefixed('game', gameExtraRoutes),
    ...prefixed('news', newsRoutes),
    ...prefixed('random', randomKataRoutes),
    ...prefixed('random', wallpaperRoutes),
    ...prefixed('primbon', primbonRoutes),
    ...prefixed('emoji', emojiRoutes),
    ...prefixed('tools', toolsExtraRoutes),
    ...prefixed('tools', convertRoutes),
    ...prefixed('tools', cdnRoutes),
    ...prefixed('tools', uploaderChalxzRoutes),
    ...prefixed('tools', reactchRoutes),
    ...prefixed('mail', mailRoutes),
    ...prefixed('download', playchRoutes),
    ...prefixed('download', freemakeRoutes),
    ...prefixed('download', dracinRoutes),
    ...prefixed('download', douyinDownloaderRoutes),
    ...prefixed('download', savetiktokRoutes),
    ...prefixed('download', pinedramaRoutes),
    ...prefixed('info', bmkgRoutes),
    ...prefixed('download', ucbrowserRoutes),
    ...prefixed('tools', seomatorRoutes),
    ...prefixed('tools', web2apkRoutes),
    ...prefixed('tools', imageRoutes),
    ...prefixed('image', ezRoutes),
    ...prefixed('islamic', islamicExtraRoutes),
    ...prefixed('search', searchExtraRoutes),
    ...prefixed('stalker', stalkerExtraRoutes),
    ...prefixed('berita', beritaRoutes),
    ...prefixed('stalker', galaxyArenaRoutes),
    ...prefixed('stalker', linktreeRoutes),
    ...prefixed('stalker', tiktokV2Routes),
    ...prefixed('stalker', mlbbStalkRoutes),
    ...prefixed('chrome', chromeRoutes),
    ...prefixed('tools', iloveimgRoutes),
    ...prefixed('search', ebookRoutes),
    ...prefixed('search', applemusicRoutes),
    ...prefixed('tools', winkRoutes),
    ...prefixed('download', capcutDownloadRoutes),
    ...prefixed('search', capcutSearchRoutes),
    ...prefixed('stalker', capcutStalkRoutes),
    ...prefixed('tools', scanlyRoutes),
    ...prefixed('tools', toolsV2Routes),
    ...prefixed('tools', toolsV3Routes),
    //@@SPREADS@@
    'ai/ayaka': ayaka,
    'ai/duckai': duckai,
    'ai/nanobanana': nanobanana,
    'download/facebook': facebook,
    'download/tiktok': tiktok,
    'download/spotify': spotify,
    'download/aio': aio,
    'download/getdl': getdl,
    'download/capcut': capcut,
    'download/instagram-v2': instagramV2,
    'download/bilibili/stream': bilibiliStream,
    'download/bilibili': bilibili,
    'download/twitter': twitter,
    'download/anichin/search': anichinSearch,
    'download/anichin': anichin,
    'download/melolo/home': meloloHome,
    'download/melolo/search': meloloSearch,
    'download/melolo': melolo,
    'download/melolo/stream': meloloStream,
    'maker/brat': brat,
    'random/blue_archive': blueArchive,
    'search/yts': yts,
    'search/pinterest': pinterest,
    'search/capcut': capcutSearch,
    'search/tiktok': tiktokSearch,
    'search/ytmusic': ytmusic,
    'search/ytmusic/album': ytmusicAlbum,
    'search/ytmusic/artist': ytmusicArtist,
    'search/ytmusic/lyrics': ytmusicLyrics,
    'tools/shorturl': shorturl,
    'tools/mediafire': mediafire,
    'tools/ytcomment': ytcomment,
    'tools/getzip': getzip,
    'tools/getzip/download': getzipDownload,
    'amfinder/preset': amfinder,
    'amfinder/preset/video': amfinderVideo,
    'amfinder/search': amSearch,
    'download/proxy': mediaProxy,
    'download/tiktok-v2': mediaTiktok,
    'download/instagram': mediaInstagram,
    'download/twitter-v2': mediaTwitter,
    'download/spotify-v2': mediaSpotify,
    'download/applemusic': mediaApplemusic,
    'download/soundcloud': mediaSoundcloud,
    'download/bandcamp': mediaBandcamp,
    'download/pinterest': mediaPinterest,
    'download/threads': mediaThreads,
    'download/facebook-v2': mediaFacebook,
    'download/douyin': mediaDouyin,
    'download/bilibili-v2': mediaBilibili,
    'download/pixiv': mediaPixiv,
    'download/rednote': mediaRednote,
    'download/reddit': mediaReddit,
    'download/terabox': mediaTerabox,
    'resolver/sfile': resolverSfile,
    'resolver/mediafire': resolverMediafire,
    'resolver/unshorten': resolverUnshorten,
    'resolver/pixeldrain': resolverPixeldrain,
    'resolver/catbox': resolverCatbox,
    'resolver/krakenfiles': resolverKrakenfiles,
    'resolver/gdrive': resolverGdrive,
    'comic/asurascans': comicAsurascans,
    'comic/komikcast': comicKomikcast,
    'comic/mangabats': comicMangabats,
    'comic/mangadex': comicMangadex,
    'comic/manhwaindo': comicManhwaindo,
    'anime/animetosho': animeAnimetosho,
    'anime/gogoanime': animeGogoanime,
    'anime/nimegami': animeNimegami,
    // AyakaSync (Scrape)
    'anime/waifu': animeWaifu,
    'anime/neko': animeNeko,
    'anime/husbu': animeHusbu,
    'anime/megumin': animeMegumin,
    'anime/shinobu': animeShinobu,
    'anime/waifu2': animeWaifu2,
    'anime/quote': animeQuote,
    'anime/otakudesu-search': animeOtakudesuSearch,
    'fun/alay': funAlay,
    'fun/hilih': funHilih,
    'fun/reverse': funReverse,
    'fun/apakah': funApakah,
    'fun/bisakah': funBisakah,
    'fun/kapankah': funKapankah,
    'fun/bucin': funBucin,
    'fun/dare': funDare,
    'fun/truth': funTruth,
    'fun/fakta': funFakta,
    'fun/joke': funJoke,
    'fun/pantun': funPantun,
    'fun/quote': funQuote,
    'fun/emot': funEmot,
    'fun/dadu': funDadu,
    'fun/koin': funKoin,
    'fun/cantikcek': funCantikcek,
    'fun/gantengcek': funGantengcek,
    'fun/cewek': funCewek,
    'fun/cowok': funCowok,
    'fun/jadian': funJadian,
    'fun/jodoh': funJodoh,
    'fun/khodam': funKhodam,
    'fun/rate': funRate,
    'fun/suit': funSuit,
    'fun/zodiak': funZodiak,
    'game/asahotak': gameAsahotak,
    'game/caklontong': gameCaklontong,
    'game/siapakahaku': gameSiapakahaku,
    'game/susunkata': gameSusunkata,
    'game/tebakkata': gameTebakkata,
    'game/tebaktebakan': gameTebaktebakan,
    'game/tebakkimia': gameTebakkimia,
    'game/tebakgambar': gameTebakgambar,
    'game/tebakbendera': gameTebakbendera,
    'game/family100': gameFamily100,
    'game/math': gameMath,
    'game/tebakangka': gameTebakangka,
    'islamic/bismillah': islamicBismillah,
    'islamic/istighfar': islamicIstighfar,
    'islamic/tasbih': islamicTasbih,
    'islamic/tahmid': islamicTahmid,
    'islamic/takbir': islamicTakbir,
    'islamic/tahlil': islamicTahlil,
    'islamic/tahlilan': islamicTahlilan,
    'islamic/dzikir': islamicDzikir,
    'islamic/wirid': islamicWirid,
    'islamic/hadist': islamicHadist,
    'islamic/asmaulhusna': islamicAsmaulhusna,
    'islamic/doa': islamicDoa,
    'islamic/doaharian': islamicDoaharian,
    'islamic/niatsholat': islamicNiatsholat,
    'islamic/surah': islamicSurah,
    'islamic/randomayat': islamicRandomayat,
    'islamic/jadwalsholat': islamicJadwalsholat,
    'info/waktu': infoWaktu,
    'info/tanggal': infoTanggal,
    'maker/bratfoto': makerBratfoto,
    'maker/fakegithub': makerFakegithub,
    'maker/fakenotif': makerFakenotif,
    'maker/fakecall': makerFakecall,
    'maker/applemusic': makerApplemusic,
    'maker/faketiktok': makerFaketiktok,
    'maker/igprofile': makerIgprofile,
    'maker/iqc': makerIqc,
    'maker/meledak': makerMeledak,
    'stalker/github': stalkerGithub,
    'stalker/tiktok': stalkerTiktok,
    'sticker/stiker': stickerStiker,
    'sticker/wm': stickerWm,
    'sticker/brat': stickerBrat,
    'sticker/bratvid': stickerBratvid,
    'sticker/search-sticker-telegram-pack': searchStickerTelegramPack,
};
