/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Media Downloader - dipindahkan dari folder lib github.com/coflyn/scrapr (MIT)
 * Urutan provider sesuai hasil uji coba 19-12-2026 (yang lolos di depan, sisanya cadangan)
 */
import { scraprRoute } from '../scrapr/_handler';
import tiktok_snaptik from '../scrapr/tiktok/snaptik';
import tiktok_ssstik from '../scrapr/tiktok/ssstik';
import tiktok_tiktokio from '../scrapr/tiktok/tiktokio';
import tiktok_tikdownloader from '../scrapr/tiktok/tikdownloader';
import instagram_direct from '../scrapr/instagram/direct';
import instagram_snapsave from '../scrapr/instagram/snapsave';
import instagram_indown from '../scrapr/instagram/indown';
import twitter_direct from '../scrapr/twitter/direct';
import twitter_savetwt from '../scrapr/twitter/savetwt';
import twitter_tweeload from '../scrapr/twitter/tweeload';
import twitter_tvd from '../scrapr/twitter/tvd';
import spotify_spotmate from '../scrapr/spotify/spotmate';
import spotify_soundloaders from '../scrapr/spotify/soundloaders';
import spotify_spotidown from '../scrapr/spotify/spotidown';
import spotify_spotisaver from '../scrapr/spotify/spotisaver';
import applemusic_aplmate from '../scrapr/applemusic/aplmate';
import soundcloud_direct from '../scrapr/soundcloud/direct';
import soundcloud_klickaud from '../scrapr/soundcloud/klickaud';
import bandcamp_direct from '../scrapr/bandcamp/direct';
import bandcamp_bandcampdownloader from '../scrapr/bandcamp/bandcampdownloader';
import pinterest_direct from '../scrapr/pinterest/direct';
import pinterest_pindown from '../scrapr/pinterest/pindown';
import threads_threadster from '../scrapr/threads/threadster';
import facebook_snapsave from '../scrapr/facebook/snapsave';
import douyin_direct from '../scrapr/douyin/direct';
import bilibili_direct from '../scrapr/bilibili/direct';
import pixiv_ajax from '../scrapr/pixiv/ajax';
import rednote_direct from '../scrapr/rednote/direct';
import reddit_rapidsave from '../scrapr/reddit/rapidsave';
import terabox_sechno from '../scrapr/terabox/sechno';
import terabox_direct from '../scrapr/terabox/direct';

export const mediaTiktok = scraprRoute({ name: 'TikTok', hosts: /tiktok\.com|tt\.site/i, providers: { snaptik: tiktok_snaptik, ssstik: tiktok_ssstik, tiktokio: tiktok_tiktokio, tikdownloader: tiktok_tikdownloader } });
export const mediaInstagram = scraprRoute({ name: 'Instagram', hosts: /instagram\.com/i, providers: { direct: instagram_direct, snapsave: instagram_snapsave, indown: instagram_indown } });
export const mediaTwitter = scraprRoute({ name: 'Twitter / X', hosts: /(twitter|x)\.com/i, providers: { direct: twitter_direct, savetwt: twitter_savetwt, tweeload: twitter_tweeload, tvd: twitter_tvd } });
export const mediaSpotify = scraprRoute({ name: 'Spotify', hosts: /spotify\.com|spotify\.link/i, providers: { spotmate: spotify_spotmate, soundloaders: spotify_soundloaders, spotidown: spotify_spotidown, spotisaver: spotify_spotisaver } });
export const mediaApplemusic = scraprRoute({ name: 'Apple Music', hosts: /music\.apple\.com/i, providers: { aplmate: applemusic_aplmate } });
export const mediaSoundcloud = scraprRoute({ name: 'SoundCloud', hosts: /soundcloud\.com/i, providers: { direct: soundcloud_direct, klickaud: soundcloud_klickaud } });
export const mediaBandcamp = scraprRoute({ name: 'Bandcamp', hosts: /bandcamp\.com/i, providers: { direct: bandcamp_direct, bandcampdownloader: bandcamp_bandcampdownloader } });
export const mediaPinterest = scraprRoute({ name: 'Pinterest', hosts: /pinterest\.|pin\.it/i, providers: { direct: pinterest_direct, pindown: pinterest_pindown } });
export const mediaThreads = scraprRoute({ name: 'Threads', hosts: /threads\.(net|com)/i, providers: { threadster: threads_threadster } });
export const mediaFacebook = scraprRoute({ name: 'Facebook', hosts: /facebook\.com|fb\.watch|fb\.com/i, providers: { snapsave: facebook_snapsave } });
export const mediaDouyin = scraprRoute({ name: 'Douyin', hosts: /douyin\.com/i, providers: { direct: douyin_direct } });
export const mediaBilibili = scraprRoute({ name: 'Bilibili', hosts: /bilibili\.(com|tv)|b23\.tv/i, providers: { direct: bilibili_direct } });
export const mediaPixiv = scraprRoute({ name: 'Pixiv', hosts: /pixiv\.net/i, providers: { ajax: pixiv_ajax } });
export const mediaRednote = scraprRoute({ name: 'RedNote', hosts: /rednote\.com|xiaohongshu\.com|xhslink\.com/i, providers: { direct: rednote_direct } });
export const mediaReddit = scraprRoute({ name: 'Reddit', hosts: /reddit\.com|redd\.it/i, providers: { rapidsave: reddit_rapidsave } });
export const mediaTerabox = scraprRoute({ name: 'TeraBox', hosts: /terabox|1024tera|teraboxapp|4funbox|mirrobox|nephobox|freeterabox/i, providers: { terabox: terabox_direct, sechno: terabox_sechno } });
