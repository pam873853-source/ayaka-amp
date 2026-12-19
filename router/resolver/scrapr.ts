/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Link Resolver - dipindahkan dari folder lib github.com/coflyn/scrapr (MIT)
 * Urutan provider sesuai hasil uji coba 19-12-2026 (yang lolos di depan, sisanya cadangan)
 */
import { scraprRoute } from '../scrapr/_handler';
import sfile_sfile from '../scrapr/resolver/sfile';
import mediafire_mediafire from '../scrapr/resolver/mediafire';
import unshorten_unshorten from '../scrapr/resolver/unshorten';
import pixeldrain_pixeldrain from '../scrapr/resolver/pixeldrain';
import catbox_catbox from '../scrapr/resolver/catbox';
import krakenfiles_krakenfiles from '../scrapr/resolver/krakenfiles';
import gdrive_gdrive from '../scrapr/resolver/gdrive';

export const resolverSfile = scraprRoute({ name: 'Sfile', hosts: /sfile\.(co|mobi)/i, providers: { sfile: sfile_sfile } });
export const resolverMediafire = scraprRoute({ name: 'MediaFire', hosts: /mediafire\.com/i, providers: { mediafire: mediafire_mediafire } });
export const resolverUnshorten = scraprRoute({ name: 'Unshorten URL', providers: { unshorten: unshorten_unshorten } });
export const resolverPixeldrain = scraprRoute({ name: 'Pixeldrain', hosts: /pixeldrain\./i, providers: { pixeldrain: pixeldrain_pixeldrain } });
export const resolverCatbox = scraprRoute({ name: 'Catbox', hosts: /catbox\.moe/i, providers: { catbox: catbox_catbox } });
export const resolverKrakenfiles = scraprRoute({ name: 'Krakenfiles', hosts: /krakenfiles\.com/i, providers: { krakenfiles: krakenfiles_krakenfiles } });
export const resolverGdrive = scraprRoute({ name: 'Google Drive', hosts: /drive\.google\.com|docs\.google\.com/i, providers: { gdrive: gdrive_gdrive } });
