/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Anime Downloader - dipindahkan dari folder lib github.com/coflyn/scrapr (MIT)
 * Urutan provider sesuai hasil uji coba 19-12-2026 (yang lolos di depan, sisanya cadangan)
 */
import { scraprRoute } from '../scrapr/_handler';
import animetosho_animetosho from '../scrapr/anime/animetosho';
import gogoanime_gogoanime from '../scrapr/anime/gogoanime';
import nimegami_nimegami from '../scrapr/anime/nimegami';

export const animeAnimetosho = scraprRoute({ name: 'AnimeTosho', hosts: /animetosho\.org/i, providers: { animetosho: animetosho_animetosho } });
export const animeGogoanime = scraprRoute({ name: 'Gogoanime', hosts: /gogoanime|anitaku|gogotaku/i, providers: { gogoanime: gogoanime_gogoanime } });
export const animeNimegami = scraprRoute({ name: 'Nimegami', hosts: /nimegami/i, providers: { nimegami: nimegami_nimegami } });
