/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 */
// Daftar semua router. Key = "<folder>/<filename>" sesuai file JSON di folder /endpoint
import ayaka from './ai/ayaka';
import facebook from './download/facebook';
import tiktok from './download/tiktok';
import brat from './maker/brat';
import blueArchive from './random/blue_archive';
import yts from './search/yts';
import pinterest from './search/pinterest';
import shorturl from './tools/shorturl';

export const routers: Record<string, (req: any, res: any) => any> = {
    'ai/ayaka': ayaka,
    'download/facebook': facebook,
    'download/tiktok': tiktok,
    'maker/brat': brat,
    'random/blue_archive': blueArchive,
    'search/yts': yts,
    'search/pinterest': pinterest,
    'tools/shorturl': shorturl
};
