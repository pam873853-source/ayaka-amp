/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Comic / Manga Reader - dipindahkan dari folder lib github.com/coflyn/scrapr (MIT)
 * Urutan provider sesuai hasil uji coba 19-12-2026 (yang lolos di depan, sisanya cadangan)
 */
import { scraprRoute } from '../scrapr/_handler';
import asurascans_asurascans from '../scrapr/comic/asurascans';
import komikcast_komikcast from '../scrapr/comic/komikcast';
import mangabats_mangabats from '../scrapr/comic/mangabats';
import mangadex_mangadex from '../scrapr/comic/mangadex';
import manhwaindo_manhwaindo from '../scrapr/comic/manhwaindo';

export const comicAsurascans = scraprRoute({ name: 'Asura Scans', hosts: /asura/i, providers: { asurascans: asurascans_asurascans } });
export const comicKomikcast = scraprRoute({ name: 'Komikcast', hosts: /komikcast/i, providers: { komikcast: komikcast_komikcast } });
export const comicMangabats = scraprRoute({ name: 'MangaBats', hosts: /mangabat/i, providers: { mangabats: mangabats_mangabats } });
export const comicMangadex = scraprRoute({ name: 'MangaDex', hosts: /mangadex\.org/i, providers: { mangadex: mangadex_mangadex } });
export const comicManhwaindo = scraprRoute({ name: 'Manhwaindo', hosts: /manhwaindo/i, providers: { manhwaindo: manhwaindo_manhwaindo } });
