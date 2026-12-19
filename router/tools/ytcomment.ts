/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * YouTube Comments
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Mengambil 20 Komentar Dari YouTube Video
 */
import { Innertube } from 'youtubei.js';
import { Request, Response } from '../_types';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

export function extractVideoId(input: string): string | null {
    if (!input) return null;
    input = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
    const m = input.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|&v=)([^#&?]*).*/);
    return m && m[2].length === 11 ? m[2] : null;
}

let ytClient: Promise<Innertube> | null = null;
const getClient = () => (ytClient ||= Innertube.create({ lang: 'id', location: 'ID', retrieve_player: false }).catch(e => { ytClient = null; throw e; }));

// Sumber utama: youtubei.js (Innertube)
async function viaInnertube(videoId: string) {
    const yt = await getClient();
    const data: any = await yt.getComments(videoId);
    const comments = (data.contents || []).map((t: any) => {
        const c = t.comment;
        if (!c) return null;
        return {
            comment_id: c.comment_id,
            author: {
                name: c.author?.name?.toString() || '',
                channel_id: c.author?.id || '',
                avatar_url: c.author?.thumbnails?.[0]?.url || ''
            },
            content: c.content?.toString() || '',
            published_time: (c.published_time ?? c.published)?.toString() || '',
            like_count: (c.like_count ?? c.vote_count)?.toString() || '0',
            reply_count: Number(c.reply_count) || 0
        };
    }).filter(Boolean);
    return { comments, has_continuation: !!data.has_continuation };
}

// Cadangan: langsung ke API internal YouTube (youtubei/v1/next)
async function ytNext(body: any) {
    const r = await fetch('https://www.youtube.com/youtubei/v1/next?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA, Origin: 'https://www.youtube.com' },
        body: JSON.stringify({ context: { client: { hl: 'id', gl: 'ID', clientName: 'WEB', clientVersion: '2.20241201.00.00' } }, ...body }),
        signal: AbortSignal.timeout(20000)
    });
    if (!r.ok) throw new Error(`YouTube HTTP ${r.status}`);
    return r.json();
}

function findToken(obj: any): string | null {
    // cari continuation di itemSectionRenderer "comment-item-section"
    const stack = [obj];
    while (stack.length) {
        const o = stack.pop();
        if (!o || typeof o !== 'object') continue;
        if (o.itemSectionRenderer?.sectionIdentifier === 'comment-item-section') {
            const tok = JSON.stringify(o.itemSectionRenderer).match(/"token":"([^"]+)"/);
            if (tok) return tok[1];
        }
        for (const v of Object.values(o)) if (v && typeof v === 'object') stack.push(v);
    }
    return null;
}

async function viaDirect(videoId: string) {
    const first = await ytNext({ videoId });
    const token = findToken(first);
    if (!token) throw new Error('Komentar dinonaktifkan atau video tidak ditemukan');
    const page: any = await ytNext({ continuation: token });
    const muts = page?.frameworkUpdates?.entityBatchUpdate?.mutations || [];
    const comments = muts.map((m: any) => m?.payload?.commentEntityPayload).filter(Boolean).map((p: any) => ({
        comment_id: p.properties?.commentId || '',
        author: {
            name: p.author?.displayName || '',
            channel_id: p.author?.channelId || '',
            avatar_url: p.author?.avatarThumbnailUrl || ''
        },
        content: p.properties?.content?.content || '',
        published_time: p.properties?.publishedTime || '',
        like_count: p.toolbar?.likeCountNotliked?.trim() || '0',
        reply_count: Number(p.toolbar?.replyCount) || 0
    }));
    if (!comments.length) throw new Error('Komentar tidak ditemukan');
    return { comments, has_continuation: /"continuationCommand"/.test(JSON.stringify(page.onResponseReceivedEndpoints || [])) };
}

// GET /api/v1/tools/ytcomment?url=<link / video id youtube>
export default async function ytcomment(req: Request, res: Response) {
    const input = String(req.query.url || req.query.id || req.body?.url || req.body?.id || '').trim();
    if (!input) return fail(res, 400, "Parameter 'url' diperlukan (link atau video ID YouTube).");
    const videoId = extractVideoId(input);
    if (!videoId) return fail(res, 400, 'Video ID tidak valid atau format URL salah.');
    const errors: string[] = [];
    for (const [name, fn] of [['innertube', viaInnertube], ['direct', viaDirect]] as const) {
        try {
            const r = await fn(videoId);
            return res.json({
                status: true,
                message: `Berhasil mengambil ${r.comments.length} komentar`,
                result: {
                    video_id: videoId,
                    url: `https://www.youtube.com/watch?v=${videoId}`,
                    method: name,
                    total_fetched: r.comments.length,
                    has_continuation: r.has_continuation,
                    comments: r.comments,
                    timestamp: new Date().toISOString()
                }
            });
        } catch (e: any) {
            errors.push(`${name}: ${e?.name === 'TimeoutError' ? 'timeout' : (e?.message || String(e))}`);
        }
    }
    return fail(res, 502, 'Gagal mengambil komentar: ' + errors.join(' | '));
}
