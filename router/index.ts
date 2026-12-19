/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 */
// Daftar semua router. Key = "<folder>/<filename>" sesuai file JSON di folder /endpoint
import ayaka from './ai/ayaka';
import duckai from './ai/duckai';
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
// scrapr (github.com/coflyn/scrapr, MIT)
import { mediaProxy } from './scrapr/_handler';
import { mediaTiktok, mediaInstagram, mediaTwitter, mediaSpotify, mediaApplemusic, mediaSoundcloud, mediaBandcamp, mediaPinterest, mediaThreads, mediaFacebook, mediaDouyin, mediaBilibili, mediaPixiv, mediaRednote, mediaReddit, mediaTerabox } from './download/scrapr';
import { resolverSfile, resolverMediafire, resolverUnshorten, resolverPixeldrain, resolverCatbox, resolverKrakenfiles, resolverGdrive } from './resolver/scrapr';
import { comicAsurascans, comicKomikcast, comicMangabats, comicMangadex, comicManhwaindo } from './comic/scrapr';
import { animeAnimetosho, animeGogoanime, animeNimegami } from './anime/scrapr';

export const routers: Record<string, (req: any, res: any) => any> = {
    'ai/ayaka': ayaka,
    'ai/duckai': duckai,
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
    'anime/nimegami': animeNimegami
};
