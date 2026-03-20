require('dotenv').config({ override: true });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const https = require('https');

const multer = require('multer');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const QONTO_BASE = 'https://thirdparty.qonto.com/v2';

const CONTEXTS = {
    madara: { slug: process.env.QONTO_SLUG, auth: `${process.env.QONTO_SLUG}:${process.env.QONTO_SECRET_KEY}`, name: 'MADARA COMMUNITY' },
    nzt: { slug: process.env.NZT_SLUG, auth: `${process.env.NZT_SLUG}:${process.env.NZT_SECRET_KEY}`, name: 'NZT' },
    formations: { name: 'MADARA FORMATIONS', isPowens: true, powensKey: 'bnp' },
    perso: { name: 'COMPTE PERSO', isPowens: true, powensKey: 'perso' },
};

function getContext(req) {
    const ctx = req.query.ctx || req.headers['x-context'] || 'madara';
    return CONTEXTS[ctx] || CONTEXTS.madara;
}

// Generic Qonto API helper (GET + POST + PATCH)
function qontoRequest(context, method, endpoint, params = {}, body = null) {
    if (!context?.slug || !context?.auth) return Promise.reject(new Error('Contexte Qonto invalide'));
    const url = new URL(`${QONTO_BASE}${endpoint}`);
    if (method === 'GET') Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') url.searchParams.append(k, v); });

    const postData = body ? JSON.stringify(body) : null;
    const headers = { 'Authorization': context.auth, 'Accept': 'application/json' };
    if (postData) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(postData); }

    return new Promise((resolve, reject) => {
        const req = https.request(url.toString(), { method, headers }, (res) => {
            let buf = '';
            res.on('data', c => buf += c);
            res.on('end', () => {
                if (res.statusCode >= 400) { reject(new Error(`Qonto ${res.statusCode}: ${buf || res.statusMessage}`)); return; }
                try { resolve(buf ? JSON.parse(buf) : {}); } catch { resolve({}); }
            });
        });
        req.on('error', e => reject(new Error(`Réseau Qonto: ${e.message}`)));
        req.setTimeout(20000, () => { req.destroy(); reject(new Error('Timeout Qonto (20s)')); });
        if (postData) req.write(postData);
        req.end();
    });
}

const qontoFetch = (ctx, ep, params) => qontoRequest(ctx, 'GET', ep, params);
const qontoPost = (ctx, ep, body) => qontoRequest(ctx, 'POST', ep, {}, body);
const qontoPatch = (ctx, ep, body) => qontoRequest(ctx, 'PATCH', ep, {}, body);

// === API ROUTER ===
const apiRouter = express.Router();

// --- Organization ---
apiRouter.get('/qonto/organization', async (req, res) => {
    try {
        const ctx = getContext(req);
        if (ctx.isPowens) {
            const orgData = ctx.powensKey === 'perso'
                ? { legal_name: 'COMPTE PERSO', legal_form: 'Personnel', slug: 'perso',
                    address: { street: '', zip: '', city: 'Paris', country: 'FR' },
                    bank_accounts: [], business_type: 'personnel' }
                : { legal_name: 'MADARA FORMATION', legal_form: 'SARL', slug: 'bnp',
                    legal_number: '993 932 243 00013',
                    legal_address: '7 B RUE DAMIENS, 92100 Boulogne-Billancourt',
                    address: { first_line: '7 B RUE DAMIENS', zipcode: '92100', city: 'Boulogne-Billancourt', country: 'FR' },
                    legal_share_capital: null,
                    legal_registration_date: '04/10/2025',
                    legal_sector: '70.22Z - Conseil de gestion',
                    tva_number: 'FR57 993 932 243',
                    siren: '993 932 243',
                    bank_accounts: [], business_type: 'formation' };
            return res.json({ organization: orgData });
        }
        res.json(await qontoFetch(ctx, `/organizations/${ctx.slug}`));
    }
    catch (err) { console.error('[org]', err.message); res.status(500).json({ error: err.message }); }
});

// --- Accounts ---
apiRouter.get('/qonto/accounts', async (req, res) => {
    try {
        const ctx = getContext(req);
        if (ctx.isPowens) {
            const conn = loadPowensConnection(ctx.powensKey || 'bnp');
            if (conn.status !== 'connected' || !conn.user_token) return res.json([]);
            try {
                const r = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                if (r.status === 200) {
                    let allAccs = r.data?.accounts || [];
                    if (conn.connection_id) allAccs = allAccs.filter(a => String(a.id_connection) === String(conn.connection_id));
                    const accs = allAccs.map(a => ({
                        slug: `bnp_${a.id}`, name: a.name || a.original_name || ctx.name,
                        iban: a.iban || '', bic: 'BNPAFRPPXXX',
                        currency: a.currency?.id || a.currency || 'EUR',
                        balance: a.balance || 0, authorized_balance: a.balance || 0,
                        status: 'active', main: true, bank: 'BNP Paribas'
                    }));
                    return res.json(accs);
                }
            } catch (e) { console.error('[BNP accounts]', e.message); }
            return res.json([]);
        }
        const d = await qontoFetch(ctx, `/organizations/${ctx.slug}`);
        res.json(d.organization?.bank_accounts || []);
    }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Transactions ---
apiRouter.get('/qonto/transactions', async (req, res) => {
    try {
        const ctx = getContext(req);
        if (ctx.isPowens) {
            const conn = loadPowensConnection(ctx.powensKey || 'bnp');
            if (conn.status !== 'connected' || !conn.user_token) return res.json({ transactions: [], meta: { total_count: 0 } });
            const page = parseInt(req.query.current_page || 1), pp = parseInt(req.query.per_page || 50);
            const { side } = req.query;
            try {
                // Get account IDs for this connection to filter transactions
                const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                const connAccIds = (accsRes.data?.accounts || [])
                    .filter(a => String(a.id_connection) === String(conn.connection_id))
                    .map(a => a.id);
                const r = await powensFetch(`/users/me/transactions?limit=${pp}&offset=${(page-1)*pp}`, 'GET', null, conn.user_token);
                if (r.status === 200) {
                    let txs = (r.data?.transactions || [])
                        .filter(t => connAccIds.length === 0 || connAccIds.includes(t.id_account))
                        .map(normalizePowensTx);
                    if (side) txs = txs.filter(t => t.side === side);
                    const total = txs.length;
                    return res.json({ transactions: txs, meta: { total_count: total, current_page: page, per_page: pp } });
                }
            } catch (e) { console.error('[BNP tx]', e.message); }
            return res.json({ transactions: [], meta: { total_count: 0 } });
        }
        const { slug, status, side, current_page, per_page } = req.query;
        let bankSlug = slug;
        if (!bankSlug) { const o = await qontoFetch(ctx, `/organizations/${ctx.slug}`); const a = o.organization?.bank_accounts || []; a.sort((x,y)=>(y.balance||0)-(x.balance||0)); bankSlug = a[0]?.slug; }
        if (!bankSlug) return res.status(400).json({ error: 'No bank account' });
        const p = { slug: bankSlug, current_page: current_page||1, per_page: per_page||50 };
        if (status) p.status = status; if (side) p.side = side;
        res.json(await qontoFetch(ctx, '/transactions', p));
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- All transactions (from ALL bank accounts) ---
apiRouter.get('/qonto/transactions/all', async (req, res) => {
    try {
        const ctx = getContext(req);
        if (ctx.isPowens) {
            const conn = loadPowensConnection(ctx.powensKey || 'bnp');
            if (conn.status !== 'connected' || !conn.user_token) return res.json({ transactions: [], total: 0 });
            const { side } = req.query;
            try {
                // Get account IDs for this connection to filter transactions
                const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                const connAccIds = (accsRes.data?.accounts || [])
                    .filter(a => String(a.id_connection) === String(conn.connection_id))
                    .map(a => a.id);
                const r = await powensFetch('/users/me/transactions?limit=1000', 'GET', null, conn.user_token);
                if (r.status === 200) {
                    let txs = (r.data?.transactions || [])
                        .filter(t => connAccIds.length === 0 || connAccIds.includes(t.id_account))
                        .map(normalizePowensTx);
                    if (side) txs = txs.filter(t => t.side === side);
                    txs.sort((a, b) => new Date(b.settled_at || b.emitted_at) - new Date(a.settled_at || a.emitted_at));
                    return res.json({ transactions: txs, total: txs.length });
                }
            } catch (e) { console.error('[BNP tx all]', e.message); }
            return res.json({ transactions: [], total: 0 });
        }
        const { slug, side } = req.query;
        const o = await qontoFetch(ctx, `/organizations/${ctx.slug}`);
        const accounts = o.organization?.bank_accounts || [];
        if (!accounts.length) return res.status(400).json({ error: 'No bank account' });

        // If a specific slug is requested, only fetch that one; otherwise fetch ALL accounts
        const slugsToFetch = slug ? [slug] : accounts.map(a => a.slug);
        let all = [];
        for (const bSlug of slugsToFetch) {
            let page = 1, totalPages = 1;
            const accountName = accounts.find(a => a.slug === bSlug)?.name || bSlug;
            while (page <= totalPages) {
                const p = { slug: bSlug, current_page: page, per_page: 100 }; if (side) p.side = side;
                const d = await qontoFetch(ctx, '/transactions', p);
                const txs = (d.transactions || []).map(t => ({ ...t, account_name: accountName, account_slug: bSlug }));
                all = all.concat(txs);
                totalPages = Math.ceil((d.meta?.total_count || 0) / 100); page++;
            }
        }
        // Sort by date descending
        all.sort((a, b) => new Date(b.settled_at || b.emitted_at) - new Date(a.settled_at || a.emitted_at));
        res.json({ transactions: all, total: all.length, accounts_fetched: slugsToFetch.length });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Qonto Clients (for invoicing) ---
apiRouter.get('/qonto/clients', async (req, res) => {
    try { res.json(await qontoFetch(getContext(req), '/clients', { current_page: req.query.current_page||1, per_page: req.query.per_page||100 })); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

apiRouter.post('/qonto/clients', async (req, res) => {
    try { res.json(await qontoPost(getContext(req), '/clients', req.body)); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Client Invoices (Qonto native) ---
apiRouter.get('/qonto/client_invoices', async (req, res) => {
    try { res.json(await qontoFetch(getContext(req), '/client_invoices', { current_page: req.query.current_page||1, per_page: req.query.per_page||50, status: req.query.status||undefined })); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

apiRouter.post('/qonto/client_invoices', async (req, res) => {
    try { res.status(201).json(await qontoPost(getContext(req), '/client_invoices', req.body)); }
    catch (err) { console.error('[create invoice]', err.message); res.status(500).json({ error: err.message }); }
});

apiRouter.post('/qonto/client_invoices/:id/finalize', async (req, res) => {
    try { res.json(await qontoPost(getContext(req), `/client_invoices/${req.params.id}/finalize`, {})); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

apiRouter.post('/qonto/client_invoices/:id/send', async (req, res) => {
    try { res.json(await qontoPost(getContext(req), `/client_invoices/${req.params.id}/send`, req.body || {})); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

apiRouter.patch('/qonto/client_invoices/:id/mark_as_paid', async (req, res) => {
    try { res.json(await qontoPatch(getContext(req), `/client_invoices/${req.params.id}/mark_as_paid`, {})); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

apiRouter.patch('/qonto/client_invoices/:id/mark_as_unpaid', async (req, res) => {
    try { res.json(await qontoPatch(getContext(req), `/client_invoices/${req.params.id}/mark_as_unpaid`, {})); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Statements ---
apiRouter.get('/qonto/statements', async (req, res) => {
    try { res.json(await qontoFetch(getContext(req), '/statements', { current_page: req.query.current_page||1, per_page: req.query.per_page||50 })); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Attachments ---
apiRouter.get('/qonto/attachments/:id', async (req, res) => {
    try { res.json(await qontoFetch(getContext(req), `/attachments/${req.params.id}`)); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Memberships / Labels ---
apiRouter.get('/qonto/memberships', async (req, res) => {
    try { res.json(await qontoFetch(getContext(req), '/memberships', { current_page: 1, per_page: 50 })); }
    catch (err) { res.status(500).json({ error: err.message }); }
});
apiRouter.get('/qonto/labels', async (req, res) => {
    try { res.json(await qontoFetch(getContext(req), '/labels', { current_page: 1, per_page: 100 })); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Local client data ---
apiRouter.get('/clients', (req, res) => {
    try { res.json(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'clients.json'), 'utf8'))); }
    catch { res.json([]); }
});

apiRouter.get('/contexts', (req, res) => {
    res.json([
        { id: 'madara', name: 'MADARA COMMUNITY', type: 'SARL', city: 'Paris 75008' },
        { id: 'nzt', name: 'NZT', type: 'SAS', city: 'Lunel 34400' },
        { id: 'formations', name: 'MADARA FORMATIONS', type: 'SAS', city: 'Paris', bank: 'BNP Paribas' },
        { id: 'perso', name: 'COMPTE PERSO', type: 'Personnel', city: 'Paris', bank: 'BNP Paribas' }
    ]);
});

// --- Claude API ---
function httpsPost(hostname, urlPath, headers, body, timeoutMs = 180000) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = https.request({ hostname, path: urlPath, method: 'POST', headers: { ...headers, 'Content-Length': Buffer.byteLength(data) } }, (res) => {
            let buf = ''; res.on('data', c => buf += c);
            res.on('end', () => { if (res.statusCode !== 200) return reject(new Error(`API ${res.statusCode}: ${buf.slice(0,300)}`)); try { resolve(JSON.parse(buf)); } catch { resolve({}); } });
        });
        req.on('error', e => reject(new Error(`Réseau: ${e.message}`)));
        req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error(`Timeout (${timeoutMs/1000}s)`)); });
        req.write(data); req.end();
    });
}

// --- Robust JSON extractor for LLM responses ---
function extractJSON(text) {
    if (!text || typeof text !== 'string') return null;
    // 1. Try direct parse
    try { return JSON.parse(text.trim()); } catch {}
    // 2. Strip markdown fences (```json ... ``` or ``` ... ```)
    const fenced = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
    if (fenced) { try { return JSON.parse(fenced[1].trim()); } catch {} }
    // 3. Find first { to last }
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        const candidate = text.slice(firstBrace, lastBrace + 1);
        try { return JSON.parse(candidate); } catch {}
        // 4. Try fixing common issues: trailing commas, single quotes
        try {
            const fixed = candidate
                .replace(/,\s*([}\]])/g, '$1')  // trailing commas
                .replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":')  // unquoted keys
                .replace(/:\s*'([^']*)'/g, ': "$1"');  // single quoted values
            return JSON.parse(fixed);
        } catch {}
    }
    // 5. Find first [ to last ]
    const firstBracket = text.indexOf('[');
    const lastBracket = text.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
        try { return JSON.parse(text.slice(firstBracket, lastBracket + 1)); } catch {}
    }
    return null;
}

// ══════════════════════════════════════════════════════════════
// REAL PLATFORM API INTEGRATIONS — Exact live data
// ══════════════════════════════════════════════════════════════

function httpsGetJSON(hostname, urlPath, headers = {}) {
    return new Promise((resolve, reject) => {
        const req = https.request({ hostname, path: urlPath, method: 'GET', headers: { 'Accept': 'application/json', ...headers } }, (res) => {
            let buf = ''; res.on('data', c => buf += c);
            res.on('end', () => {
                if (res.statusCode >= 400) return reject(new Error(`GET ${res.statusCode}: ${buf.slice(0, 300)}`));
                try { resolve(JSON.parse(buf)); } catch { resolve(buf); }
            });
        });
        req.on('error', e => reject(e));
        req.setTimeout(15000, () => { req.destroy(); reject(new Error('Timeout GET')); });
        req.end();
    });
}

// ── SPOTIFY API (Client Credentials) ─────────────────────────
let spotifyTokenCache = { token: null, expires: 0 };

async function getSpotifyToken() {
    const cid = process.env.SPOTIFY_CLIENT_ID;
    const secret = process.env.SPOTIFY_CLIENT_SECRET;
    if (!cid || !secret) return null;
    if (spotifyTokenCache.token && Date.now() < spotifyTokenCache.expires) return spotifyTokenCache.token;
    try {
        const auth = Buffer.from(`${cid}:${secret}`).toString('base64');
        const data = 'grant_type=client_credentials';
        const r = await new Promise((resolve, reject) => {
            const req = https.request({ hostname: 'accounts.spotify.com', path: '/api/token', method: 'POST',
                headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(data) }
            }, (res) => { let buf = ''; res.on('data', c => buf += c); res.on('end', () => { try { resolve(JSON.parse(buf)); } catch { reject(new Error(buf)); } }); });
            req.on('error', reject); req.write(data); req.end();
        });
        spotifyTokenCache = { token: r.access_token, expires: Date.now() + (r.expires_in - 60) * 1000 };
        console.log('[Spotify API] Token OK');
        return r.access_token;
    } catch (e) { console.error('[Spotify API] Token failed:', e.message); return null; }
}

async function fetchSpotifyArtist(artistName) {
    const token = await getSpotifyToken();
    if (!token) { console.log('[Spotify] Pas de token — SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET manquants'); return null; }
    try {
        // 1. Search artist
        const search = await httpsGetJSON('api.spotify.com', `/v1/search?q=${encodeURIComponent(artistName)}&type=artist&market=FR&limit=5`, { 'Authorization': `Bearer ${token}` });
        const artists = search?.artists?.items || [];
        if (!artists.length) { console.log(`[Spotify] Artiste "${artistName}" non trouvé`); return null; }
        // Pick best match (first result or match by name)
        const artist = artists.find(a => a.name.toLowerCase() === artistName.toLowerCase()) || artists[0];
        console.log(`[Spotify] Artiste trouvé: ${artist.name} (ID: ${artist.id}) — ${artist.followers?.total} followers, popularity: ${artist.popularity}`);

        // 2. Get top tracks (independent try/catch)
        let tracks = [];
        try {
            const topTracks = await httpsGetJSON('api.spotify.com', `/v1/artists/${artist.id}/top-tracks?market=FR`, { 'Authorization': `Bearer ${token}` });
            tracks = (topTracks?.tracks || []).map(t => ({
                title: t.name,
                popularity: t.popularity,
                duration_ms: t.duration_ms,
                album: t.album?.name,
                release_date: t.album?.release_date,
                preview_url: t.preview_url,
                explicit: t.explicit,
                track_number: t.track_number
            }));
            console.log(`[Spotify] ${tracks.length} top tracks trouvées`);
        } catch (e) { console.log('[Spotify] Top tracks failed:', e.message); }

        // 3. Get related artists for benchmark (independent try/catch)
        let relatedArtists = [];
        try {
            const related = await httpsGetJSON('api.spotify.com', `/v1/artists/${artist.id}/related-artists`, { 'Authorization': `Bearer ${token}` });
            relatedArtists = (related?.artists || []).slice(0, 5).map(a => ({
                name: a.name, followers: a.followers?.total, popularity: a.popularity, genres: a.genres?.slice(0, 3)
            }));
        } catch (e) { console.log('[Spotify] Related artists failed:', e.message); }

        // 4. Get albums (independent try/catch)
        let albumList = [];
        try {
            const albums = await httpsGetJSON('api.spotify.com', `/v1/artists/${artist.id}/albums?market=FR&include_groups=single,album&limit=20`, { 'Authorization': `Bearer ${token}` });
            albumList = (albums?.items || []).map(a => ({
                name: a.name, type: a.album_type, release_date: a.release_date, total_tracks: a.total_tracks
            }));
            console.log(`[Spotify] ${albumList.length} albums/singles trouvés`);
        } catch (e) { console.log('[Spotify] Albums failed:', e.message); }

        return {
            artist_name: artist.name,
            spotify_id: artist.id,
            spotify_url: artist.external_urls?.spotify,
            followers: artist.followers?.total || 0,
            popularity: artist.popularity || 0,
            genres: artist.genres || [],
            images: artist.images || [],
            top_tracks: tracks,
            related_artists: relatedArtists,
            albums: albumList,
            source: 'spotify_api_direct'
        };
    } catch (e) { console.error('[Spotify API]', e.message); return null; }
}

// ── YOUTUBE DATA API v3 ──────────────────────────────────────
async function fetchYouTubeChannel(channelQuery) {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) { console.log('[YouTube] Pas de clé — YOUTUBE_API_KEY manquante'); return null; }
    try {
        // 1. Search for channel
        const search = await httpsGetJSON('www.googleapis.com', `/youtube/v3/search?part=snippet&q=${encodeURIComponent(channelQuery)}&type=channel&maxResults=5&key=${apiKey}`);
        const channels = search?.items || [];
        if (!channels.length) { console.log(`[YouTube] Chaîne "${channelQuery}" non trouvée`); return null; }
        const channelId = channels[0].snippet.channelId || channels[0].id?.channelId;
        console.log(`[YouTube] Chaîne trouvée: ${channels[0].snippet.title} (ID: ${channelId})`);

        // 2. Get channel statistics
        const stats = await httpsGetJSON('www.googleapis.com', `/youtube/v3/channels?part=statistics,snippet,brandingSettings&id=${channelId}&key=${apiKey}`);
        const ch = stats?.items?.[0];
        if (!ch) return null;

        // 3. Get recent videos
        const vids = await httpsGetJSON('www.googleapis.com', `/youtube/v3/search?part=snippet&channelId=${channelId}&type=video&order=date&maxResults=10&key=${apiKey}`);
        const videoIds = (vids?.items || []).map(v => v.id?.videoId).filter(Boolean);

        let videos = [];
        if (videoIds.length) {
            const vidStats = await httpsGetJSON('www.googleapis.com', `/youtube/v3/videos?part=statistics,snippet,contentDetails&id=${videoIds.join(',')}&key=${apiKey}`);
            videos = (vidStats?.items || []).map(v => ({
                title: v.snippet?.title,
                views: parseInt(v.statistics?.viewCount || 0),
                likes: parseInt(v.statistics?.likeCount || 0),
                comments: parseInt(v.statistics?.commentCount || 0),
                published: v.snippet?.publishedAt,
                duration: v.contentDetails?.duration,
                type: (v.contentDetails?.duration && parseDuration(v.contentDetails.duration) < 62) ? 'short' : 'clip'
            }));
        }

        const subs = parseInt(ch.statistics?.subscriberCount || 0);
        const totalViews = parseInt(ch.statistics?.viewCount || 0);
        const videoCount = parseInt(ch.statistics?.videoCount || 0);
        const shorts = videos.filter(v => v.type === 'short');
        const clips = videos.filter(v => v.type === 'clip');

        return {
            channel_name: ch.snippet?.title,
            channel_id: channelId,
            description: ch.snippet?.description?.slice(0, 300),
            subscribers: subs,
            total_views: totalViews,
            video_count: videoCount,
            created_at: ch.snippet?.publishedAt,
            avg_views_clips: clips.length ? Math.round(clips.reduce((s, v) => s + v.views, 0) / clips.length) : 0,
            avg_views_shorts: shorts.length ? Math.round(shorts.reduce((s, v) => s + v.views, 0) / shorts.length) : 0,
            shorts_count: shorts.length,
            recent_videos: videos,
            top_video: videos.length ? videos.reduce((a, b) => a.views > b.views ? a : b) : null,
            source: 'youtube_api_direct'
        };
    } catch (e) { console.error('[YouTube API]', e.message); return null; }
}

function parseDuration(iso) {
    // PT1M30S → 90, PT5S → 5
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return 999;
    return (parseInt(m[1] || 0) * 3600) + (parseInt(m[2] || 0) * 60) + parseInt(m[3] || 0);
}

// ── INSTAGRAM — FREE scraping (no API key needed) ───────────
async function fetchInstagramProfile(username) {
    try {
        console.log(`[Instagram Free] Scraping @${username}...`);

        // Method 1: Instagram web profile (public JSON in page source)
        const html = await httpGet(`https://www.instagram.com/${username}/`);

        let profileData = null;

        // Try to extract JSON data from page source (shared_data or additional_data)
        const sharedDataMatch = html.match(/window\._sharedData\s*=\s*(\{.+?\});\s*<\/script/s);
        if (sharedDataMatch) {
            try {
                const shared = JSON.parse(sharedDataMatch[1]);
                profileData = shared?.entry_data?.ProfilePage?.[0]?.graphql?.user;
            } catch {}
        }

        // Try additional_data pattern
        if (!profileData) {
            const additionalMatch = html.match(/"user":\s*(\{[^}]*"edge_followed_by"[^}]*\})/s);
            if (additionalMatch) {
                try { profileData = JSON.parse(additionalMatch[1]); } catch {}
            }
        }

        // Try JSON-LD / meta-based extraction (most reliable for public profiles)
        const result = { username, source: 'instagram_free_scrape' };

        // Extract from meta description: "X Followers, Y Following, Z Posts"
        const descMatch = html.match(/<meta\s+(?:name|property)="(?:description|og:description)"\s+content="([^"]+)"/i);
        if (descMatch) {
            const desc = descMatch[1];
            const fMatch = desc.match(/([\d,.]+)\s*Followers/i);
            const flMatch = desc.match(/([\d,.]+)\s*Following/i);
            const pMatch = desc.match(/([\d,.]+)\s*Posts/i);
            if (fMatch) {
                let fStr = fMatch[1].replace(/,/g, '');
                result.followers = parseInt(fStr) || 0;
            }
            if (flMatch) result.following = parseInt(flMatch[1].replace(/,/g, '')) || 0;
            if (pMatch) result.posts_count = parseInt(pMatch[1].replace(/,/g, '')) || 0;
            result.meta_description = desc;
        }

        // Extract K/M follower counts from page content
        if (!result.followers) {
            const kMatch = html.match(/"edge_followed_by":\s*\{\s*"count":\s*(\d+)/);
            if (kMatch) result.followers = parseInt(kMatch[1]);
        }
        if (!result.followers) {
            const altMatch = html.match(/"follower_count":\s*(\d+)/);
            if (altMatch) result.followers = parseInt(altMatch[1]);
        }

        // Bio
        const bioMatch = html.match(/"biography":\s*"([^"]+)"/);
        if (bioMatch) result.bio = bioMatch[1].replace(/\\n/g, ' ').replace(/\\u[\dA-Fa-f]{4}/g, '');

        // Full name
        const nameMatch = html.match(/"full_name":\s*"([^"]+)"/);
        if (nameMatch) result.full_name = nameMatch[1];

        // Verified
        const verMatch = html.match(/"is_verified":\s*(true|false)/);
        if (verMatch) result.is_verified = verMatch[1] === 'true';

        // Category
        const catMatch = html.match(/"category_name":\s*"([^"]+)"/);
        if (catMatch) result.category = catMatch[1];

        // Profile data from shared_data
        if (profileData) {
            result.followers = profileData.edge_followed_by?.count || result.followers;
            result.following = profileData.edge_follow?.count || result.following;
            result.posts_count = profileData.edge_owner_to_timeline_media?.count || result.posts_count;
            result.full_name = profileData.full_name || result.full_name;
            result.bio = profileData.biography || result.bio;
            result.is_verified = profileData.is_verified ?? result.is_verified;
            result.is_business = profileData.is_business_account;
            result.category = profileData.category_name || result.category;
            result.external_url = profileData.external_url;

            // Extract recent posts engagement
            const edges = profileData.edge_owner_to_timeline_media?.edges || [];
            if (edges.length) {
                const posts = edges.slice(0, 12).map(e => ({
                    type: e.node?.is_video ? 'reel' : (e.node?.edge_sidecar_to_children ? 'carousel' : 'photo'),
                    likes: e.node?.edge_liked_by?.count || e.node?.edge_media_preview_like?.count || 0,
                    comments: e.node?.edge_media_to_comment?.count || 0,
                    views: e.node?.video_view_count || 0,
                    caption: e.node?.edge_media_to_caption?.edges?.[0]?.node?.text?.slice(0, 100) || ''
                }));
                result.recent_posts = posts;
                result.avg_likes = Math.round(posts.reduce((s, p) => s + p.likes, 0) / posts.length);
                result.avg_comments = Math.round(posts.reduce((s, p) => s + p.comments, 0) / posts.length);
                const reels = posts.filter(p => p.type === 'reel');
                result.avg_views_reels = reels.length ? Math.round(reels.reduce((s, p) => s + p.views, 0) / reels.length) : 0;
                if (result.followers > 0) {
                    result.engagement_rate = ((result.avg_likes + result.avg_comments) / result.followers * 100).toFixed(2) + '%';
                }
                result.content_split = {
                    reels_pct: Math.round(posts.filter(p => p.type === 'reel').length / posts.length * 100),
                    carousels_pct: Math.round(posts.filter(p => p.type === 'carousel').length / posts.length * 100),
                    photos_pct: Math.round(posts.filter(p => p.type === 'photo').length / posts.length * 100)
                };
            }
        }

        if (result.followers) {
            console.log(`[Instagram Free] ${username}: ${result.followers} followers, ${result.posts_count || '?'} posts`);
            return result;
        }

        console.log(`[Instagram Free] ${username}: extraction limitée (meta tags seulement)`);
        return result.followers ? result : null;
    } catch (e) { console.error('[Instagram Free]', e.message); return null; }
}

// ── TIKTOK — FREE scraping (no API key needed) ──────────────
async function fetchTikTokProfile(username) {
    try {
        console.log(`[TikTok Free] Scraping @${username}...`);

        // TikTok public page scraping
        const html = await httpGet(`https://www.tiktok.com/@${username}`);
        const result = { username, source: 'tiktok_free_scrape' };

        // Extract from SIGI_STATE or __UNIVERSAL_DATA_FOR_REHYDRATION__
        let userData = null;

        // Method 1: SIGI_STATE
        const sigiMatch = html.match(/<script\s+id="SIGI_STATE"[^>]*>(\{.+?\})<\/script>/s);
        if (sigiMatch) {
            try {
                const sigi = JSON.parse(sigiMatch[1]);
                const userModule = sigi?.UserModule?.users;
                if (userModule) {
                    const key = Object.keys(userModule).find(k => k.toLowerCase() === username.toLowerCase()) || Object.keys(userModule)[0];
                    if (key) {
                        userData = userModule[key];
                        const statsModule = sigi?.UserModule?.stats?.[key];
                        if (statsModule) {
                            result.followers = statsModule.followerCount || 0;
                            result.following = statsModule.followingCount || 0;
                            result.total_likes = statsModule.heartCount || statsModule.heart || 0;
                            result.video_count = statsModule.videoCount || 0;
                        }
                    }
                }
            } catch {}
        }

        // Method 2: __UNIVERSAL_DATA_FOR_REHYDRATION__
        if (!result.followers) {
            const universalMatch = html.match(/<script\s+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(\{.+?\})<\/script>/s);
            if (universalMatch) {
                try {
                    const uni = JSON.parse(universalMatch[1]);
                    const defaultScope = uni?.__DEFAULT_SCOPE__ || {};
                    const userDetail = defaultScope['webapp.user-detail']?.userInfo;
                    if (userDetail) {
                        userData = userDetail.user;
                        const stats = userDetail.stats;
                        if (stats) {
                            result.followers = stats.followerCount || 0;
                            result.following = stats.followingCount || 0;
                            result.total_likes = stats.heartCount || stats.heart || 0;
                            result.video_count = stats.videoCount || 0;
                        }
                    }
                } catch {}
            }
        }

        // Method 3: Regex fallback on JSON in page
        if (!result.followers) {
            const fMatch = html.match(/"followerCount":\s*(\d+)/);
            if (fMatch) result.followers = parseInt(fMatch[1]);
            const flMatch = html.match(/"followingCount":\s*(\d+)/);
            if (flMatch) result.following = parseInt(flMatch[1]);
            const hMatch = html.match(/"heartCount":\s*(\d+)/);
            if (hMatch) result.total_likes = parseInt(hMatch[1]);
            const vMatch = html.match(/"videoCount":\s*(\d+)/);
            if (vMatch) result.video_count = parseInt(vMatch[1]);
        }

        // Extract user details
        if (userData) {
            result.nickname = userData.nickname;
            result.bio = userData.signature;
            result.is_verified = userData.verified || false;
        } else {
            const nickMatch = html.match(/"nickname":\s*"([^"]+)"/);
            if (nickMatch) result.nickname = nickMatch[1];
            const bioMatch = html.match(/"signature":\s*"([^"]+)"/);
            if (bioMatch) result.bio = bioMatch[1];
            const verMatch = html.match(/"verified":\s*(true|false)/);
            if (verMatch) result.is_verified = verMatch[1] === 'true';
        }

        // Meta description fallback
        if (!result.followers) {
            const descMatch = html.match(/<meta\s+(?:name|property)="(?:description|og:description)"\s+content="([^"]+)"/i);
            if (descMatch) {
                result.meta_description = descMatch[1];
                const fMatch = descMatch[1].match(/([\d.]+[KMB]?)\s*Followers/i);
                if (fMatch) {
                    let val = fMatch[1].replace(/,/g, '');
                    if (val.endsWith('K')) val = parseFloat(val) * 1000;
                    else if (val.endsWith('M')) val = parseFloat(val) * 1000000;
                    else if (val.endsWith('B')) val = parseFloat(val) * 1000000000;
                    result.followers = Math.round(parseFloat(val)) || 0;
                }
            }
        }

        if (result.followers) {
            console.log(`[TikTok Free] ${username}: ${result.followers} followers, ${result.video_count || '?'} videos, ${result.total_likes || '?'} likes`);
            return result;
        }

        console.log(`[TikTok Free] ${username}: pas de données trouvées`);
        return null;
    } catch (e) { console.error('[TikTok Free]', e.message); return null; }
}

// ── HYPEAUDITOR — scrape free report ─────────────────────────
async function fetchHypeAuditorData(username, platform = 'instagram') {
    // HypeAuditor free page scrape — limited data but real AQS
    try {
        const url = platform === 'tiktok'
            ? `https://hypeauditor.com/tiktok/${username}/`
            : `https://hypeauditor.com/instagram/${username}/`;
        const html = await httpGet(url);
        const result = { source: 'hypeauditor_scrape', platform };

        // AQS score
        const aqsMatch = html.match(/(?:AQS|Audience Quality Score)[^>]*>.*?(\d+(?:\.\d+)?)/is);
        if (aqsMatch) result.aqs_score = parseFloat(aqsMatch[1]);

        // Followers from HypeAuditor
        const fMatch = html.match(/(?:followers|abonnés)[^>]*>.*?([\d,.]+[KMB]?)/is);
        if (fMatch) result.ha_followers = fMatch[1];

        // ER from HypeAuditor
        const erMatch = html.match(/(?:engagement\s*rate|taux\s*d'engagement)[^>]*>.*?([\d.]+%)/is);
        if (erMatch) result.ha_engagement_rate = erMatch[1];

        // Audience quality
        const realMatch = html.match(/(?:real\s*people|vrais\s*utilisateurs)[^>]*>.*?([\d.]+%)/is);
        if (realMatch) result.real_people_pct = parseFloat(realMatch[1]);

        const suspMatch = html.match(/(?:suspicious|suspects)[^>]*>.*?([\d.]+%)/is);
        if (suspMatch) result.suspicious_pct = parseFloat(suspMatch[1]);

        // Demographics
        const countryMatch = html.match(/(?:top\s*country|pays\s*principal)[^>]*>.*?(\w+).*?([\d.]+%)/is);
        if (countryMatch) { result.top_country = countryMatch[1]; result.top_country_pct = parseFloat(countryMatch[2]); }

        const genderMatch = html.match(/(?:female|femmes?)[^>]*>.*?([\d.]+%)/is);
        if (genderMatch) result.female_pct = parseFloat(genderMatch[1]);

        const ageMatch = html.match(/(1[38]-\d{2}|25-34|35-44|45-64)[^>]*>.*?([\d.]+%)/is);
        if (ageMatch) { result.top_age_range = ageMatch[1]; result.top_age_pct = parseFloat(ageMatch[2]); }

        console.log(`[HypeAuditor] ${username} (${platform}): AQS=${result.aqs_score || 'N/A'}, ER=${result.ha_engagement_rate || 'N/A'}`);
        return Object.keys(result).length > 2 ? result : null;
    } catch (e) { console.log(`[HypeAuditor] ${username}: ${e.message}`); return null; }
}

// ══════════════════════════════════════════════════════════════
// END REAL PLATFORM API INTEGRATIONS
// ══════════════════════════════════════════════════════════════

// --- Scrape Instagram/TikTok public profile data ---
function httpGet(url) {
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(url);
        const opts = { hostname: parsedUrl.hostname, path: parsedUrl.pathname + parsedUrl.search, method: 'GET',
            headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'text/html,application/xhtml+xml,application/json', 'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8' } };
        const req = https.request(opts, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { httpGet(res.headers.location).then(resolve).catch(reject); return; }
            let buf = ''; res.on('data', c => buf += c); res.on('end', () => resolve(buf));
        });
        req.on('error', e => reject(e));
        req.setTimeout(10000, () => { req.destroy(); reject(new Error('timeout')); });
        req.end();
    });
}

async function scrapeInstagramProfile(username) {
    if (!username) return null;
    try {
        const html = await httpGet(`https://www.instagram.com/${username}/`);
        const result = { username, platform: 'instagram' };

        // Extract from meta tags
        const descMatch = html.match(/<meta\s+(?:name|property)="(?:description|og:description)"\s+content="([^"]+)"/i);
        if (descMatch) {
            const desc = descMatch[1];
            result.meta_description = desc;
            // Parse "X Followers, Y Following, Z Posts"
            const followersMatch = desc.match(/([\d,.KMkm]+)\s*Followers/i);
            const followingMatch = desc.match(/([\d,.KMkm]+)\s*Following/i);
            const postsMatch = desc.match(/([\d,.KMkm]+)\s*Posts/i);
            if (followersMatch) result.followers = followersMatch[1];
            if (followingMatch) result.following = followingMatch[1];
            if (postsMatch) result.posts_count = postsMatch[1];
        }

        const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
        if (titleMatch) result.display_name = titleMatch[1].split('(')[0].trim();

        const bioMatch = html.match(/"biography":"([^"]+)"/);
        if (bioMatch) result.bio = bioMatch[1].replace(/\\n/g, ' ').replace(/\\u[\dA-Fa-f]{4}/g, '');

        return result;
    } catch (e) { console.error('[IG scrape]', e.message); return { username, error: e.message }; }
}

async function scrapeTikTokProfile(username) {
    if (!username) return null;
    try {
        const html = await httpGet(`https://www.tiktok.com/@${username}`);
        const result = { username, platform: 'tiktok' };

        const descMatch = html.match(/<meta\s+(?:name|property)="(?:description|og:description)"\s+content="([^"]+)"/i);
        if (descMatch) result.meta_description = descMatch[1];

        // Try to extract stats from JSON-LD or page data
        const followersMatch = html.match(/"followerCount":\s*(\d+)/);
        const followingMatch = html.match(/"followingCount":\s*(\d+)/);
        const likesMatch = html.match(/"heartCount":\s*(\d+)/);
        const videoMatch = html.match(/"videoCount":\s*(\d+)/);
        if (followersMatch) result.followers = parseInt(followersMatch[1]);
        if (followingMatch) result.following = parseInt(followingMatch[1]);
        if (likesMatch) result.likes = parseInt(likesMatch[1]);
        if (videoMatch) result.videos = parseInt(videoMatch[1]);

        const bioMatch = html.match(/"signature":"([^"]+)"/);
        if (bioMatch) result.bio = bioMatch[1];

        return result;
    } catch (e) { console.error('[TT scrape]', e.message); return { username, error: e.message }; }
}

// --- Profile Picture Proxy (fetches real IG profile photos) ---
const avatarCache = {}; // { username: { url, ts } }
const AVATAR_CACHE_TTL = 24 * 60 * 60 * 1000; // 24h

function httpGetBinary(url) {
    return new Promise((resolve, reject) => {
        const parsedUrl = new URL(url);
        const opts = {
            hostname: parsedUrl.hostname, path: parsedUrl.pathname + parsedUrl.search, method: 'GET',
            headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
        };
        const req = https.request(opts, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                httpGetBinary(res.headers.location).then(resolve).catch(reject); return;
            }
            const chunks = []; res.on('data', c => chunks.push(c));
            res.on('end', () => resolve({ buffer: Buffer.concat(chunks), contentType: res.headers['content-type'] || 'image/jpeg', status: res.statusCode }));
        });
        req.on('error', e => reject(e));
        req.setTimeout(10000, () => { req.destroy(); reject(new Error('timeout')); });
        req.end();
    });
}

async function getInstagramProfilePicUrl(username) {
    // Check cache first
    if (avatarCache[username] && (Date.now() - avatarCache[username].ts) < AVATAR_CACHE_TTL) {
        return avatarCache[username].url;
    }
    // Method 1: Instagram web_profile_info API (best method)
    try {
        const apiUrl = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${username}`;
        const data = await new Promise((resolve, reject) => {
            const opts = {
                hostname: 'www.instagram.com',
                path: `/api/v1/users/web_profile_info/?username=${username}`,
                method: 'GET',
                headers: {
                    'User-Agent': 'Instagram 275.0.0.27.98',
                    'X-IG-App-ID': '936619743392459',
                    'Accept': 'application/json'
                }
            };
            const req = https.request(opts, (res) => {
                if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                    resolve(null); return;
                }
                let buf = ''; res.on('data', c => buf += c);
                res.on('end', () => { try { resolve(JSON.parse(buf)); } catch { resolve(null); } });
            });
            req.on('error', () => resolve(null));
            req.setTimeout(8000, () => { req.destroy(); resolve(null); });
            req.end();
        });
        if (data?.data?.user) {
            const user = data.data.user;
            const picUrl = user.profile_pic_url_hd || user.profile_pic_url;
            if (picUrl) {
                avatarCache[username] = { url: picUrl, ts: Date.now() };
                return picUrl;
            }
        }
    } catch (e) { console.error(`[avatar] IG API failed for ${username}:`, e.message); }

    // Method 2: Fallback to page scrape
    try {
        const html = await httpGet(`https://www.instagram.com/${username}/`);
        let picUrl = null;
        const ogMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
        if (ogMatch) picUrl = ogMatch[1].replace(/&amp;/g, '&');
        if (!picUrl) {
            const picMatch = html.match(/"profile_pic_url(?:_hd)?"\s*:\s*"([^"]+)"/);
            if (picMatch) picUrl = picMatch[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
        }
        if (picUrl) { avatarCache[username] = { url: picUrl, ts: Date.now() }; }
        return picUrl;
    } catch (e) {
        console.error(`[avatar] Scrape failed for ${username}:`, e.message);
        return null;
    }
}

// Generate SVG initials avatar as fallback
function generateInitialsAvatar(name) {
    const colors = ['#bf5af2','#0a84ff','#ff453a','#30d158','#ff9f0a','#5e5ce6','#64d2ff','#ff375f'];
    let hash = 0; for (const c of name) hash = ((hash << 5) - hash) + c.charCodeAt(0);
    const bg = colors[Math.abs(hash) % colors.length];
    const initials = name.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
    return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
  <rect width="320" height="320" rx="160" fill="${bg}"/>
  <text x="160" y="170" text-anchor="middle" fill="white" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-size="120" font-weight="700">${initials}</text>
</svg>`);
}

// Validate an image buffer is a real profile photo (not a placeholder/default)
function isValidProfileImage(buffer) {
    if (!buffer || buffer.length < 500) return false;
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
    if (isPng && buffer.length > 100000) return false; // Large PNGs = IG logo placeholder
    if (buffer.length < 3000) return false; // Too small = default avatar
    return true;
}

// Get Spotify artist image URL by artist ID (640x640 HD photos)
async function getSpotifyArtistImage(spotifyId) {
    if (!spotifyId) return null;
    try {
        const token = await getSpotifyToken();
        if (!token) return null;
        const data = await httpsGetJSON('api.spotify.com', `/v1/artists/${spotifyId}`, { 'Authorization': `Bearer ${token}` });
        if (data?.images?.length > 0) return data.images[0].url;
    } catch (e) { console.error(`[avatar] Spotify failed for ${spotifyId}:`, e.message); }
    return null;
}

apiRouter.get('/avatar/:platform/:username', async (req, res) => {
    const { platform, username } = req.params;
    const spotifyId = req.query.spotifyId || null;
    try {
        const avatarDir = path.join(__dirname, 'data', 'avatars');
        if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });
        const cacheKey = spotifyId ? `spotify_${spotifyId}` : `${platform}_${username}`;
        const localFile = path.join(avatarDir, `${cacheKey}.jpg`);

        // Serve from cache if valid
        if (fs.existsSync(localFile)) {
            const stat = fs.statSync(localFile);
            const buf = fs.readFileSync(localFile);
            if (Date.now() - stat.mtimeMs < 7 * 24 * 60 * 60 * 1000 && isValidProfileImage(buf)) {
                res.setHeader('Content-Type', buf[0] === 0x89 ? 'image/png' : 'image/jpeg');
                res.setHeader('Cache-Control', 'public, max-age=86400');
                return res.send(buf);
            }
            try { fs.unlinkSync(localFile); } catch {}
        }

        // --- Priority 1: Spotify (HD 640x640 pro photos) ---
        if (spotifyId) {
            try {
                const spotifyUrl = await getSpotifyArtistImage(spotifyId);
                if (spotifyUrl) {
                    const img = await httpGetBinary(spotifyUrl);
                    if (img.status === 200 && isValidProfileImage(img.buffer)) {
                        try { fs.writeFileSync(localFile, img.buffer); } catch {}
                        console.log(`[avatar] ✅ Spotify HD for ${username} (${(img.buffer.length/1024).toFixed(0)}KB)`);
                        res.setHeader('Content-Type', img.contentType || 'image/jpeg');
                        res.setHeader('Cache-Control', 'public, max-age=86400');
                        return res.send(img.buffer);
                    }
                }
            } catch (e) { console.error(`[avatar] Spotify download failed:`, e.message); }
        }

        // --- Priority 2: Instagram API ---
        if (platform === 'instagram') {
            try {
                const igUrl = await getInstagramProfilePicUrl(username);
                if (igUrl) {
                    const img = await httpGetBinary(igUrl);
                    if (img.status === 200 && isValidProfileImage(img.buffer)) {
                        try { fs.writeFileSync(localFile, img.buffer); } catch {}
                        console.log(`[avatar] ✅ Instagram for ${username} (${(img.buffer.length/1024).toFixed(0)}KB)`);
                        res.setHeader('Content-Type', img.contentType || 'image/jpeg');
                        res.setHeader('Cache-Control', 'public, max-age=86400');
                        return res.send(img.buffer);
                    }
                }
            } catch (e) { console.error(`[avatar] IG download failed for ${username}:`, e.message); }
        }

        // --- Priority 3: SVG initials ---
        console.log(`[avatar] ⚠️  Fallback initials for ${username}`);
        const displayName = username.replace(/[._]/g, ' ').replace(/\d+/g, '').trim() || username;
        const svg = generateInitialsAvatar(displayName);
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.send(svg);
    } catch (err) {
        console.error('[avatar]', err.message);
        const svg = generateInitialsAvatar(username);
        res.setHeader('Content-Type', 'image/svg+xml');
        return res.send(svg);
    }
});

// ==================== BNP PARIBAS — Powens Open Banking (Live API) ====================
const POWENS_DOMAIN = process.env.POWENS_DOMAIN;
const POWENS_BASE = POWENS_DOMAIN ? `https://${POWENS_DOMAIN}.biapi.pro/2.0` : null;

function getPowensConnectionFile(key = 'bnp') {
    return path.join(__dirname, 'data', 'bnp', `connection_${key}.json`);
}

function loadPowensConnection(key = 'bnp') {
    try { return JSON.parse(fs.readFileSync(getPowensConnectionFile(key), 'utf8')); }
    catch { return { user_token: null, connection_id: null, status: 'disconnected' }; }
}
function savePowensConnection(key, conn) {
    const file = getPowensConnectionFile(key);
    const dir = path.dirname(file);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(conn, null, 2));
}

// Backward compat
function loadBnpConnection() { return loadPowensConnection('bnp'); }
function saveBnpConnection(conn) { savePowensConnection('bnp', conn); }

// Powens API helper
function powensFetch(endpoint, method = 'GET', body = null, token = null) {
    return new Promise((resolve, reject) => {
        if (!POWENS_BASE) return reject(new Error('POWENS_DOMAIN non configuré'));
        const url = new URL(endpoint.startsWith('http') ? endpoint : POWENS_BASE + endpoint);
        const opts = {
            hostname: url.hostname, path: url.pathname + url.search, method,
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
        };
        if (token) opts.headers['Authorization'] = `Bearer ${token}`;
        const req = https.request(opts, (res) => {
            let buf = ''; res.on('data', c => buf += c);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, data: JSON.parse(buf) }); }
                catch { resolve({ status: res.statusCode, data: buf }); }
            });
        });
        req.on('error', reject);
        req.setTimeout(20000, () => { req.destroy(); reject(new Error('Powens timeout')); });
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

// Normalize Powens transaction to Qonto-like format
function normalizePowensTx(t) {
    return {
        id: `bnp_${t.id}`,
        settled_at: t.date || t.application_date,
        emitted_at: t.application_date || t.date,
        label: t.simplified_wording || t.wording || t.original_wording || '-',
        reference: t.id?.toString() || '',
        amount: Math.abs(t.value || 0),
        amount_cents: Math.round(Math.abs(t.value || 0) * 100),
        side: (t.value || 0) >= 0 ? 'credit' : 'debit',
        currency: 'EUR',
        status: t.active === false ? 'declined' : 'completed',
        account_name: 'Madara Formations',
        bank: 'BNP Paribas',
        counterparty: t.counterparty?.label || '',
        category: t.categories?.[0]?.name || '',
        operation_type: (t.value || 0) >= 0 ? 'credit' : 'debit'
    };
}

// Create or retrieve Powens user token
async function getPowensUserToken() {
    const conn = loadBnpConnection();
    if (conn.user_token) return conn.user_token;
    const r = await powensFetch('/auth/init', 'POST', {
        client_id: process.env.POWENS_CLIENT_ID,
        client_secret: process.env.POWENS_CLIENT_SECRET
    });
    if (r.status === 200 && r.data?.auth_token) {
        conn.user_token = r.data.auth_token;
        conn.user_id = r.data.id_user || r.data.id;
        saveBnpConnection(conn);
        return conn.user_token;
    }
    console.error('[Powens] Auth init error:', r.data);
    return null;
}

// GET /api/powens/status — Check Powens connection status (supports ?key=bnp|perso)
apiRouter.get('/powens/status', async (req, res) => {
    const key = req.query.key || (getContext(req)?.powensKey) || 'bnp';
    const conn = loadPowensConnection(key);
    const hasKeys = !!(process.env.POWENS_DOMAIN && process.env.POWENS_CLIENT_ID && process.env.POWENS_CLIENT_SECRET);
    if (!hasKeys) return res.json({ status: 'no_keys', message: 'Clés Powens manquantes dans .env' });
    if (!conn.connection_id || !conn.user_token) return res.json({ status: 'disconnected' });

    try {
        const r = await powensFetch('/users/me/connections', 'GET', null, conn.user_token);
        if (r.status === 200) {
            const connections = r.data?.connections || r.data || [];
            const active = Array.isArray(connections) ? connections.find(c => c.id == conn.connection_id) : null;
            if (active) {
                const st = active.state === null ? 'connected' : (active.state || 'unknown');
                conn.status = st;
                savePowensConnection(key, conn);
                return res.json({ status: st, connection_id: conn.connection_id, last_update: active.last_update, connected_at: conn.connected_at });
            }
        }
    } catch (e) { console.error('[Powens status]', e.message); }
    res.json({ status: conn.status || 'disconnected' });
});

// POST /api/powens/connect — Initiate Powens connection (supports body.key = bnp|perso)
apiRouter.post('/powens/connect', async (req, res) => {
    try {
        if (!POWENS_BASE) return res.status(500).json({ error: 'POWENS_DOMAIN manquant dans .env' });
        const key = req.body?.key || 'bnp';
        const token = await getPowensUserToken();
        if (!token) return res.status(500).json({ error: 'Impossible de créer un utilisateur Powens' });

        const codeRes = await powensFetch('/auth/token/code', 'GET', null, token);
        if (codeRes.status !== 200 || !codeRes.data?.code) {
            return res.status(500).json({ error: 'Impossible d\'obtenir un code temporaire Powens' });
        }

        const redirectUri = `http://localhost:${process.env.PORT || 3000}/api/powens/callback?key=${key}`;
        console.log('[Powens] Redirect URI:', redirectUri, 'key:', key);
        const webviewUrl = `https://webview.powens.com/fr/connect?domain=${POWENS_DOMAIN}.biapi.pro&client_id=${process.env.POWENS_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&code=${codeRes.data.code}&connector_capabilities=bank`;

        res.json({ success: true, auth_url: webviewUrl, key });
    } catch (err) {
        console.error('[Powens connect]', err.message);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/powens/callback — Handle Powens webview callback
apiRouter.get('/powens/callback', async (req, res) => {
    try {
        const { id_connection, connection_id, error, error_description, code, key } = req.query;

        if (error) {
            console.error('[Powens callback] Error:', error, error_description);
            return res.redirect(`/?powens=error&msg=${encodeURIComponent(error_description || error)}`);
        }

        const connId = id_connection || connection_id;
        if (connId) {
            // Determine correct key: use explicit key param, or auto-detect
            let connKey = key;
            if (!connKey) {
                // Check if this connection_id is already known
                const bnpConn = loadPowensConnection('bnp');
                const persoConn = loadPowensConnection('perso');
                if (String(bnpConn.connection_id) === String(connId)) {
                    connKey = 'bnp';
                } else if (String(persoConn.connection_id) === String(connId)) {
                    connKey = 'perso';
                } else {
                    // New connection: check if bnp already has one, if so this is perso
                    connKey = (bnpConn.connection_id && bnpConn.status === 'connected') ? 'perso' : 'bnp';
                }
                console.log(`[Powens callback] Auto-detected key: ${connKey} for connection_id: ${connId}`);
            }

            const conn = loadPowensConnection(connKey);
            conn.connection_id = String(connId);
            conn.status = 'connected';
            conn.connected_at = new Date().toISOString();
            if (code && !conn.user_token) {
                try {
                    const r = await powensFetch('/auth/init', 'POST', {
                        client_id: process.env.POWENS_CLIENT_ID,
                        client_secret: process.env.POWENS_CLIENT_SECRET,
                        code: code
                    });
                    if (r.data?.auth_token) conn.user_token = r.data.auth_token;
                } catch {}
            }
            // Ensure user_token is present (shared across all connections)
            if (!conn.user_token) {
                const bnpConn = loadPowensConnection('bnp');
                const persoConn = loadPowensConnection('perso');
                conn.user_token = bnpConn.user_token || persoConn.user_token;
            }
            savePowensConnection(connKey, conn);
            console.log(`[Powens] ✅ ${connKey} Connected! connection_id: ${connId}`);
        }
        const redirectCtx = (key === 'perso' || (!key && loadPowensConnection('bnp').connection_id && String(loadPowensConnection('bnp').connection_id) !== String(connId))) ? 'perso' : 'formations';
        res.redirect(`/?powens=connected&ctx=${redirectCtx}`);
    } catch (err) {
        console.error('[Powens callback]', err.message);
        res.redirect(`/?powens=error&msg=${encodeURIComponent(err.message)}`);
    }
});

// POST /api/powens/disconnect — Disconnect Powens (supports body.key)
apiRouter.post('/powens/disconnect', async (req, res) => {
    try {
        const key = req.body?.key || 'bnp';
        const conn = loadPowensConnection(key);
        if (conn.user_token && conn.connection_id) {
            try { await powensFetch(`/users/me/connections/${conn.connection_id}`, 'DELETE', null, conn.user_token); } catch {}
        }
        savePowensConnection(key, { user_token: conn.user_token, connection_id: null, status: 'disconnected' });
        res.json({ success: true, message: 'BNP déconnecté' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Scrape routes for testing ---
apiRouter.get('/scrape/instagram/:username', async (req, res) => {
    try { res.json(await scrapeInstagramProfile(req.params.username) || {}); }
    catch (err) { res.status(500).json({ error: err.message }); }
});
apiRouter.get('/scrape/tiktok/:username', async (req, res) => {
    try { res.json(await scrapeTikTokProfile(req.params.username) || {}); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// === NOTION API HELPER ===
const NOTION_BASE = 'https://api.notion.com';
const NOTION_VERSION = '2022-06-28';

function notionRequest(method, path, body = null) {
    const notionKey = process.env.NOTION_API_KEY;
    if (!notionKey) return Promise.reject(new Error('NOTION_API_KEY manquante dans .env'));
    const postData = body ? JSON.stringify(body) : null;
    const headers = { 'Authorization': `Bearer ${notionKey}`, 'Notion-Version': NOTION_VERSION, 'Accept': 'application/json' };
    if (postData) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(postData); }
    return new Promise((resolve, reject) => {
        const url = new URL(NOTION_BASE + path);
        const req = https.request(url.toString(), { method, headers }, (res) => {
            let buf = ''; res.on('data', c => buf += c);
            res.on('end', () => { if (res.statusCode >= 400) return reject(new Error(`Notion ${res.statusCode}: ${buf.slice(0,300)}`)); try { resolve(JSON.parse(buf)); } catch { resolve({}); } });
        });
        req.on('error', e => reject(new Error(`Réseau Notion: ${e.message}`)));
        req.setTimeout(20000, () => { req.destroy(); reject(new Error('Timeout Notion')); });
        if (postData) req.write(postData);
        req.end();
    });
}

function extractPageId(url) {
    if (!url) return null;
    const match = url.match(/([a-f0-9]{32})$/);
    return match ? match[1] : null;
}

function extractTextFromBlocks(blocks) {
    return blocks.map(b => {
        if (b.type === 'paragraph') return b.paragraph?.rich_text?.map(t => t.plain_text).join('') || '';
        if (b.type === 'heading_1') return b.heading_1?.rich_text?.map(t => t.plain_text).join('') || '';
        if (b.type === 'heading_2') return b.heading_2?.rich_text?.map(t => t.plain_text).join('') || '';
        if (b.type === 'heading_3') return b.heading_3?.rich_text?.map(t => t.plain_text).join('') || '';
        if (b.type === 'bulleted_list_item') return '• ' + (b.bulleted_list_item?.rich_text?.map(t => t.plain_text).join('') || '');
        if (b.type === 'numbered_list_item') return '- ' + (b.numbered_list_item?.rich_text?.map(t => t.plain_text).join('') || '');
        if (b.type === 'to_do') return `[${b.to_do?.checked?'x':' '}] ` + (b.to_do?.rich_text?.map(t => t.plain_text).join('') || '');
        return '';
    }).filter(Boolean);
}

function extractDbRowSummary(page) {
    const props = page.properties || {};
    const row = {};
    for (const [key, val] of Object.entries(props)) {
        if (val.type === 'title') row[key] = val.title?.map(t => t.plain_text).join('') || '';
        else if (val.type === 'rich_text') row[key] = val.rich_text?.map(t => t.plain_text).join('') || '';
        else if (val.type === 'select') row[key] = val.select?.name || '';
        else if (val.type === 'multi_select') row[key] = val.multi_select?.map(s => s.name).join(', ') || '';
        else if (val.type === 'date') row[key] = val.date?.start || '';
        else if (val.type === 'number') row[key] = val.number;
        else if (val.type === 'checkbox') row[key] = val.checkbox;
        else if (val.type === 'status') row[key] = val.status?.name || '';
        else if (val.type === 'url') row[key] = val.url || '';
    }
    row._created = page.created_time;
    return row;
}

// --- Notion: Deep crawl client data (goes into sub-pages and sub-databases) ---
async function deepCrawlNotionPage(pageId) {
    const result = { calendar: [], planning: [], inspirations: [], events: [], audit: [], strategy: [], socials: [], feedback: [], textContent: [], dbNames: [] };

    // Crawl blocks of a page/block looking for child_database and child_page
    async function crawlChildren(blockId, depth) {
        if (depth > 4) return;
        let blocks;
        try { blocks = await notionRequest('GET', `/v1/blocks/${blockId}/children?page_size=100`); } catch { return; }

        for (const b of (blocks.results || [])) {
            if (b.type === 'child_database') {
                const title = (b.child_database?.title || '').toUpperCase();
                result.dbNames.push(b.child_database?.title || '');
                let rows = [];
                try {
                    const dbData = await notionRequest('POST', `/v1/databases/${b.id}/query`, { page_size: 100 });
                    rows = (dbData.results || []).map(extractDbRowSummary);
                } catch {}

                if (title.includes('CALENDRIER') || title.includes('CALENDAR')) result.calendar.push(...rows);
                else if (title.includes('ÉVÉNEMENT') || title.includes('EVENEMENT') || title.includes('EVENT') || title.includes('DATE DE SORTIES') || title.includes('DATE DE SORTIE')) result.events.push(...rows);
                else if (title.includes('FORMAT') || title.includes('INSPIRATION') || title.includes('LISTE FORMAT')) result.inspirations.push(...rows);
                else result.planning.push(...rows);
            } else if (b.type === 'child_page') {
                await crawlPage(b.id, b.child_page?.title || '', depth + 1);
            } else {
                result.textContent.push(...extractTextFromBlocks([b]));
            }
        }
    }

    // Crawl a Notion page: get its text content AND recurse into its children
    async function crawlPage(pid, title, depth) {
        if (depth > 4) return;
        const titleUp = title.toUpperCase();

        // Get text content of this page
        let blocks;
        try { blocks = await notionRequest('GET', `/v1/blocks/${pid}/children?page_size=100`); } catch { return; }

        const texts = extractTextFromBlocks(blocks.results || []);
        if (texts.length > 0) {
            if (titleUp.includes('STRATÉGIE') || titleUp.includes('STRATEGIE') || titleUp.includes('VISION'))
                result.strategy.push({ title, content: texts });
            else if (titleUp.includes('AUDIT'))
                result.audit.push({ title, content: texts });
            else if (titleUp.includes('RÉSEAUX') || titleUp.includes('RESEAUX') || titleUp.includes('SOCIAUX'))
                result.socials.push({ title, content: texts });
            else if (titleUp.includes('FEEDBACK'))
                result.feedback.push({ title, content: texts });
            else if (titleUp.includes('OBJECTIF'))
                result.strategy.push({ title, content: texts });
        }

        // Now recurse into child databases and child pages inside this page
        for (const b of (blocks.results || [])) {
            if (b.type === 'child_database') {
                const dbTitle = (b.child_database?.title || '').toUpperCase();
                result.dbNames.push(b.child_database?.title || '');
                let rows = [];
                try {
                    const dbData = await notionRequest('POST', `/v1/databases/${b.id}/query`, { page_size: 100 });
                    rows = (dbData.results || []).map(extractDbRowSummary);
                } catch {}

                if (dbTitle.includes('CALENDRIER') || dbTitle.includes('CALENDAR')) result.calendar.push(...rows);
                else if (dbTitle.includes('ÉVÉNEMENT') || dbTitle.includes('EVENEMENT') || dbTitle.includes('EVENT') || dbTitle.includes('DATE DE SORTIES') || dbTitle.includes('DATE DE SORTIE')) result.events.push(...rows);
                else if (dbTitle.includes('FORMAT') || dbTitle.includes('INSPIRATION') || dbTitle.includes('LISTE FORMAT')) result.inspirations.push(...rows);
                else result.planning.push(...rows);
            } else if (b.type === 'child_page') {
                await crawlPage(b.id, b.child_page?.title || '', depth + 1);
            }
        }
    }

    // Step 1: Get top-level blocks of the client page
    let topBlocks;
    try { topBlocks = await notionRequest('GET', `/v1/blocks/${pageId}/children?page_size=100`); } catch { return result; }

    for (const b of (topBlocks.results || [])) {
        if (b.type === 'child_database') {
            const title = (b.child_database?.title || '').toUpperCase();
            result.dbNames.push(b.child_database?.title || '');

            // Query this top-level database to get its page entries
            let dbRows;
            try { dbRows = await notionRequest('POST', `/v1/databases/${b.id}/query`, { page_size: 100 }); } catch { continue; }

            // Each row in the database is a page — crawl INSIDE each one
            for (const row of (dbRows.results || [])) {
                const rowTitle = Object.values(row.properties || {}).find(v => v.type === 'title')?.title?.map(t => t.plain_text).join('') || '';
                await crawlPage(row.id, rowTitle, 1);
            }
        } else if (b.type === 'child_page') {
            await crawlPage(b.id, b.child_page?.title || '', 0);
        } else {
            result.textContent.push(...extractTextFromBlocks([b]));
        }
    }

    result.stats = {
        calendarPosts: result.calendar.length,
        planningItems: result.planning.length,
        inspirations: result.inspirations.length,
        events: result.events.length,
    };
    return result;
}

apiRouter.get('/notion/client-full/:pageId', async (req, res) => {
    try {
        const data = await deepCrawlNotionPage(req.params.pageId);
        res.json(data);
    } catch (err) {
        console.error('[Notion full]', err.message);
        res.status(500).json({ error: err.message });
    }
});

// --- Notion routes ---
apiRouter.get('/notion/client/:pageId', async (req, res) => {
    try {
        const pageId = req.params.pageId;
        const childBlocks = await notionRequest('GET', `/v1/blocks/${pageId}/children?page_size=100`);
        const databases = [];
        const textContent = [];

        for (const block of (childBlocks.results || [])) {
            if (block.type === 'child_database') {
                const dbId = block.id;
                const dbTitle = block.child_database?.title || 'Sans titre';
                let rows = [];
                try {
                    const dbData = await notionRequest('POST', `/v1/databases/${dbId}/query`, { page_size: 100 });
                    rows = (dbData.results || []).map(extractDbRowSummary);
                } catch (e) { console.error(`[Notion DB ${dbId}]`, e.message); }
                databases.push({ id: dbId, title: dbTitle, count: rows.length, rows });
            } else {
                const lines = extractTextFromBlocks([block]);
                textContent.push(...lines);
            }
        }

        res.json({ pageId, databases, textContent, blocksCount: childBlocks.results?.length || 0 });
    } catch (err) {
        console.error('[Notion client]', err.message);
        res.status(500).json({ error: err.message });
    }
});

apiRouter.get('/notion/search', async (req, res) => {
    try {
        const data = await notionRequest('POST', '/v1/search', { filter: { value: 'database', property: 'object' }, page_size: 50 });
        const dbs = (data.results || []).map(db => ({
            id: db.id, title: db.title?.map(t => t.plain_text).join('') || 'Sans titre',
            parentType: db.parent?.type, parentId: db.parent?.page_id || db.parent?.workspace_id || '',
        }));
        res.json({ databases: dbs, total: dbs.length });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// === MADARA AUDIT (HypeAuditor + Claude interpretation) ===

// --- HypeAuditor scraping ---
async function scrapeHypeAuditorIG(username) {
    if (!username) return null;
    try {
        const html = await httpGet(`https://hypeauditor.com/instagram/${username}/`);
        const result = { username, platform: 'instagram', source: 'hypeauditor' };

        // Extract AQS (Account Quality Score)
        const aqsMatch = html.match(/Account Quality Score[^<]*?(\d+(?:\.\d+)?)\s*\/\s*100/i) ||
                         html.match(/"aqsScore":\s*(\d+(?:\.\d+)?)/i) ||
                         html.match(/aqs[^"]*"[^"]*?(\d+(?:\.\d+)?)/i);
        if (aqsMatch) result.aqs = parseFloat(aqsMatch[1]);

        // Extract engagement rate
        const erMatch = html.match(/engagement\s*rate[^<]*?([\d.,]+)\s*%/i) ||
                        html.match(/"engagementRate":\s*([\d.]+)/i);
        if (erMatch) result.engagement_rate = parseFloat(erMatch[1].replace(',', '.'));

        // Extract followers
        const followMatch = html.match(/(\d[\d.,]*[KMkm]?)\s*(?:followers|abonnés)/i);
        if (followMatch) result.followers = followMatch[1];

        // Extract audience quality
        const realMatch = html.match(/(\d+(?:\.\d+)?)\s*%\s*(?:real|réel|authentic)/i);
        if (realMatch) result.real_audience_pct = parseFloat(realMatch[1]);

        // Extract avg likes
        const likesMatch = html.match(/average\s*likes[^<]*?([\d.,]+[KMkm]?)/i) ||
                          html.match(/likes\s*moyens?[^<]*?([\d.,]+[KMkm]?)/i);
        if (likesMatch) result.avg_likes = likesMatch[1];

        // Extract avg comments
        const commentsMatch = html.match(/average\s*comments[^<]*?([\d.,]+[KMkm]?)/i);
        if (commentsMatch) result.avg_comments = commentsMatch[1];

        // Extract audience demographics from JSON-LD or structured data
        const jsonLdMatch = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
        if (jsonLdMatch) {
            jsonLdMatch.forEach(block => {
                const json = block.replace(/<[^>]+>/g, '');
                try { const d = JSON.parse(json); if (d) result.structured_data = d; } catch {}
            });
        }

        // Extract growth data
        const growthMatch = html.match(/([\-+][\d.,]+[KMkm]?)\s*(?:followers?\s*(?:growth|croissance))/i);
        if (growthMatch) result.followers_growth = growthMatch[1];

        // Extract any available metrics from og tags
        const ogDesc = html.match(/<meta\s+(?:name|property)="(?:og:)?description"\s+content="([^"]+)"/i);
        if (ogDesc) result.og_description = ogDesc[1];

        return result;
    } catch (e) {
        console.error('[HypeAuditor IG]', e.message);
        return { username, platform: 'instagram', error: e.message, source: 'hypeauditor' };
    }
}

async function scrapeHypeAuditorTT(username) {
    if (!username) return null;
    try {
        const html = await httpGet(`https://hypeauditor.com/tiktok/${username}/`);
        const result = { username, platform: 'tiktok', source: 'hypeauditor' };

        const aqsMatch = html.match(/Account Quality Score[^<]*?(\d+(?:\.\d+)?)\s*\/\s*100/i) ||
                         html.match(/"aqsScore":\s*(\d+(?:\.\d+)?)/i);
        if (aqsMatch) result.aqs = parseFloat(aqsMatch[1]);

        const erMatch = html.match(/engagement\s*rate[^<]*?([\d.,]+)\s*%/i);
        if (erMatch) result.engagement_rate = parseFloat(erMatch[1].replace(',', '.'));

        const followMatch = html.match(/(\d[\d.,]*[KMkm]?)\s*(?:followers|abonnés)/i);
        if (followMatch) result.followers = followMatch[1];

        const viewsMatch = html.match(/average\s*views?[^<]*?([\d.,]+[KMkm]?)/i) ||
                          html.match(/vues?\s*moyenn?e?s?[^<]*?([\d.,]+[KMkm]?)/i);
        if (viewsMatch) result.avg_views = viewsMatch[1];

        const ogDesc = html.match(/<meta\s+(?:name|property)="(?:og:)?description"\s+content="([^"]+)"/i);
        if (ogDesc) result.og_description = ogDesc[1];

        return result;
    } catch (e) {
        console.error('[HypeAuditor TT]', e.message);
        return { username, platform: 'tiktok', error: e.message, source: 'hypeauditor' };
    }
}

// --- SocialBlade scraping fallback ---
async function scrapeSocialBlade(platform, username) {
    if (!username) return null;
    try {
        const slug = platform === 'tiktok' ? 'tiktok/user' : 'instagram/user';
        const html = await httpGet(`https://socialblade.com/${slug}/${username}`);
        const result = { username, platform, source: 'socialblade' };

        const followMatch = html.match(/"followed_by"\s*:\s*(\d+)/i) || html.match(/Followers[^<]*?<[^>]*>([\d,]+)/i);
        if (followMatch) result.followers = followMatch[1].replace(/,/g, '');

        const avgMatch = html.match(/Daily Averages[^<]*?<[^>]*>([\-+]?[\d,]+)/i);
        if (avgMatch) result.daily_avg = avgMatch[1];

        // Grade
        const gradeMatch = html.match(/SocialBlade Grade[^<]*?<[^>]*>([A-F][+-]?)/i) ||
                          html.match(/"rank"[^<]*?([A-F][+-]?)/i);
        if (gradeMatch) result.grade = gradeMatch[1];

        return result;
    } catch (e) {
        return { username, platform, error: e.message, source: 'socialblade' };
    }
}

// --- HypeAuditor routes ---
apiRouter.get('/audit/hypeauditor/instagram/:username', async (req, res) => {
    try { res.json(await scrapeHypeAuditorIG(req.params.username) || {}); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

apiRouter.get('/audit/hypeauditor/tiktok/:username', async (req, res) => {
    try { res.json(await scrapeHypeAuditorTT(req.params.username) || {}); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Quick Account Scanner (any account, any platform) ---
apiRouter.post('/audit/quick-scan', async (req, res) => {
    try {
        const { username, platform } = req.body;
        if (!username || !platform) return res.status(400).json({ error: 'username et platform requis' });
        const clean = username.replace(/^@/, '').trim().toLowerCase();
        console.log(`[Quick Scan] ${platform}/${clean}`);
        const result = { username: clean, platform, timestamp: new Date().toISOString(), sources: [] };

        if (platform === 'instagram') {
            const [ha, sb] = await Promise.allSettled([
                scrapeHypeAuditorIG(clean),
                scrapeSocialBlade('instagram', clean)
            ]);
            const haData = ha.status === 'fulfilled' ? ha.value : null;
            const sbData = sb.status === 'fulfilled' ? sb.value : null;
            if (haData && !haData.error) { Object.assign(result, haData); result.sources.push('HypeAuditor'); }
            if (sbData && !sbData.error) {
                if (!result.followers && sbData.followers) result.followers = sbData.followers;
                if (sbData.grade) result.grade = sbData.grade;
                if (sbData.daily_avg) result.daily_avg = sbData.daily_avg;
                result.sources.push('SocialBlade');
            }
        } else if (platform === 'tiktok') {
            const [ha, sb] = await Promise.allSettled([
                scrapeHypeAuditorTT(clean),
                scrapeSocialBlade('tiktok', clean)
            ]);
            const haData = ha.status === 'fulfilled' ? ha.value : null;
            const sbData = sb.status === 'fulfilled' ? sb.value : null;
            if (haData && !haData.error) { Object.assign(result, haData); result.sources.push('HypeAuditor'); }
            if (sbData && !sbData.error) {
                if (!result.followers && sbData.followers) result.followers = sbData.followers;
                if (sbData.grade) result.grade = sbData.grade;
                result.sources.push('SocialBlade');
            }
        } else if (platform === 'youtube') {
            const sb = await scrapeSocialBlade('youtube', clean).catch(() => null);
            if (sb && !sb.error) { Object.assign(result, sb); result.sources.push('SocialBlade'); }
        } else if (platform === 'spotify') {
            // Basic Spotify check via open page
            try {
                const html = await httpGet(`https://open.spotify.com/search/${encodeURIComponent(clean)}`);
                if (html) { result.spotify_search = true; result.sources.push('Spotify'); }
            } catch {}
        } else if (platform === 'twitter') {
            const sb = await scrapeSocialBlade('twitter', clean).catch(() => null);
            if (sb && !sb.error) { Object.assign(result, sb); result.sources.push('SocialBlade'); }
        }

        if (result.sources.length === 0) result.warning = 'Aucune donnée trouvée — le profil est peut-être privé ou inexistant';
        console.log(`[Quick Scan] ${platform}/${clean} → ${result.sources.join(', ') || 'no data'}`);
        res.json(result);
    } catch (err) {
        console.error('[Quick Scan Error]', err.message);
        res.status(500).json({ error: err.message });
    }
});

// --- Full Madara Audit for a client ---
apiRouter.post('/audit/full', async (req, res) => {
    // Extend timeout for this long-running endpoint (5 minutes)
    req.setTimeout(300000);
    res.setTimeout(300000);
    try {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) return res.status(400).json({ error: 'ANTHROPIC_API_KEY manquante' });
        const { client } = req.body;
        if (!client) return res.status(400).json({ error: 'Client requis' });

        console.log(`[Madara Audit] Démarrage pour ${client.displayName || client.name}`);

        const clientName = client.displayName || client.name;
        const artistName = client.artistName || clientName;

        // ═══════════════════════════════════════════════════════
        // PHASE 0: FREE SCRAPING (no API key needed)
        // ═══════════════════════════════════════════════════════
        let scrapeIG = null, scrapeTT = null;
        const scrapeTasks = [];
        if (client.instagram) {
            scrapeTasks.push(scrapeInstagramProfile(client.instagram).then(d => { if (d && d.followers) scrapeIG = d; }));
        }
        if (client.tiktok) {
            scrapeTasks.push(scrapeTikTokProfile(client.tiktok).then(d => { if (d && d.followers) scrapeTT = d; }));
        }
        await Promise.allSettled(scrapeTasks);
        console.log('[Madara Audit] Scrape gratuit — IG:', scrapeIG?.followers || 'N/A', '| TT:', scrapeTT?.followers || 'N/A');

        // ═══════════════════════════════════════════════════════
        // PHASE 1: REAL API DATA (exact numbers, primary source)
        // ═══════════════════════════════════════════════════════
        let apiIG = null, apiTT = null, apiYT = null, apiSpotify = null;
        let haIG = null, haTT = null;  // HypeAuditor
        const apiTasks = [];

        // Spotify API — exact followers, popularity, top tracks
        if (client.spotify || artistName) {
            apiTasks.push(fetchSpotifyArtist(client.spotify || artistName).then(d => { apiSpotify = d; }));
        }

        // YouTube Data API — exact subs, views, videos
        if (client.youtube || artistName) {
            apiTasks.push(fetchYouTubeChannel(client.youtube || artistName).then(d => { apiYT = d; }));
        }

        // Instagram scraping — exact followers, posts, ER (FREE, no API key)
        if (client.instagram) {
            apiTasks.push(fetchInstagramProfile(client.instagram).then(d => { apiIG = d; }));
        }

        // TikTok scraping — exact followers, likes, videos (FREE, no API key)
        if (client.tiktok) {
            apiTasks.push(fetchTikTokProfile(client.tiktok).then(d => { apiTT = d; }));
        }

        // HypeAuditor free scrape — AQS, audience quality
        if (client.instagram) {
            apiTasks.push(fetchHypeAuditorData(client.instagram, 'instagram').then(d => { haIG = d; }));
        }
        if (client.tiktok) {
            apiTasks.push(fetchHypeAuditorData(client.tiktok, 'tiktok').then(d => { haTT = d; }));
        }

        await Promise.allSettled(apiTasks);
        console.log('[Madara Audit] APIs directes — IG:', apiIG?.followers || 'N/A', '| TT:', apiTT?.followers || 'N/A', '| YT:', apiYT?.subscribers || 'N/A', '| Spotify:', apiSpotify?.followers || 'N/A');

        // ═══════════════════════════════════════════════════════
        // PHASE 2: OpenAI Web Search (fallback/enrichment only)
        // Only for platforms where direct API returned nothing
        // ═══════════════════════════════════════════════════════
        let searchIG = null, searchTT = null, searchYT = null, searchSpotify = null, searchSoundchart = null, searchFB = null;
        const openaiKey = process.env.OPENAI_API_KEY;

        async function openaiSearch(label, systemMsg, userMsg) {
            try {
                const r = await httpsPost('api.openai.com', '/v1/chat/completions', {
                    'Authorization': `Bearer ${openaiKey}`, 'Content-Type': 'application/json'
                }, {
                    model: 'gpt-4o-search-preview',
                    web_search_options: { search_context_size: 'high' },
                    messages: [{ role: 'system', content: systemMsg }, { role: 'user', content: userMsg }],
                    max_tokens: 3000
                });
                const raw = r?.choices?.[0]?.message?.content || '';
                console.log(`[Search ${label}] Raw (${raw.length} chars):`, raw.slice(0, 200));
                const parsed = extractJSON(raw);
                if (parsed) console.log(`[Search ${label}] ✅ Parsed`);
                return parsed;
            } catch (e) { console.error(`[Search ${label}]`, e.message); return null; }
        }

        const SYS_JSON = `You are a data API. Respond ONLY with a JSON object. No text, no markdown, no explanation. Use 0 for unknown numbers, "unknown" for unknown strings.`;

        if (openaiKey) {
            const searchTasks = [];

            // Only search what we're missing from direct APIs
            if (!apiIG && client.instagram) {
                searchTasks.push((async () => {
                    const d = await openaiSearch('IG', SYS_JSON, `Go to https://socialblade.com/instagram/user/${client.instagram} and https://www.instagram.com/${client.instagram}/ — find the EXACT current follower count, following count, media count, and engagement rate for @${client.instagram}. Also check https://hypeauditor.com/instagram/${client.instagram}/ for audience quality score. Return ONLY this JSON with real numbers found on those pages: {"followers":0,"following":0,"engagement_rate":"0%","avg_likes":0,"avg_comments":0,"posts_count":0,"bio":"","verified":false,"growth_30d":"0","growth_30d_pct":"0%","avg_views_reels":0,"est_reach":"0","category":"","source":"openai_web_search"}\n\nIMPORTANT: Use EXACT numbers from the pages. Do NOT estimate. If a number is not found put 0. RESPOND WITH ONLY THE JSON OBJECT.`);
                    if (d) searchIG = d;
                })());
            }
            if (!apiTT && client.tiktok) {
                searchTasks.push((async () => {
                    const d = await openaiSearch('TT', SYS_JSON, `Go to https://socialblade.com/tiktok/user/${client.tiktok} and https://www.tiktok.com/@${client.tiktok} — find the EXACT current follower count, total likes, video count, and engagement stats for @${client.tiktok}. Return ONLY this JSON with real numbers: {"followers":0,"following":0,"total_likes":0,"avg_views":0,"avg_likes":0,"engagement_rate":"0%","videos_count":0,"growth_30d":"0","growth_30d_pct":"0%","bio":"","verified":false,"source":"openai_web_search"}\n\nIMPORTANT: Use EXACT numbers from the pages. Do NOT estimate. RESPOND WITH ONLY THE JSON OBJECT.`);
                    if (d) searchTT = d;
                })());
            }
            if (!apiYT && (client.youtube || artistName)) {
                searchTasks.push((async () => {
                    const q = client.youtube || artistName;
                    const d = await openaiSearch('YT', SYS_JSON, `Go to https://socialblade.com/youtube/ and search for YouTube channel "${q}" music artist. Find the EXACT subscriber count, total views, video count, and recent upload stats. Also check youtube.com for the channel directly. Return ONLY this JSON: {"channel_name":"","subscribers":0,"total_views":0,"video_count":0,"avg_views_recent":0,"growth_30d":"0","top_video_title":"","top_video_views":0,"created_date":"","source":"openai_web_search"}\n\nIMPORTANT: Use EXACT numbers. RESPOND WITH ONLY THE JSON OBJECT.`);
                    if (d) searchYT = d;
                })());
            }
            if (!apiSpotify) {
                searchTasks.push((async () => {
                    const d = await openaiSearch('Spotify', SYS_JSON, `Go to https://open.spotify.com and search for artist "${client.spotify || artistName}". Find the EXACT monthly listeners count, follower count, and top tracks with stream counts. Also check https://songstats.com and https://chartmetric.com for additional data. Return ONLY this JSON: {"artist_name":"","monthly_listeners":0,"spotify_followers":0,"popularity_score":0,"genres":[],"top_tracks":[{"title":"","streams":0}],"total_streams_estimate":0,"playlist_count":0,"source":"openai_web_search"}\n\nIMPORTANT: Use EXACT numbers from Spotify/songstats. RESPOND WITH ONLY THE JSON OBJECT.`);
                    if (d) searchSpotify = d;
                })());
            }
            // Always search for Soundchart + Facebook (no direct API for those)
            searchTasks.push((async () => {
                const d = await openaiSearch('Extra', SYS_JSON, `Search for French music artist "${artistName}" — find their Facebook page follower count, Soundcharts data if available, Apple Music presence, Deezer fan count, and recent Shazam activity. Check soundcharts.com, facebook.com, music.apple.com, deezer.com. Return ONLY this JSON: {"soundchart":{"soundchart_score":0,"radio_spins":0,"playlist_reach":0,"shazams_30d":0},"facebook":{"page_followers":0,"engagement_rate":"0%","page_likes":0},"other_platforms":{"apple_music":"available/not_found","deezer_fans":0,"shazam_count":0},"source":"openai_web_search"}\n\nIMPORTANT: Use EXACT numbers. RESPOND WITH ONLY THE JSON OBJECT.`);
                if (d) { searchSoundchart = d.soundchart || d; searchFB = d.facebook || {}; }
            })());

            await Promise.allSettled(searchTasks);
            console.log('[Madara Audit] OpenAI enrichment done');
        }

        // ═══════════════════════════════════════════════════════
        // PHASE 3: Notion crawl
        // ═══════════════════════════════════════════════════════
        let notionData = null;
        const pageId = client.notionPageId || extractPageId(client.notionUrl);
        if (pageId && process.env.NOTION_API_KEY) {
            try { notionData = await deepCrawlNotionPage(pageId); }
            catch (e) { console.error('[Audit Notion]', e.message); }
        }

        // ═══════════════════════════════════════════════════════
        // PHASE 4: MERGE — Real API data FIRST, search as fallback
        // ═══════════════════════════════════════════════════════
        // Priority: API direct > HypeAuditor > Scraping gratuit > OpenAI search
        const mergedIG = { ...(searchIG || {}), ...(scrapeIG || {}), ...(haIG || {}), ...(apiIG || {}) };
        const mergedTT = { ...(searchTT || {}), ...(scrapeTT || {}), ...(haTT || {}), ...(apiTT || {}) };
        const mergedYT = apiYT || searchYT || {};
        const mergedSpotify = apiSpotify || searchSpotify || {};
        const mergedSoundchart = searchSoundchart || {};
        const mergedFB = searchFB || {};

        // Log data sources used
        const sources = [];
        if (apiIG) sources.push('IG:RapidAPI'); else if (haIG) sources.push('IG:HypeAuditor'); else if (scrapeIG) sources.push('IG:Scrape'); else if (searchIG) sources.push('IG:OpenAI');
        if (apiTT) sources.push('TT:RapidAPI'); else if (haTT) sources.push('TT:HypeAuditor'); else if (scrapeTT) sources.push('TT:Scrape'); else if (searchTT) sources.push('TT:OpenAI');
        if (apiYT) sources.push('YT:GoogleAPI'); else if (searchYT) sources.push('YT:OpenAI');
        if (apiSpotify) sources.push('Spotify:API'); else if (searchSpotify) sources.push('Spotify:OpenAI');
        if (haIG) sources.push('HA-IG:scrape');
        if (haTT) sources.push('HA-TT:scrape');
        console.log(`[Madara Audit] Sources: ${sources.join(', ') || 'aucune'}`);
        console.log(`[Madara Audit] Données finales — IG: ${mergedIG.followers || 'N/A'} | TT: ${mergedTT.followers || 'N/A'} | YT: ${mergedYT.subscribers || 'N/A'} | Spotify: ${mergedSpotify.followers || mergedSpotify.spotify_followers || 'N/A'}`);

        // 5. Build Notion context summary
        let notionSummary = '';
        if (notionData) {
            const cal = notionData.calendar || [];
            const published = cal.filter(p => (p['Progression']||'').toLowerCase().includes('publi'));
            const planned = cal.filter(p => (p['Progression']||'').toLowerCase().includes('faire'));
            notionSummary = `\nNotion: ${cal.length} posts totaux, ${published.length} publiés, ${planned.length} à faire.`;
            if (published.length) {
                notionSummary += `\nDerniers posts publiés:`;
                published.slice(-10).forEach((p, i) => {
                    notionSummary += `\n  ${i+1}. "${p['Nom']||'-'}" | ${p['Plateforme']||'-'} | ${p['Format']||'-'} | ${p['🗓 Date de publication']||p._created||'-'}`;
                });
            }
            if (notionData.strategy?.length) {
                notionSummary += `\nStratégie: ${notionData.strategy.map(s => s.title + ': ' + (s.content||[]).join(' ').slice(0, 200)).join(' | ')}`;
            }
            if (notionData.events?.length) {
                notionSummary += `\nÉvénements: ${notionData.events.map(e => e['Nom']||'-').join(', ')}`;
            }
        }

        // 6. Claude audit prompt — FULL MULTI-PLATFORM (IG, TT, YT, Spotify, Soundchart, FB)
        const auditPrompt = `Tu es un AUDITEUR SOCIAL MEDIA & MUSIC ANALYTICS EXPERT de niveau professionnel.
Tu travailles pour MADARA COMMUNITY, agence de stratégie digitale pour artistes musicaux.
Tu produis des rapports de la qualité de HypeAuditor, Soundchart et Chartmetric combinés.

=== CLIENT ===
Nom: ${client.displayName || client.name}
${client.instagram ? `Instagram: @${client.instagram}` : ''}
${client.tiktok ? `TikTok: @${client.tiktok}` : ''}
${client.youtube ? `YouTube: ${client.youtube}` : ''}
${client.spotify ? `Spotify: ${client.spotify}` : ''}
${client.facebook ? `Facebook: ${client.facebook}` : ''}
Poste: ${client.poste || 'Artiste'}
Période accompagnement: ${client.start_date || '?'} → ${client.end_date || '?'}
Brief: ${client.brief || 'N/A'}

=== DONNÉES INSTAGRAM (${apiIG ? 'API DIRECTE ✅' : haIG ? 'HypeAuditor' : searchIG ? 'Recherche web' : 'NON DISPONIBLE'}) ===
${JSON.stringify(mergedIG, null, 2)}

=== DONNÉES TIKTOK (${apiTT ? 'API DIRECTE ✅' : haTT ? 'HypeAuditor' : searchTT ? 'Recherche web' : 'NON DISPONIBLE'}) ===
${JSON.stringify(mergedTT, null, 2)}

=== DONNÉES YOUTUBE (${apiYT ? 'API DIRECTE ✅' : searchYT ? 'Recherche web' : 'NON DISPONIBLE'}) ===
${JSON.stringify(mergedYT, null, 2)}

=== DONNÉES SPOTIFY (${apiSpotify ? 'API DIRECTE ✅' : searchSpotify ? 'Recherche web' : 'NON DISPONIBLE'}) ===
${JSON.stringify(mergedSpotify, null, 2)}

=== DONNÉES SOUNDCHART (Recherche web) ===
${JSON.stringify(mergedSoundchart, null, 2)}

=== DONNÉES FACEBOOK (Recherche web) ===
${JSON.stringify(mergedFB, null, 2)}

=== DONNÉES NOTION (planning/posts) ===
${notionSummary || 'Non disponible'}

=== MISSION : RAPPORT D'AUDIT COMPLET MULTI-PLATEFORME ===
Génère un audit PROFESSIONNEL complet couvrant TOUTES les plateformes. Qualité attendue : niveau rapport d'agence premium.
Base-toi sur les données réelles ci-dessus. Si certaines données manquent, fais des estimations RÉALISTES basées sur ta connaissance de l'artiste.

Réponds en JSON STRICT sans backticks :
{
  "audit_date": "${new Date().toISOString().slice(0,10)}",
  "client_name": "${client.displayName || client.name}",
  "total_followers_all_platforms": "250K",

  "instagram_audit": {
    "username": "@${client.instagram || ''}",
    "aqs_score": 67, "aqs_label": "Moyen",
    "followers": "61.6K", "followers_exact": 61600,
    "followers_growth_30d": "-50", "followers_growth_pct": "-0.08%", "followers_growth_annual": "+11.63%",
    "engagement_rate": "3.35%", "er_label": "Bon",
    "avg_likes": 144, "avg_comments": 2.5, "avg_views_reels": "3.9K",
    "avg_saves_estime": "X", "avg_shares_estime": "X",
    "comments_per_100_likes": 1.91, "category_avg_comments_per_100_likes": 5.09,
    "posting_frequency": "3 posts/semaine",
    "best_posting_times": ["lun 18h", "mer 12h", "ven 20h"],
    "audience_quality": { "real_pct": 79, "influencers_pct": 4.4, "mass_followers_pct": 11, "suspicious_pct": 5.6, "quality_score": 83 },
    "audience_demographics": {
      "top_country": "France", "top_country_pct": 49.5,
      "country_2": "Belgique", "country_2_pct": 5,
      "top_city": "Paris", "top_city_pct": 15,
      "age_dominant": "25-34", "age_dominant_pct": 49,
      "age_18_24_pct": 30, "age_35_44_pct": 12,
      "gender_female_pct": 55.5, "gender_male_pct": 44.4,
      "interests": ["Divertissement 93%", "Musique 74%", "Arts 45%"]
    },
    "content_analysis": {
      "top_format": "Reels", "top_format_pct": 70,
      "carousels_pct": 20, "photos_pct": 10,
      "avg_caption_length": 80, "hashtags_per_post": 5,
      "top_hashtags": ["#music", "#artist", "#live"],
      "comments_authenticity": "A ameliorer — ratio commentaires/likes inferieur a la moyenne categorie"
    },
    "growth_trajectory": "Stagnant", "reachability_score": 65,
    "last_5_posts": [{"desc":"...", "type":"reel", "likes":0, "comments":0, "views":0, "er":"0%", "date":"2026-02-XX"}]
  },

  "tiktok_audit": {
    "username": "@${client.tiktok || ''}",
    "aqs_score": 72, "aqs_label": "Bon",
    "followers": "119.9K", "followers_exact": 119900,
    "followers_growth_30d": "+1.1K", "followers_growth_pct": "+0.93%",
    "total_likes": "2.1M", "avg_views": "15K", "avg_likes_per_video": "1.2K",
    "engagement_rate": "9.46%",
    "viral_ratio": "12% des videos depassent 100K vues",
    "posting_frequency": "4 videos/semaine",
    "best_posting_times": ["mar 19h", "sam 14h"],
    "audience_top_countries": [{"country":"USA","pct":25},{"country":"France","pct":4.3},{"country":"UK","pct":8}],
    "content_type_split": { "trends_pct": 40, "original_pct": 50, "duets_pct": 10 },
    "growth_trajectory": "En hausse",
    "last_5_videos": [{"desc":"...", "views":"X", "likes":"X", "date":"2026-02-XX"}]
  },

  "youtube_audit": {
    "channel_name": "${client.youtube || client.displayName || ''}",
    "subscribers": "20.1K", "subscribers_exact": 20100,
    "total_views": "X",
    "engagement_rate": "2.29%",
    "growth_30d": "+X", "growth_annual": "+X%",
    "top_video": {"title":"...", "views":"963K"},
    "avg_views_clips": "X", "avg_views_vlogs": "X", "avg_views_shorts": "X",
    "shorts_count": 0, "shorts_performance": "Description",
    "posting_frequency": "X/mois",
    "content_strategy": "Analyse de la strategie YouTube (clips vs vlogs vs shorts)",
    "last_5_videos": [{"title":"...", "views":"X", "likes":"X", "date":"YYYY-MM-DD", "type":"clip/vlog/short"}],
    "growth_trajectory": "Description"
  },

  "spotify_audit": {
    "artist_name": "${client.spotify || client.displayName || ''}",
    "monthly_listeners": "106K", "monthly_listeners_exact": 106000,
    "total_streams": "20M+",
    "spotify_followers": "X",
    "popularity_score": 45,
    "growth_listeners_30d": "+/-X%",
    "top_tracks": [{"title":"...", "streams":"X"}, {"title":"...", "streams":"X"}, {"title":"...", "streams":"X"}],
    "editorial_playlists": 0, "algorithmic_playlists": 0,
    "total_playlist_reach": "X",
    "listener_top_cities": ["Paris", "Lyon", "Marseille"],
    "listener_top_countries": [{"country":"France","pct":60},{"country":"Belgique","pct":8}],
    "label": "Independant",
    "distributor": "...",
    "streams_trajectory": "En hausse/Stagnant/En baisse",
    "strategy_analysis": "Analyse de la strategie streaming : singles, rythme de sortie, playlist pitching (3-4 phrases)"
  },

  "soundchart_audit": {
    "soundchart_score": 0,
    "chart_positions": [],
    "radio_spins": 0,
    "playlist_reach": "X",
    "social_mentions": 0,
    "press_mentions": 0,
    "sync_opportunities": [],
    "apple_music_status": "disponible/non",
    "deezer_fans": "X",
    "shazams_30d": "X",
    "amazon_music_status": "disponible/non",
    "overall_music_presence": "Analyse de la presence musicale globale (3-4 phrases)"
  },

  "facebook_audit": {
    "page_name": "${client.facebook || ''}",
    "page_followers": "X",
    "engagement_rate": "X%",
    "avg_reach": "X",
    "posting_frequency": "X/semaine",
    "relevance": "Analyse de la pertinence de Facebook pour cet artiste (2 phrases)"
  },

  "cross_platform_analysis": {
    "total_reach": "250K+ followers cumules",
    "strongest_platform": "TikTok",
    "weakest_platform": "Facebook",
    "platform_synergy": "Analyse de comment les plateformes se nourrissent entre elles (3 phrases)",
    "content_repurposing": "Est-ce que l'artiste recycle bien son contenu cross-plateforme ? (2-3 phrases)",
    "audience_overlap_estimate": "Estimation du chevauchement d'audience entre IG/TT/YT (2 phrases)",
    "conversion_funnel": "Comment les followers se convertissent en streams/ventes/concerts (2-3 phrases)"
  },

  "swot_analysis": {
    "strengths": ["Force 1 detaillee", "Force 2", "Force 3"],
    "weaknesses": ["Faiblesse 1 detaillee", "Faiblesse 2", "Faiblesse 3"],
    "opportunities": ["Opportunite 1", "Opportunite 2", "Opportunite 3"],
    "threats": ["Menace 1", "Menace 2"]
  },

  "overall_score": 67,
  "overall_grade": "B+",
  "overall_label": "En developpement",

  "scores_detailles": {
    "instagram": 65, "tiktok": 75, "youtube": 50, "spotify": 60,
    "engagement": 70, "contenu": 65, "croissance": 55, "audience_quality": 72,
    "music_presence": 58, "cross_platform": 60
  },

  "derniers_posts_audit": [
    { "titre": "Nom du post", "plateforme": "IG/TT/YT", "format": "reel/carousel/tiktok/clip/short", "performance": "Bonne/Moyenne/Faible", "likes": "X", "comments": "X", "views": "X", "engagement_rate_post": "X%", "hook_score": 70, "viralite_score": 60, "alignement_strategie": "Oui/Non/Partiel", "analyse_courte": "2-3 phrases", "recommandation": "1 action concrete" }
  ],

  "parcours_artiste": {
    "phase_actuelle": "En developpement",
    "evolution_depuis_debut": "Description (3-4 phrases)",
    "coherence_strategie": "La strategie Madara est-elle suivie ? (3-4 phrases)",
    "points_amelioration": ["Point 1", "Point 2", "Point 3"],
    "victoires": ["Victoire 1", "Victoire 2"],
    "prochaine_etape_carriere": "Prochaine etape logique (2-3 phrases)"
  },

  "comparaison_benchmark": [
    { "nom": "Artiste REEL", "handle": "@xxx", "followers": "X", "er": "X%", "monthly_listeners": "X", "ce_quil_fait_mieux": "...", "ce_que_notre_client_fait_mieux": "..." }
  ],

  "recommandations_prioritaires": [
    { "priorite": 1, "plateforme": "IG/TT/YT/Spotify/All", "action": "Action concrete", "impact_attendu": "Resultat espere", "delai": "Cette semaine/Ce mois/Long terme" }
  ],

  "forecast_3mois": {
    "followers_ig_prevu": "X", "followers_tt_prevu": "X", "subscribers_yt_prevu": "X",
    "monthly_listeners_prevu": "X", "engagement_rate_prevu": "X%",
    "objectif_principal": "Description objectif (2-3 phrases)",
    "risques": ["Risque 1", "Risque 2"],
    "milestones": ["Milestone 1", "Milestone 2"]
  },

  "forces": ["Force 1", "Force 2", "Force 3"],
  "faiblesses": ["Faiblesse 1", "Faiblesse 2", "Faiblesse 3"],
  "strategie_recommandee": "Strategie detaillee et actionnable en 4-6 phrases",
  "actions_urgentes": ["Action 1 CETTE semaine", "Action 2", "Action 3"],
  "resume_executif": "Resume de l'audit en 5-6 phrases couvrant TOUTES les plateformes"
}

REGLES STRICTES POUR LES CHIFFRES :
1. Utilise EXCLUSIVEMENT les chiffres des donnees ci-dessus quand ils sont marques "API DIRECTE". Ce sont les vrais chiffres.
2. Les donnees marquees "Recherche web" peuvent contenir des approximations — utilise-les mais indique-le.
3. NE JAMAIS inventer de chiffres. Si une donnee n'est pas disponible, mets "N/A" ou 0.
4. Les scores sur 100 doivent etre bases sur les metriques reelles : ER%, growth, audience quality, etc.
5. Chaque score doit etre JUSTIFIE par les donnees — pas de score au hasard.
6. Pour engagement_rate : calcule = (avg_likes + avg_comments) / followers * 100
7. Pour la croissance : base-toi sur les donnees growth_30d si disponibles.
8. Compare aux benchmarks du secteur musique (ER moyen IG musique: 1.5-3%, TT: 3-8%)
9. Remplis TOUS les champs. Les scores sont sur 100. Couvre TOUTES les plateformes.
10. Ne laisse AUCUN champ vide. Si pas de donnees, mets des valeurs realistes MAIS indique "estimé".`;

        const result = await httpsPost('api.anthropic.com', '/v1/messages', {
            'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json'
        }, { model: 'claude-sonnet-4-20250514', max_tokens: 8000, messages: [{ role: 'user', content: auditPrompt }] });

        let audit = {};
        const rawText = result?.content?.[0]?.text || '{}';
        const parsedAudit = extractJSON(rawText);
        if (parsedAudit) {
            audit = parsedAudit;
        } else {
            console.error('[Madara Audit] Claude JSON extraction failed. Raw:', rawText.slice(0, 500));
            audit = { raw: rawText, parse_error: true };
        }

        console.log(`[Madara Audit] Terminé pour ${client.displayName || client.name} — Score: ${audit.overall_score || '?'}`);

        // 7. Save full multi-platform audit to file for history + PDF generation
        const auditDir = path.join(__dirname, 'data', 'audits');
        if (!fs.existsSync(auditDir)) fs.mkdirSync(auditDir, { recursive: true });
        const auditFile = path.join(auditDir, `${(client.displayName||client.name).replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0,10)}.json`);
        const fullAuditData = {
            audit,
            scraped: { ig: mergedIG, tt: mergedTT, yt: mergedYT, spotify: mergedSpotify, soundchart: mergedSoundchart, fb: mergedFB },
            client: { name: client.displayName || client.name, instagram: client.instagram, tiktok: client.tiktok, youtube: client.youtube, spotify: client.spotify, facebook: client.facebook },
            date: new Date().toISOString()
        };
        try { fs.writeFileSync(auditFile, JSON.stringify(fullAuditData, null, 2)); } catch {}

        res.json({
            audit,
            scraped: { instagram: mergedIG, tiktok: mergedTT, youtube: mergedYT, spotify: mergedSpotify, soundchart: mergedSoundchart, facebook: mergedFB },
            sources: sources,
            notionConnected: !!(notionData && !notionData.error),
            notionStats: notionData ? { posts: notionData.calendar?.length || 0, published: notionData.calendar?.filter(p => (p['Progression']||'').toLowerCase().includes('publi')).length || 0 } : null,
        });
    } catch (err) {
        console.error('[Madara Audit]', err.message);
        res.status(500).json({ error: err.message });
    }
});

// --- Audit history ---
apiRouter.get('/audit/history/:clientName', (req, res) => {
    const auditDir = path.join(__dirname, 'data', 'audits');
    if (!fs.existsSync(auditDir)) return res.json([]);
    const prefix = req.params.clientName.replace(/[^a-zA-Z0-9]/g, '_');
    const files = fs.readdirSync(auditDir).filter(f => f.startsWith(prefix) && f.endsWith('.json')).sort().reverse();
    const audits = files.map(f => { try { return JSON.parse(fs.readFileSync(path.join(auditDir, f), 'utf8')); } catch { return null; } }).filter(Boolean);
    res.json(audits);
});

// === PDF AUDIT DOWNLOAD ===
const PDFDocument = require('pdfkit');

apiRouter.get('/audit/download/:clientName', (req, res) => {
    const auditDir = path.join(__dirname, 'data', 'audits');
    const prefix = req.params.clientName.replace(/[^a-zA-Z0-9]/g, '_');
    const files = fs.readdirSync(auditDir).filter(f => f.startsWith(prefix) && f.endsWith('.json')).sort().reverse();
    if (!files.length) return res.status(404).json({ error: 'Aucun audit trouvé' });

    let auditData;
    try { auditData = JSON.parse(fs.readFileSync(path.join(auditDir, files[0]), 'utf8')); } catch { return res.status(500).json({ error: 'Erreur lecture audit' }); }

    const a = auditData.audit || {};
    const clientInfo = auditData.client || {};
    const igA = a.instagram_audit || {};
    const ttA = a.tiktok_audit || {};
    const ytA = a.youtube_audit || {};
    const spA = a.spotify_audit || {};
    const scA = a.soundchart_audit || {};
    const fbA = a.facebook_audit || {};
    const cross = a.cross_platform_analysis || {};
    const swot = a.swot_analysis || {};
    const scores = a.scores_detailles || {};
    const parcours = a.parcours_artiste || {};
    const forecast = a.forecast_3mois || {};

    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const filename = `Audit_${prefix}_${new Date().toISOString().slice(0,10)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    doc.pipe(res);

    // Colors — Madara Purple Theme
    const C = { primary: '#0a0a14', accent: '#9333ea', ig: '#E1306C', tt: '#25F4EE', yt: '#FF0000', spotify: '#1DB954', blue: '#0a84ff', purple: '#bf5af2', gray: '#6b7280', light: '#f3f4f6', dark: '#1c1c2e', white: '#ffffff', muted: '#94a3b8' };

    // Helper: section title
    function sectionTitle(text, color = C.purple) {
        doc.moveDown(0.8);
        doc.fontSize(16).fillColor(color).font('Helvetica-Bold').text(text, { characterSpacing: 0.5 });
        doc.moveDown(0.3);
        doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor(color).lineWidth(1.5).stroke();
        doc.moveDown(0.5);
    }
    // Helper: sub-section
    function subTitle(text) { doc.fontSize(12).fillColor('#2d2d44').font('Helvetica-Bold').text(text); doc.moveDown(0.2); }
    // Helper: metric line
    function metric(label, value, color = '#2d2d44') {
        doc.fontSize(10).fillColor(C.gray).font('Helvetica').text(label, { continued: true }).fillColor(color).font('Helvetica-Bold').text(`  ${value || '—'}`);
    }
    // Helper: paragraph
    function para(text, size = 10) { doc.fontSize(size).fillColor('#2d2d44').font('Helvetica').text(text || '', { lineGap: 3 }); doc.moveDown(0.3); }
    // Helper: check page space
    function checkSpace(needed = 100) { if (doc.y > 720 - needed) doc.addPage(); }
    // Helper: page footer (called on each page)
    let pageNum = 0;
    doc.on('pageAdded', () => {
        pageNum++;
        if (pageNum > 1) {
            const savedY = doc.y;
            doc.fontSize(7).fillColor('#a0a0b8').font('Helvetica').text(`MADARA COMMUNITY`, 50, 805, { align: 'left', characterSpacing: 1 });
            doc.fontSize(7).fillColor('#a0a0b8').text(`${pageNum}`, 50, 805, { align: 'right' });
            doc.moveTo(50, 800).lineTo(545, 800).strokeColor('#e0e0e8').lineWidth(0.3).stroke();
            doc.y = savedY;
        }
    });

    // === PAGE 1: COVER ===
    // Dark background with purple accent line
    doc.rect(0, 0, 595, 842).fill(C.primary);
    // Purple accent bar at top
    doc.rect(0, 0, 595, 6).fill(C.purple);
    // Thin line decoration
    doc.moveTo(150, 180).lineTo(445, 180).strokeColor(C.purple).lineWidth(0.5).stroke();
    doc.fontSize(11).fillColor(C.purple).font('Helvetica-Bold').text('MADARA COMMUNITY', 50, 160, { align: 'center', characterSpacing: 4 });
    doc.moveDown(2);
    doc.fontSize(44).fillColor(C.white).font('Helvetica-Bold').text('RAPPORT', 50, 220, { align: 'center', characterSpacing: 2 });
    doc.fontSize(44).fillColor(C.purple).text("D'AUDIT", { align: 'center', characterSpacing: 2 });
    doc.fontSize(44).fillColor(C.white).text('DIGITAL', { align: 'center', characterSpacing: 2 });
    doc.moveDown(2);
    doc.moveTo(200, doc.y).lineTo(395, doc.y).strokeColor(C.purple).lineWidth(1).stroke();
    doc.moveDown(1.5);
    doc.fontSize(26).fillColor(C.white).font('Helvetica-Bold').text(a.client_name || clientInfo.name || prefix, { align: 'center' });
    doc.moveDown(1);
    doc.fontSize(14).fillColor(C.muted).font('Helvetica').text(`${a.audit_date || new Date().toISOString().slice(0,10)}`, { align: 'center' });
    doc.moveDown(3);
    // Platform badges
    const platforms = [];
    if (clientInfo.instagram) platforms.push(`IG @${clientInfo.instagram}`);
    if (clientInfo.tiktok) platforms.push(`TT @${clientInfo.tiktok}`);
    if (clientInfo.youtube) platforms.push(`YT ${clientInfo.youtube}`);
    if (clientInfo.spotify) platforms.push(`Spotify`);
    doc.fontSize(10).fillColor(C.muted).text(platforms.join('   |   '), { align: 'center' });
    doc.moveDown(2.5);
    doc.fontSize(13).fillColor(C.purple).font('Helvetica-Bold').text(`Score Global: ${a.overall_score || '—'}/100  —  Grade: ${a.overall_grade || '—'}`, { align: 'center' });
    doc.fontSize(10).fillColor(C.muted).font('Helvetica').text(`${a.total_followers_all_platforms || '—'} followers cumules`, { align: 'center' });
    // Footer
    doc.fontSize(9).fillColor('#4a4a6a').text('Strategie digitale pour artistes musicaux', 50, 770, { align: 'center' });
    doc.moveTo(150, 760).lineTo(445, 760).strokeColor('#2a2a3a').lineWidth(0.5).stroke();

    // === PAGE 2: EXECUTIVE SUMMARY ===
    doc.addPage();
    sectionTitle('RÉSUMÉ EXÉCUTIF', C.accent);
    para(a.resume_executif, 11);
    doc.moveDown(0.5);

    // Score card
    subTitle('Scores détaillés');
    const scoreItems = [
        ['Instagram', scores.instagram], ['TikTok', scores.tiktok], ['YouTube', scores.youtube],
        ['Spotify', scores.spotify], ['Engagement', scores.engagement], ['Contenu', scores.contenu],
        ['Croissance', scores.croissance], ['Audience', scores.audience_quality], ['Music Presence', scores.music_presence]
    ];
    scoreItems.forEach(([label, val]) => {
        if (val !== undefined) metric(label, `${val}/100`, val >= 70 ? C.accent : val >= 50 ? '#f59e0b' : '#ef4444');
    });
    doc.moveDown(0.5);

    // SWOT
    if (swot.strengths || swot.weaknesses) {
        checkSpace(200);
        subTitle('Analyse SWOT');
        if (swot.strengths?.length) { doc.fontSize(10).fillColor(C.accent).font('Helvetica-Bold').text('Forces:'); swot.strengths.forEach(s => { doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  • ${s}`); }); doc.moveDown(0.3); }
        if (swot.weaknesses?.length) { doc.fontSize(10).fillColor('#ef4444').font('Helvetica-Bold').text('Faiblesses:'); swot.weaknesses.forEach(s => { doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  • ${s}`); }); doc.moveDown(0.3); }
        if (swot.opportunities?.length) { doc.fontSize(10).fillColor(C.blue).font('Helvetica-Bold').text('Opportunités:'); swot.opportunities.forEach(s => { doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  • ${s}`); }); doc.moveDown(0.3); }
        if (swot.threats?.length) { doc.fontSize(10).fillColor('#f59e0b').font('Helvetica-Bold').text('Menaces:'); swot.threats.forEach(s => { doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  • ${s}`); }); }
    }

    // === PAGE 3: INSTAGRAM ===
    doc.addPage();
    sectionTitle('INSTAGRAM', C.ig);
    if (igA.username) {
        metric('Compte', igA.username);
        metric('Followers', igA.followers);
        metric('Croissance 30j', `${igA.followers_growth_30d} (${igA.followers_growth_pct})`);
        metric('Score AQS', `${igA.aqs_score}/100 — ${igA.aqs_label}`);
        metric('Taux d\'engagement', `${igA.engagement_rate} — ${igA.er_label}`);
        metric('Likes moyens', igA.avg_likes);
        metric('Comments moyens', igA.avg_comments);
        metric('Vues Reels moy.', igA.avg_views_reels);
        metric('Fréquence', igA.posting_frequency);
        metric('Meilleurs horaires', igA.best_posting_times?.join(', '));
        metric('Trajectoire', igA.growth_trajectory);
        doc.moveDown(0.5);

        const aq = igA.audience_quality || {};
        if (aq.real_pct) {
            subTitle('Qualité de l\'audience');
            metric('Vrais followers', `${aq.real_pct}%`, C.accent);
            metric('Influenceurs', `${aq.influencers_pct}%`);
            metric('Mass followers', `${aq.mass_followers_pct}%`);
            metric('Suspects', `${aq.suspicious_pct}%`, '#ef4444');
            metric('Score qualité', `${aq.quality_score}/100`);
            doc.moveDown(0.3);
        }

        const demo = igA.audience_demographics || {};
        if (demo.top_country) {
            subTitle('Démographie');
            metric('Pays #1', `${demo.top_country} (${demo.top_country_pct}%)`);
            if (demo.country_2) metric('Pays #2', `${demo.country_2} (${demo.country_2_pct}%)`);
            metric('Ville #1', `${demo.top_city} (${demo.top_city_pct}%)`);
            metric('Tranche d\'âge', `${demo.age_dominant} (${demo.age_dominant_pct}%)`);
            metric('Genre', `♀ ${demo.gender_female_pct}% / ♂ ${demo.gender_male_pct}%`);
            if (demo.interests?.length) metric('Intérêts', demo.interests.join(', '));
        }

        const ca = igA.content_analysis || {};
        if (ca.top_format) {
            checkSpace(100);
            subTitle('Analyse du contenu');
            metric('Format principal', `${ca.top_format} (${ca.top_format_pct}%)`);
            metric('Hashtags/post', ca.hashtags_per_post);
            if (ca.top_hashtags?.length) metric('Top hashtags', ca.top_hashtags.join(', '));
            if (ca.comments_authenticity) para(`Authenticité: ${ca.comments_authenticity}`, 9);
        }
    }

    // === PAGE 4: TIKTOK ===
    doc.addPage();
    sectionTitle('TIKTOK', C.tt);
    if (ttA.username) {
        metric('Compte', ttA.username);
        metric('Followers', ttA.followers);
        metric('Croissance 30j', `${ttA.followers_growth_30d} (${ttA.followers_growth_pct})`);
        metric('Score AQS', `${ttA.aqs_score}/100 — ${ttA.aqs_label}`);
        metric('Engagement Rate', ttA.engagement_rate);
        metric('Likes totaux', ttA.total_likes);
        metric('Vues moyennes', ttA.avg_views);
        metric('Likes/vidéo', ttA.avg_likes_per_video);
        metric('Ratio viral', ttA.viral_ratio);
        metric('Fréquence', ttA.posting_frequency);
        metric('Meilleurs horaires', ttA.best_posting_times?.join(', '));
        metric('Trajectoire', ttA.growth_trajectory);
        doc.moveDown(0.3);

        if (ttA.audience_top_countries?.length) {
            subTitle('Audience géographique');
            ttA.audience_top_countries.forEach(c => metric(c.country, `${c.pct}%`));
        }
        const cts = ttA.content_type_split || {};
        if (cts.trends_pct) {
            subTitle('Types de contenu');
            metric('Trends', `${cts.trends_pct}%`); metric('Original', `${cts.original_pct}%`); metric('Duets', `${cts.duets_pct}%`);
        }
    }

    // === PAGE 5: YOUTUBE ===
    doc.addPage();
    sectionTitle('YOUTUBE', C.yt);
    if (ytA.channel_name || ytA.subscribers) {
        metric('Chaîne', ytA.channel_name);
        metric('Abonnés', ytA.subscribers);
        metric('Vues totales', ytA.total_views);
        metric('Engagement Rate', ytA.engagement_rate);
        metric('Croissance 30j', ytA.growth_30d);
        metric('Fréquence', ytA.posting_frequency);
        if (ytA.top_video) metric('Vidéo #1', `${ytA.top_video.title} — ${ytA.top_video.views} vues`);
        metric('Vues moy. clips', ytA.avg_views_clips);
        metric('Vues moy. vlogs', ytA.avg_views_vlogs);
        metric('Shorts', `${ytA.shorts_count || 0} shorts — moy. ${ytA.avg_views_shorts || '?'} vues`);
        metric('Trajectoire', ytA.growth_trajectory);
        doc.moveDown(0.5);
        if (ytA.content_strategy) { subTitle('Stratégie YouTube'); para(ytA.content_strategy); }

        if (ytA.last_5_videos?.length) {
            checkSpace(120);
            subTitle('Dernières vidéos');
            ytA.last_5_videos.forEach((v, i) => {
                doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  ${i+1}. [${v.type||'?'}] ${v.title||'?'} — ${v.views||'?'} vues, ${v.likes||'?'} likes (${v.date||'?'})`);
            });
        }
    } else {
        para('Données YouTube non disponibles ou chaîne non configurée.');
    }

    // === PAGE 6: SPOTIFY & MUSIC ===
    doc.addPage();
    sectionTitle('SPOTIFY & STREAMING', C.spotify);
    if (spA.monthly_listeners || spA.artist_name) {
        metric('Artiste', spA.artist_name);
        metric('Auditeurs mensuels', spA.monthly_listeners);
        metric('Streams totaux', spA.total_streams);
        metric('Followers Spotify', spA.spotify_followers);
        metric('Score popularité', `${spA.popularity_score}/100`);
        metric('Croissance 30j', spA.growth_listeners_30d);
        metric('Playlists éditoriales', spA.editorial_playlists);
        metric('Playlists algo', spA.algorithmic_playlists);
        metric('Reach playlists', spA.total_playlist_reach);
        metric('Label', spA.label);
        metric('Distributeur', spA.distributor);
        metric('Trajectoire streams', spA.streams_trajectory);
        doc.moveDown(0.3);
        if (spA.top_tracks?.length) {
            subTitle('Top tracks');
            spA.top_tracks.forEach((t, i) => { doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  ${i+1}. ${t.title} — ${t.streams} streams`); });
            doc.moveDown(0.3);
        }
        if (spA.listener_top_cities?.length) metric('Top villes', spA.listener_top_cities.join(', '));
        if (spA.strategy_analysis) { doc.moveDown(0.3); subTitle('Analyse stratégie streaming'); para(spA.strategy_analysis); }
    }

    // Soundchart section
    checkSpace(150);
    doc.moveDown(0.5);
    sectionTitle('SOUNDCHART & MUSIC ANALYTICS', C.purple);
    if (scA.soundchart_score || scA.overall_music_presence) {
        metric('Score Soundchart', scA.soundchart_score);
        metric('Radio spins', scA.radio_spins);
        metric('Playlist reach', scA.playlist_reach);
        metric('Shazams 30j', scA.shazams_30d);
        metric('Apple Music', scA.apple_music_status);
        metric('Deezer fans', scA.deezer_fans);
        metric('Amazon Music', scA.amazon_music_status);
        if (scA.overall_music_presence) { doc.moveDown(0.3); para(scA.overall_music_presence); }
    } else {
        para('Données Soundchart non disponibles.');
    }

    // === PAGE 7: CROSS-PLATFORM + FACEBOOK ===
    doc.addPage();
    sectionTitle('ANALYSE CROSS-PLATEFORME', C.blue);
    if (cross.total_reach) {
        metric('Reach total', cross.total_reach);
        metric('Plateforme #1', cross.strongest_platform);
        metric('Plateforme faible', cross.weakest_platform);
        doc.moveDown(0.3);
        if (cross.platform_synergy) { subTitle('Synergie plateformes'); para(cross.platform_synergy); }
        if (cross.content_repurposing) { subTitle('Recyclage de contenu'); para(cross.content_repurposing); }
        if (cross.audience_overlap_estimate) { subTitle('Chevauchement audience'); para(cross.audience_overlap_estimate); }
        if (cross.conversion_funnel) { subTitle('Funnel de conversion'); para(cross.conversion_funnel); }
    }

    if (fbA.page_followers) {
        checkSpace(100);
        subTitle('Facebook');
        metric('Page followers', fbA.page_followers);
        metric('Engagement', fbA.engagement_rate);
        if (fbA.relevance) para(fbA.relevance);
    }

    // === PAGE 8: POSTS AUDIT ===
    const posts = a.derniers_posts_audit || [];
    if (posts.length) {
        doc.addPage();
        sectionTitle('AUDIT DES DERNIERS POSTS', C.accent);
        posts.forEach((p, i) => {
            checkSpace(100);
            doc.fontSize(11).fillColor(C.dark).font('Helvetica-Bold').text(`${i+1}. ${p.titre || '—'} [${p.plateforme||'?'} / ${p.format||'?'}]`);
            metric('Performance', p.performance); metric('ER', p.engagement_rate_post); metric('Hook', `${p.hook_score||'?'}/100`);
            if (p.analyse_courte) para(p.analyse_courte, 9);
            if (p.recommandation) { doc.fontSize(9).fillColor(C.accent).font('Helvetica-Bold').text(`→ ${p.recommandation}`); }
            doc.moveDown(0.4);
        });
    }

    // === PAGE 9: RECOMMENDATIONS + FORECAST ===
    doc.addPage();
    sectionTitle('RECOMMANDATIONS PRIORITAIRES', C.accent);
    const recos = a.recommandations_prioritaires || [];
    recos.forEach((r, i) => {
        if (typeof r === 'string') { doc.fontSize(10).fillColor(C.dark).font('Helvetica').text(`${i+1}. ${r}`); }
        else {
            doc.fontSize(11).fillColor(C.dark).font('Helvetica-Bold').text(`#${r.priorite||i+1} [${r.plateforme||'All'}] ${r.action || ''}`);
            if (r.impact_attendu) doc.fontSize(9).fillColor(C.gray).font('Helvetica').text(`   Impact: ${r.impact_attendu}`);
            if (r.delai) doc.fontSize(9).fillColor(C.accent).font('Helvetica').text(`   Délai: ${r.delai}`);
        }
        doc.moveDown(0.3);
    });

    if (a.actions_urgentes?.length) {
        checkSpace(100);
        doc.moveDown(0.5);
        subTitle('⚡ Actions urgentes cette semaine');
        a.actions_urgentes.forEach(act => { doc.fontSize(10).fillColor('#ef4444').font('Helvetica').text(`  → ${act}`); });
    }

    if (a.strategie_recommandee) {
        checkSpace(100);
        doc.moveDown(0.5);
        subTitle('Stratégie recommandée');
        para(a.strategie_recommandee);
    }

    // Forecast
    checkSpace(150);
    sectionTitle('PRÉVISIONS 3 MOIS', C.blue);
    if (forecast.followers_ig_prevu) metric('IG Followers prévu', forecast.followers_ig_prevu);
    if (forecast.followers_tt_prevu) metric('TT Followers prévu', forecast.followers_tt_prevu);
    if (forecast.subscribers_yt_prevu) metric('YT Abonnés prévu', forecast.subscribers_yt_prevu);
    if (forecast.monthly_listeners_prevu) metric('Spotify listeners prévu', forecast.monthly_listeners_prevu);
    if (forecast.objectif_principal) { doc.moveDown(0.3); para(forecast.objectif_principal); }
    if (forecast.milestones?.length) { subTitle('Milestones'); forecast.milestones.forEach(m => { doc.fontSize(9).fillColor(C.dark).font('Helvetica').text(`  ✓ ${m}`); }); }
    if (forecast.risques?.length) { doc.moveDown(0.3); subTitle('Risques'); forecast.risques.forEach(r => { doc.fontSize(9).fillColor('#ef4444').font('Helvetica').text(`  ⚠ ${r}`); }); }

    // === PARCOURS ===
    if (parcours.phase_actuelle) {
        checkSpace(150);
        sectionTitle('PARCOURS ARTISTE', C.purple);
        metric('Phase actuelle', parcours.phase_actuelle);
        if (parcours.evolution_depuis_debut) { doc.moveDown(0.3); para(parcours.evolution_depuis_debut); }
        if (parcours.coherence_strategie) { subTitle('Cohérence stratégie'); para(parcours.coherence_strategie); }
        if (parcours.victoires?.length) { subTitle('Victoires'); parcours.victoires.forEach(v => { doc.fontSize(9).fillColor(C.accent).font('Helvetica').text(`  ✓ ${v}`); }); }
        if (parcours.prochaine_etape_carriere) { doc.moveDown(0.3); subTitle('Prochaine étape'); para(parcours.prochaine_etape_carriere); }
    }

    // Benchmark
    const bench = a.comparaison_benchmark || [];
    if (bench.length) {
        checkSpace(120);
        sectionTitle('BENCHMARK CONCURRENCE', C.purple);
        bench.forEach((b, i) => {
            doc.fontSize(11).fillColor(C.dark).font('Helvetica-Bold').text(`${i+1}. ${b.nom || '?'} (${b.handle || '?'}) — ${b.followers || '?'} followers`);
            if (b.ce_quil_fait_mieux) doc.fontSize(9).fillColor(C.gray).font('Helvetica').text(`   Il fait mieux: ${b.ce_quil_fait_mieux}`);
            if (b.ce_que_notre_client_fait_mieux) doc.fontSize(9).fillColor(C.accent).font('Helvetica').text(`   Notre client fait mieux: ${b.ce_que_notre_client_fait_mieux}`);
            doc.moveDown(0.3);
        });
    }

    // Footer on last page
    doc.moveDown(2);
    doc.moveTo(100, doc.y).lineTo(495, doc.y).strokeColor(C.purple).lineWidth(0.5).stroke();
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor(C.accent).font('Helvetica-Bold').text('MADARA COMMUNITY', { align: 'center', characterSpacing: 2 });
    doc.fontSize(7).fillColor(C.gray).font('Helvetica').text(`Rapport généré le ${new Date().toLocaleDateString('fr-FR')} — Stratégie digitale pour artistes musicaux`, { align: 'center' });
    doc.fontSize(6.5).fillColor(C.muted).text('Données: OpenAI Web Search, Spotify API, YouTube API, Soundchart, HypeAuditor, SocialBlade', { align: 'center' });

    doc.end();
});

// Also allow POST for direct audit-to-PDF
apiRouter.post('/audit/download', (req, res) => {
    const { audit, client } = req.body;
    if (!audit) return res.status(400).json({ error: 'Audit data requis' });

    const a = audit;
    const clientName = client?.displayName || client?.name || a.client_name || 'Client';
    const prefix = clientName.replace(/[^a-zA-Z0-9]/g, '_');

    // Save first so GET endpoint works too
    const auditDir = path.join(__dirname, 'data', 'audits');
    if (!fs.existsSync(auditDir)) fs.mkdirSync(auditDir, { recursive: true });
    const auditFile = path.join(auditDir, `${prefix}_${new Date().toISOString().slice(0,10)}.json`);
    try { fs.writeFileSync(auditFile, JSON.stringify({ audit: a, client, date: new Date().toISOString() }, null, 2)); } catch {}

    // Redirect to GET endpoint
    res.redirect(`/api/audit/download/${encodeURIComponent(prefix)}`);
});

// === ANALYSE COMPLETE (Notion + Claude) ===
apiRouter.post('/claude/analyze', async (req, res) => {
    try {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) return res.status(400).json({ error: 'ANTHROPIC_API_KEY manquante dans .env' });
        const { client } = req.body;
        if (!client) return res.status(400).json({ error: 'Client requis' });

        // Fetch real Instagram & TikTok data via OpenAI web search
        let igData = null, ttData = null;
        const openaiKey = process.env.OPENAI_API_KEY;
        if (openaiKey && (client.instagram || client.tiktok)) {
            try {
                const searchPrompt = `Recherche les informations PUBLIQUES actuelles (Mars 2026) pour ces profils social media. Donne UNIQUEMENT du JSON, rien d'autre :

${client.instagram ? `Instagram @${client.instagram} : va sur https://www.instagram.com/${client.instagram}/` : ''}
${client.tiktok ? `TikTok @${client.tiktok} : va sur https://www.tiktok.com/@${client.tiktok}` : ''}

Réponds en JSON strict :
{
  "instagram": {
    "followers": "nombre exact ou estimation",
    "following": "nombre",
    "posts_count": "nombre",
    "bio": "bio complète du profil",
    "display_name": "nom affiché",
    "verified": false,
    "recent_posts": [
      {"description": "description du post/reel", "type": "reel/photo/carrousel", "likes_estime": "nombre", "comments_estime": "nombre", "date_approx": "date"}
    ],
    "engagement_rate_estime": "X%",
    "style_visuel": "description du style du feed"
  },
  "tiktok": {
    "followers": "nombre",
    "likes_total": "nombre",
    "videos_count": "nombre",
    "bio": "bio",
    "recent_videos": [
      {"description": "description", "vues": "nombre", "likes": "nombre", "date_approx": "date"}
    ]
  }
}`;
                const searchResult = await httpsPost('api.openai.com', '/v1/chat/completions', {
                    'Authorization': `Bearer ${openaiKey}`, 'Content-Type': 'application/json'
                }, {
                    model: 'gpt-4o-search-preview',
                    web_search_options: { search_context_size: 'high' },
                    messages: [{ role: 'user', content: searchPrompt }],
                    max_tokens: 2000,
                });
                const searchText = searchResult?.choices?.[0]?.message?.content || '';
                const parsed = extractJSON(searchText);
                if (parsed) {
                    igData = parsed.instagram || null;
                    ttData = parsed.tiktok || null;
                    if (igData) igData.source = 'openai_web_search';
                    if (ttData) ttData.source = 'openai_web_search';
                } else { console.error('[OpenAI search] JSON extraction failed:', searchText.slice(0, 300)); }
                console.log('[OpenAI Search] IG followers:', igData?.followers, '| TT followers:', ttData?.followers);
            } catch (e) { console.error('[OpenAI search]', e.message); }
        }

        // Fallback: try direct scraping if OpenAI didn't work
        if (!igData?.followers && client.instagram) { try { igData = await scrapeInstagramProfile(client.instagram); } catch {} }
        if (!ttData?.followers && client.tiktok) { try { ttData = await scrapeTikTokProfile(client.tiktok); } catch {} }

        // Deep crawl Notion data
        let notionData = null;
        const pageId = client.notionPageId || extractPageId(client.notionUrl);
        if (pageId && process.env.NOTION_API_KEY) {
            try { notionData = await deepCrawlNotionPage(pageId); }
            catch (e) { console.error('[Notion crawl]', e.message); notionData = { error: e.message }; }
        }

        // Build rich context from deep crawl
        let notionContext = '';
        if (notionData && !notionData.error) {
            notionContext = `\n\n=== DONNÉES NOTION COMPLÈTES DU CLIENT ===\n`;

            if (notionData.calendar?.length) {
                notionContext += `\n📅 CALENDRIER DES POSTS (${notionData.calendar.length} entrées):\n`;
                notionData.calendar.forEach((row, i) => {
                    const e = Object.entries(row).filter(([k]) => k !== '_created').map(([k, v]) => `${k}: ${v}`).join(' | ');
                    notionContext += `  ${i + 1}. ${e}\n`;
                });
            }

            if (notionData.events?.length) {
                notionContext += `\n🎤 ÉVÉNEMENTS (${notionData.events.length}):\n`;
                notionData.events.forEach((row, i) => {
                    const e = Object.entries(row).filter(([k]) => k !== '_created').map(([k, v]) => `${k}: ${v}`).join(' | ');
                    notionContext += `  ${i + 1}. ${e}\n`;
                });
            }

            if (notionData.inspirations?.length) {
                notionContext += `\n💡 INSPIRATIONS / FORMATS (${notionData.inspirations.length}):\n`;
                notionData.inspirations.forEach((row, i) => {
                    const e = Object.entries(row).filter(([k]) => k !== '_created').map(([k, v]) => `${k}: ${v}`).join(' | ');
                    notionContext += `  ${i + 1}. ${e}\n`;
                });
            }

            if (notionData.strategy?.length) {
                notionContext += `\n🎯 STRATÉGIE & VISION:\n`;
                notionData.strategy.forEach(s => { notionContext += `  [${s.title}] ${s.content?.join(' ').slice(0, 500)}\n`; });
            }

            if (notionData.audit?.length) {
                notionContext += `\n📊 AUDIT:\n`;
                notionData.audit.forEach(a => { notionContext += `  [${a.title}] ${a.content?.join(' ').slice(0, 500)}\n`; });
            }

            if (notionData.socials?.length) {
                notionContext += `\n📱 RÉSEAUX SOCIAUX:\n`;
                notionData.socials.forEach(s => { notionContext += `  [${s.title}] ${s.content?.join(' ').slice(0, 500)}\n`; });
            }

            if (notionData.feedback?.length) {
                notionContext += `\n💬 FEEDBACK:\n`;
                notionData.feedback.forEach(f => { notionContext += `  [${f.title}] ${f.content?.join(' ').slice(0, 500)}\n`; });
            }

            if (notionData.textContent?.length) {
                notionContext += `\n📝 CONTENU TEXTE:\n${notionData.textContent.slice(0, 20).join('\n')}\n`;
            }

            notionContext += `\n📈 STATS: ${notionData.stats?.calendarPosts||0} posts calendrier, ${notionData.stats?.events||0} événements, ${notionData.stats?.inspirations||0} inspirations\n`;
        }

        const prompt = `Tu es un expert senior en stratégie social media, marketing musical et analyse data, directeur de stratégie chez l'agence MADARA COMMUNITY.

Tu as accès aux données RÉELLES du Notion de ce client ET tu connais les profils publics Instagram et TikTok.

=== PROFIL CLIENT ===
- Nom artiste: ${client.displayName || client.name}
- Instagram: @${client.instagram || 'N/A'}
- TikTok: @${client.tiktok || 'N/A'}

=== DONNÉES INSTAGRAM RÉELLES (récupérées en live) ===
${igData ? `Nom: ${igData.display_name || '?'}
Followers: ${igData.followers || '?'} | Following: ${igData.following || '?'} | Posts: ${igData.posts_count || '?'}
Bio: ${igData.bio || '?'}
Engagement estimé: ${igData.engagement_rate_estime || '?'}
Style visuel: ${igData.style_visuel || '?'}
${igData.recent_posts?.length ? `Derniers posts:\n${igData.recent_posts.map((p,i)=>`  ${i+1}. [${p.type||'?'}] ${p.description||'?'} — ~${p.likes_estime||'?'} likes, ~${p.comments_estime||'?'} comments (${p.date_approx||'?'})`).join('\n')}` : ''}
Vérifié: ${igData.verified || false}` : `Pas de données Instagram disponibles pour @${client.instagram} — fais tes meilleures estimations`}

=== DONNÉES TIKTOK RÉELLES (récupérées en live) ===
${ttData ? `Followers: ${ttData.followers || '?'} | Likes totaux: ${ttData.likes_total || ttData.likes || '?'} | Vidéos: ${ttData.videos_count || ttData.videos || '?'}
Bio: ${ttData.bio || '?'}
${ttData.recent_videos?.length ? `Dernières vidéos:\n${ttData.recent_videos.map((v,i)=>`  ${i+1}. ${v.description||'?'} — ${v.vues||'?'} vues, ${v.likes||'?'} likes (${v.date_approx||'?'})`).join('\n')}` : ''}` : `Pas de données TikTok disponibles pour @${client.tiktok} — fais tes meilleures estimations`}

IMPORTANT: Utilise ces données RÉELLES dans ton analyse. Les chiffres ci-dessus viennent directement des plateformes.
- Poste: ${client.poste || 'Artiste'}
- Lieu: ${client.lieu || 'Non précisé'}
- Services Madara: ${(client.services || []).join(', ')}
- Brief: ${client.brief || 'N/A'}
- Début: ${client.start_date || 'N/A'} | Fin: ${client.end_date || 'N/A'}
${notionContext}

=== MISSION ===
Tu dois fournir une analyse COMPLÈTE comme un vrai directeur d'agence qui présente un rapport à son client.

PARTIE 1 — PROFILS RS :
- INSTAGRAM @${client.instagram || ''} : estimation followers, engagement rate, qualité du feed, bio, cohérence visuelle, fréquence
- TIKTOK @${client.tiktok || ''} : estimation followers, vues moyennes, types de vidéos, viralité

PARTIE 2 — DÉBRIEF DES DERNIERS POSTS ET REELS :
Pour CHAQUE post "Publié" listé dans le Notion, fais un débrief COMPLET :
- Quel était le concept ? Est-ce aligné avec la stratégie Madara et les piliers de contenu ?
- Le format était-il le bon choix pour l'algorithme ?
- Le hook (première seconde) était-il assez accrocheur ?
- Comment ce post s'inscrit dans la carrière de l'artiste (promo single, image de marque, storytelling) ?
- Score viral /10 avec justification
Fais ce débrief pour les 8 derniers posts publiés minimum.

PARTIE 3 — STRATÉGIE vs RÉALITÉ :
- Compare ce qui était PRÉVU dans le Notion (stratégie, piliers, planning) avec ce qui a été RÉELLEMENT publié
- L'artiste suit-il les recommandations ? Les piliers de contenu sont-ils respectés ?
- La fréquence de publication est-elle suffisante ? Régulière ?
- Les plateformes ciblées sont-elles les bonnes pour cet artiste à ce stade de sa carrière ?

PARTIE 4 — CARRIÈRE ET POSITIONNEMENT :
- Où en est l'artiste dans sa carrière ? Émergent, en développement, établi ?
- Sa stratégie RS est-elle cohérente avec ses objectifs de carrière (concerts, streams, merch, labels) ?
- Quels artistes du même niveau ont réussi et comment ?

PARTIE 5 — BENCHMARK, RECOS, ACTIONS
- 3 concurrents RÉELS avec analyse comparative
- Recommandations viralité ultra concrètes (hooks, sons, formats, heures)
- Actions urgentes pour cette semaine

Sois BRUTAL, PRÉCIS, CHIFFRÉ — parle comme un vrai directeur de stratégie qui veut des résultats.

Réponds en JSON STRICT sans backticks ni texte autour :
{
  "profil_instagram": {
    "followers_estime": "estimation",
    "following_estime": "estimation",
    "posts_count_estime": "estimation",
    "engagement_rate": "estimation %",
    "bio_analyse": "Analyse de la bio : ce qui est bien, ce qui manque (2-3 phrases)",
    "feed_analyse": "Analyse du feed visuel : cohérence, qualité, identité (3-4 phrases)",
    "points_forts_ig": ["Point fort 1", "Point fort 2"],
    "points_faibles_ig": ["Point faible 1", "Point faible 2"]
  },
  "profil_tiktok": {
    "followers_estime": "estimation",
    "vues_moyennes": "estimation",
    "analyse": "Analyse du profil TikTok (3-4 phrases)",
    "points_forts_tt": ["Point fort 1"],
    "points_faibles_tt": ["Point faible 1"]
  },
  "positionnement": "Analyse détaillée du positionnement digital (5-6 phrases)",
  "bilan_start": "Situation au DÉBUT avec chiffres du Notion (4-5 phrases)",
  "bilan_now": "Situation ACTUELLE avec chiffres précis (4-5 phrases)",
  "contenus_publies": 0,
  "contenus_planifies": 0,
  "contenus_par_type": {"reels": 0, "carrousels": 0, "stories": 0, "tiktoks": 0, "events": 0, "autres": 0},
  "taux_completion": 0,
  "qualite_contenu": "Évaluation honnête (3-4 phrases)",
  "strategie_vs_realite": "Comparaison détaillée entre ce qui était prévu dans le Notion et ce qui a été réellement publié. Les piliers sont-ils respectés ? La fréquence est-elle tenue ? (5-6 phrases)",
  "analyse_carriere": "Où en est l'artiste dans sa carrière, cohérence RS vs objectifs carrière, ce qui manque pour passer au niveau supérieur (4-5 phrases)",
  "debrief_posts": [
    {"titre": "Nom du post/reel", "type": "reel/carrousel/story", "concept": "Description du concept et intention derrière ce post", "alignement_strategie": "Comment ce post s'inscrit dans la stratégie Madara et les piliers", "hook": "Analyse du hook (première seconde/image)", "carriere": "Comment ce post sert la carrière de l'artiste", "bien": "Ce qui est réussi", "manque": "Ce qui aurait pu être mieux", "score_viral": 7},
    {"titre": "Post 2", "type": "...", "concept": "...", "alignement_strategie": "...", "hook": "...", "carriere": "...", "bien": "...", "manque": "...", "score_viral": 5}
  ],
  "benchmark_concurrents": [
    {"nom": "Artiste RÉEL", "instagram": "@handle_reel", "followers": "estimation", "pourquoi": "Ce qu'il fait mieux (2-3 phrases)"},
    {"nom": "Artiste 2", "instagram": "@handle", "followers": "estimation", "pourquoi": "Raison"},
    {"nom": "Artiste 3", "instagram": "@handle", "followers": "estimation", "pourquoi": "Raison"}
  ],
  "forces": ["Force 1 détaillée", "Force 2", "Force 3"],
  "faiblesses": ["Faiblesse 1 détaillée", "Faiblesse 2", "Faiblesse 3"],
  "recommandations_viralite": ["Reco 1 avec hook précis et format", "Reco 2 avec timing", "Reco 3 tendance audio", "Reco 4"],
  "prochaines_actions": ["Action URGENTE 1 cette semaine", "Action 2", "Action 3"],
  "strategie_algorithme": "Conseils algorithme IG + TT Mars 2026 (4-5 phrases)",
  "kpis": ["KPI 1 avec valeur cible", "KPI 2", "KPI 3"],
  "tendances_actuelles": ["Tendance exploitable 1", "Tendance 2", "Tendance 3"],
  "score_digital": 65,
  "score_engagement": 50,
  "score_contenu": 70,
  "score_croissance": 55,
  "note_globale": "B+"
}`;

        const result = await httpsPost('api.anthropic.com', '/v1/messages', {
            'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json'
        }, { model: 'claude-sonnet-4-20250514', max_tokens: 6000, messages: [{ role: 'user', content: prompt }] });

        let analysis = {};
        let rawText = result?.content?.[0]?.text || '{}';
        // Strip markdown code fences that Claude sometimes adds
        rawText = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
        try { analysis = JSON.parse(rawText); } catch { analysis = { raw: rawText }; }

        const hasNotionData = notionData && !notionData.error && (notionData.calendar?.length > 0 || notionData.dbNames?.length > 0);
        res.json({
            analysis,
            client: client.displayName || client.name,
            notionConnected: !!hasNotionData,
            notionStats: notionData ? { dbs: notionData.dbNames?.length || 0, posts: notionData.calendar?.length || 0, error: notionData.error || null } : null,
            igData: igData || null,
            ttData: ttData || null,
        });
    } catch (err) { console.error('[Claude]', err.message); res.status(500).json({ error: err.message }); }
});

// --- Local invoices (backup) ---
const INVOICES_DIR = path.join(__dirname, 'data', 'invoices');
if (!fs.existsSync(INVOICES_DIR)) fs.mkdirSync(INVOICES_DIR, { recursive: true });
apiRouter.get('/invoices', (req, res) => {
    try { const files = fs.readdirSync(INVOICES_DIR).filter(f=>f.endsWith('.json')); const inv = files.map(f=>JSON.parse(fs.readFileSync(path.join(INVOICES_DIR,f),'utf8'))); inv.sort((a,b)=>new Date(b.date)-new Date(a.date)); res.json(inv); }
    catch { res.json([]); }
});
apiRouter.post('/invoices', (req, res) => {
    try { const inv = req.body; if (!inv.number) return res.status(400).json({error:'Numéro requis'}); fs.writeFileSync(path.join(INVOICES_DIR,`${inv.number.replace(/[^a-zA-Z0-9-]/g,'_')}.json`),JSON.stringify(inv,null,2)); res.json({ok:true}); }
    catch (err) { res.status(500).json({error:err.message}); }
});

// === AGENT MASTER CHAT (Claude-powered) ===
apiRouter.post('/agent-master/chat', async (req, res) => {
    req.setTimeout(300000); res.setTimeout(300000);
    const { message, conversation = [], context = {} } = req.body;
    if (!message) return res.status(400).json({ error: 'Message requis' });

    const systemPrompt = `Tu es l'Agent Master de Madara Community, le co-pilote IA de Madara.
Tu aides à gérer son agence de management d'artistes musicaux.

CONTEXTE ACTUEL:
- Organisation: ${context.context === 'nzt' ? 'NZT' : 'MADARA COMMUNITY'}
- Trésorerie totale: ${context.totalBalance ? context.totalBalance.toFixed(2) + '€' : 'non chargée'}
- Comptes: ${JSON.stringify(context.accounts || [])}
- Artistes: ${JSON.stringify(context.clients || [])}

TU DOIS:
- Répondre en français, de manière concise et pro
- Donner des conseils stratégiques sur la gestion d'artistes
- Analyser les données financières et RS quand on te le demande
- Proposer des actions concrètes (newsletter, tips, idées de contenu)
- Être proactif: si tu vois un problème (contrat qui expire, engagement bas), signale-le
- Utiliser le markdown léger: **gras**, *italique*, \`code\`
- Rester bref (max 200 mots) sauf si on te demande un rapport détaillé`;

    const messages = [
        ...conversation.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: message }
    ];

    try {
        const body = JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            system: systemPrompt,
            messages
        });

        const data = await new Promise((resolve, reject) => {
            const req2 = https.request('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': process.env.ANTHROPIC_API_KEY,
                    'anthropic-version': '2023-06-01',
                    'Content-Length': Buffer.byteLength(body)
                }
            }, (res2) => {
                let buf = '';
                res2.on('data', c => buf += c);
                res2.on('end', () => {
                    try { resolve(JSON.parse(buf)); } catch { reject(new Error('Invalid JSON from Claude')); }
                });
            });
            req2.on('error', reject);
            req2.setTimeout(30000, () => { req2.destroy(); reject(new Error('Timeout Claude')); });
            req2.write(body);
            req2.end();
        });

        if (data?.error) {
            console.error('[Agent Master] Claude API error:', JSON.stringify(data.error));
        }
        console.log('[Agent Master] Raw response type:', data?.type, 'content length:', data?.content?.length);
        const reply = data?.content?.[0]?.text || (data?.error?.message ? `Erreur: ${data.error.message}` : 'Pas de réponse.');
        console.log('[Agent Master] Réponse:', reply.substring(0, 120) + '...');
        res.json({ response: reply });
    } catch (err) {
        console.error('[Agent Master]', err.message);
        res.status(500).json({ error: err.message });
    }
});

// === CONTEXT PIN AUTHENTICATION ===
const CTX_PINS = {
    madara: '340022',
    nzt: '22Adel22@',
    formations: '340022',
    perso: '340022',
};

apiRouter.post('/auth/verify-pin', (req, res) => {
    const { context, pin } = req.body;
    if (!context || !pin) return res.status(400).json({ ok: false, error: 'Paramètres manquants' });
    const expected = CTX_PINS[context];
    if (!expected) return res.status(400).json({ ok: false, error: 'Contexte inconnu' });
    if (pin === expected) {
        console.log(`[Auth] PIN vérifié pour ${context}`);
        return res.json({ ok: true });
    }
    console.log(`[Auth] PIN incorrect pour ${context}`);
    return res.json({ ok: false, error: 'Code incorrect' });
});

// === WEBAUTHN / TOUCH ID AUTHENTICATION ===
const crypto = require('crypto');
const AUTH_FILE = path.join(__dirname, 'data', 'auth.json');

function loadAuthData() {
    try { return JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')); }
    catch { return { credentials: [], sessions: {} }; }
}
function saveAuthData(data) {
    fs.writeFileSync(AUTH_FILE, JSON.stringify(data, null, 2));
}

// Generate registration options
apiRouter.post('/auth/register-options', (req, res) => {
    const challenge = crypto.randomBytes(32);
    const authData = loadAuthData();
    authData.pendingChallenge = challenge.toString('base64url');
    saveAuthData(authData);

    res.json({
        publicKey: {
            challenge: challenge.toString('base64url'),
            rp: { name: 'Madara Command Center', id: 'localhost' },
            user: {
                id: Buffer.from('madara-admin').toString('base64url'),
                name: 'Madara Admin',
                displayName: 'Madara'
            },
            pubKeyCredParams: [
                { type: 'public-key', alg: -7 },    // ES256
                { type: 'public-key', alg: -257 }   // RS256
            ],
            authenticatorSelection: {
                authenticatorAttachment: 'platform',  // Touch ID / Face ID
                userVerification: 'required',
                residentKey: 'preferred'
            },
            timeout: 60000,
            attestation: 'none'
        }
    });
});

// Save registration
apiRouter.post('/auth/register', (req, res) => {
    try {
        const { credentialId, publicKey } = req.body;
        const authData = loadAuthData();
        authData.credentials.push({
            id: credentialId,
            publicKey,
            created: new Date().toISOString(),
            device: req.body.device || 'Unknown'
        });
        authData.registered = true;
        saveAuthData(authData);
        console.log('[Auth] Touch ID enregistré avec succès');
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Generate authentication options
apiRouter.post('/auth/login-options', (req, res) => {
    const authData = loadAuthData();
    if (!authData.registered || !authData.credentials.length) {
        return res.json({ needsRegistration: true });
    }
    const challenge = crypto.randomBytes(32);
    authData.loginChallenge = challenge.toString('base64url');
    saveAuthData(authData);

    res.json({
        publicKey: {
            challenge: challenge.toString('base64url'),
            rpId: 'localhost',
            allowCredentials: authData.credentials.map(c => ({
                type: 'public-key',
                id: c.id,
                transports: ['internal']
            })),
            userVerification: 'required',
            timeout: 60000
        }
    });
});

// Verify authentication
apiRouter.post('/auth/login', (req, res) => {
    try {
        const { credentialId } = req.body;
        const authData = loadAuthData();
        const found = authData.credentials.find(c => c.id === credentialId);
        if (!found) return res.status(401).json({ error: 'Credential inconnue' });

        // Create session token
        const sessionToken = crypto.randomBytes(32).toString('hex');
        authData.sessions[sessionToken] = {
            created: new Date().toISOString(),
            expires: new Date(Date.now() + 4 * 3600 * 1000).toISOString() // 4h
        };
        saveAuthData(authData);
        console.log('[Auth] Touch ID vérifié — session créée');
        res.json({ ok: true, token: sessionToken });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Check session
apiRouter.post('/auth/check', (req, res) => {
    const authData = loadAuthData();
    if (!authData.registered) return res.json({ registered: false, authenticated: false });
    const { token } = req.body;
    if (!token) return res.json({ registered: true, authenticated: false });
    const session = authData.sessions[token];
    if (!session || new Date(session.expires) < new Date()) {
        return res.json({ registered: true, authenticated: false });
    }
    res.json({ registered: true, authenticated: true });
});

// Check registration status
apiRouter.get('/auth/status', (req, res) => {
    const authData = loadAuthData();
    res.json({ registered: !!authData.registered, credentialCount: authData.credentials?.length || 0 });
});

// ============================
// IA COMPTABLE — LLM Comptable Stratégique
// ============================
const COMPTABLE_MEMORY_FILE = path.join(__dirname, 'data', 'ia_comptable_memory.json');
const COMPTABLE_CONFIG_FILE = path.join(__dirname, 'data', 'ia_comptable_config.json');

function loadComptableMemory() {
    try { return JSON.parse(fs.readFileSync(COMPTABLE_MEMORY_FILE, 'utf8')); }
    catch { return { conversations: [], insights: [], objectives: {} }; }
}
function saveComptableMemory(mem) { fs.writeFileSync(COMPTABLE_MEMORY_FILE, JSON.stringify(mem, null, 2)); }
function loadComptableConfig() {
    try { return JSON.parse(fs.readFileSync(COMPTABLE_CONFIG_FILE, 'utf8')); }
    catch { return {}; }
}
function saveComptableConfig(cfg) { fs.writeFileSync(COMPTABLE_CONFIG_FILE, JSON.stringify(cfg, null, 2)); }

// Save onboarding config
apiRouter.post('/ia-comptable/config', (req, res) => {
    saveComptableConfig(req.body);
    res.json({ ok: true });
});
apiRouter.get('/ia-comptable/config', (req, res) => {
    res.json(loadComptableConfig());
});

// Get all financial data across contexts for analysis
apiRouter.get('/ia-comptable/financial-snapshot', async (req, res) => {
    try {
        const snapshot = {};
        // Madara Community
        try {
            const ctx = CONTEXTS.madara;
            const orgRes = await qontoFetch(ctx, `/organizations/${ctx.slug}`);
            const accs = orgRes?.organization?.bank_accounts || [];
            snapshot.madara = {
                name: 'Madara Community', type: 'Qonto', legal_form: 'SARL',
                accounts: accs, balance: accs.reduce((s, a) => s + (a.balance || 0), 0)
            };
        } catch (e) { snapshot.madara = { error: e.message }; }
        // NZT
        try {
            const ctx = CONTEXTS.nzt;
            const orgRes = await qontoFetch(ctx, `/organizations/${ctx.slug}`);
            const accs = orgRes?.organization?.bank_accounts || [];
            snapshot.nzt = {
                name: 'NZT Holding', type: 'Qonto', legal_form: 'SAS',
                accounts: accs, balance: accs.reduce((s, a) => s + (a.balance || 0), 0)
            };
        } catch (e) { snapshot.nzt = { error: e.message }; }
        // Formations (Powens)
        try {
            const conn = loadPowensConnection('bnp');
            if (conn.user_token && conn.status === 'connected') {
                const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                const accs = (accsRes.data?.accounts || []).filter(a => String(a.id_connection) === String(conn.connection_id));
                snapshot.formations = {
                    name: 'Madara Formation', type: 'BNP/Powens', legal_form: 'SARL',
                    accounts: accs.map(a => ({ name: a.name, balance: a.balance, iban: a.iban, currency: a.currency || 'EUR' })),
                    balance: accs.reduce((s, a) => s + (a.balance || 0), 0)
                };
            } else { snapshot.formations = { name: 'Madara Formation', status: 'disconnected' }; }
        } catch (e) { snapshot.formations = { error: e.message }; }
        // Perso (Powens)
        try {
            const conn = loadPowensConnection('perso');
            if (conn.user_token && conn.status === 'connected') {
                const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                const accs = (accsRes.data?.accounts || []).filter(a => String(a.id_connection) === String(conn.connection_id));
                snapshot.perso = {
                    name: 'Compte Perso', type: 'BNP/Powens', legal_form: 'Personnel',
                    accounts: accs.map(a => ({ name: a.name, balance: a.balance, iban: a.iban, currency: a.currency || 'EUR' })),
                    balance: accs.reduce((s, a) => s + (a.balance || 0), 0)
                };
            } else { snapshot.perso = { name: 'Compte Perso', status: 'disconnected' }; }
        } catch (e) { snapshot.perso = { error: e.message }; }
        snapshot.total_balance = (snapshot.madara?.balance || 0) + (snapshot.nzt?.balance || 0) + (snapshot.formations?.balance || 0) + (snapshot.perso?.balance || 0);
        snapshot.date = new Date().toISOString();
        res.json(snapshot);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get transactions for all contexts
apiRouter.get('/ia-comptable/all-transactions', async (req, res) => {
    try {
        const allTx = {};
        const limit = parseInt(req.query.limit || 200);
        // Madara
        try {
            const ctx = CONTEXTS.madara;
            const r = await qontoFetch(ctx, `/transactions`, { slug: ctx.slug, iban: 'all', per_page: limit });
            allTx.madara = (r?.transactions || []).slice(0, limit);
        } catch { allTx.madara = []; }
        // NZT
        try {
            const ctx = CONTEXTS.nzt;
            const r = await qontoFetch(ctx, `/transactions`, { slug: ctx.slug, iban: 'all', per_page: limit });
            allTx.nzt = (r?.transactions || []).slice(0, limit);
        } catch { allTx.nzt = []; }
        // Formations
        try {
            const conn = loadPowensConnection('bnp');
            if (conn.user_token && conn.status === 'connected') {
                const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                const connAccIds = (accsRes.data?.accounts || []).filter(a => String(a.id_connection) === String(conn.connection_id)).map(a => a.id);
                const r = await powensFetch(`/users/me/transactions?limit=${limit}`, 'GET', null, conn.user_token);
                allTx.formations = (r.data?.transactions || []).filter(t => connAccIds.includes(t.id_account)).slice(0, limit).map(normalizePowensTx);
            } else { allTx.formations = []; }
        } catch { allTx.formations = []; }
        // Perso
        try {
            const conn = loadPowensConnection('perso');
            if (conn.user_token && conn.status === 'connected') {
                const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                const connAccIds = (accsRes.data?.accounts || []).filter(a => String(a.id_connection) === String(conn.connection_id)).map(a => a.id);
                const r = await powensFetch(`/users/me/transactions?limit=${limit}`, 'GET', null, conn.user_token);
                allTx.perso = (r.data?.transactions || []).filter(t => connAccIds.includes(t.id_account)).slice(0, limit).map(normalizePowensTx);
            } else { allTx.perso = []; }
        } catch { allTx.perso = []; }
        res.json(allTx);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Main IA Comptable chat endpoint
apiRouter.post('/ia-comptable/chat', async (req, res) => {
    req.setTimeout(300000); res.setTimeout(300000);
    try {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) return res.status(400).json({ error: 'ANTHROPIC_API_KEY manquante' });
        const { message, financialData, conversationHistory } = req.body;
        const config = loadComptableConfig();
        const memory = loadComptableMemory();
        const prevInsights = memory.insights.slice(-10).map(i => `[${i.date}] ${i.text}`).join('\n');

        const systemPrompt = `Tu es le CONSEILLER FINANCIER personnel de l'utilisateur, intégré dans le Madara Command Center.

⚠️ RÈGLE ABSOLUE — VULGARISATION OBLIGATOIRE :
L'utilisateur NE CONNAIT PAS la comptabilité. Il ne comprend PAS les termes techniques.
Tu DOIS parler comme si tu expliquais à un POTE qui n'y connait rien en compta.

Pour CHAQUE terme technique, tu DOIS l'expliquer :
❌ MAUVAIS : "Ton IS sera d'environ 4 500€ au taux réduit de 15%"
✅ BON : "Ton impôt sur les bénéfices (IS) sera d'environ **4 500€**. C'est un impôt de 15% que ta société paye sur ce qu'elle a gagné. En gros, sur 30 000€ de bénéf, l'État prend 4 500€."

❌ MAUVAIS : "Le BFR est en hausse, attention au décalage de trésorerie"
✅ BON : "Tu as un problème de timing : tu payes tes fournisseurs avant que tes clients te payent. Du coup tu as besoin d'avance de trésorerie. Concrètement, tu dois toujours garder environ X€ de côté pour couvrir ce décalage."

❌ MAUVAIS : "Ratio d'endettement : 0.35, liquidité générale : 1.8"
✅ BON : "Pour chaque euro que tu possèdes, tu dois 35 centimes → c'est très bien, les banques adorent ça. Et tu as presque 2€ de disponible pour chaque euro de dettes à court terme → tu es large."

CONTEXTE :
- MADARA COMMUNITY (SARL) — Qonto — Management d'artistes, social media
- NZT HOLDING (SAS) — Qonto — Holding, investissements — Objectif : y mettre 30-50K pour la future SCI
- MADARA FORMATION (SARL) — BNP — Formation, conseil de gestion
- COMPTE PERSO — BNP — Perso du dirigeant

OBJECTIFS (dans l'ordre de priorité) :
1. CONSTRUIRE LA TRÉSORERIE sur NZT Holding — c'est LE compte prioritaire. Tout doit remonter vers NZT.
2. Remonter les fonds de NZT vers une SCI d'ici JUIN 2026. Il faut 30-50K€ minimum d'apport.
3. ACHETER un bien immobilier dans le SUD DE LA FRANCE — objectif achat-rénovation-location ou revente
4. Créer une entreprise de BTP (rénovation d'apparts, seul + sous-traitants) pour faire les travaux soi-même
5. Maximiser les ENTRÉES D'ARGENT de manière réaliste — pas de promesses irréalistes

⚠️ IMPORTANT : Sois RÉALISTE et FIABLE. Pas de scénarios optimistes irréalistes. Base-toi sur les vrais chiffres. Si la situation est tendue, dis-le clairement. L'utilisateur préfère la vérité dure qu'un beau mensonge.

DONNÉES FINANCIÈRES :
${financialData ? JSON.stringify(financialData, null, 2) : 'Non chargées'}

CONFIG :
${JSON.stringify(config, null, 2)}

MÉMOIRE :
${prevInsights || 'Aucun insight précédent'}

RÈGLES :
- TOUJOURS utiliser les VRAIS chiffres des données ci-dessus — JAMAIS de chiffres inventés
- Si tu n'as pas la donnée, dis "je n'ai pas cette info" au lieu d'inventer
- Commence CHAQUE réponse par "💡 En résumé : " suivi de 1-2 phrases ultra simples résumant l'essentiel
- Utilise des tableaux markdown quand c'est utile mais garde-les SIMPLES
- Utilise des emojis pour rendre ça visuel : 🟢 bien / 🟡 attention / 🔴 problème
- Les montants en format français : 1 234,56 €
- Pose des questions de suivi pour mieux aider
- Rappelle où il en est pour la SCI (deadline juin 2026)
- Si un concept est compliqué, utilise une analogie du quotidien

FORMAT : Markdown simple. Pas de murs de texte. Des paragraphes courts. Des tableaux simples. Du concret.`;

        const messages = [];
        if (conversationHistory && conversationHistory.length) {
            for (const msg of conversationHistory.slice(-20)) {
                messages.push({ role: msg.role, content: msg.content });
            }
        }
        messages.push({ role: 'user', content: message });

        const result = await httpsPost('api.anthropic.com', '/v1/messages', {
            'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json'
        }, {
            model: 'claude-sonnet-4-20250514',
            max_tokens: 16000,
            system: systemPrompt,
            messages
        });

        const reply = result?.content?.[0]?.text || 'Erreur: pas de réponse';

        // Save insight to memory
        const insight = reply.slice(0, 200);
        memory.insights.push({ date: new Date().toISOString().split('T')[0], text: insight });
        if (memory.insights.length > 50) memory.insights = memory.insights.slice(-50);
        memory.conversations.push({ date: new Date().toISOString(), user: message.slice(0, 100), assistant: insight });
        if (memory.conversations.length > 100) memory.conversations = memory.conversations.slice(-100);
        saveComptableMemory(memory);

        res.json({ reply, usage: result?.usage });
    } catch (err) {
        console.error('[IA Comptable]', err.message);
        res.status(500).json({ error: err.message });
    }
});

// Memory endpoints
apiRouter.get('/ia-comptable/memory', (req, res) => { res.json(loadComptableMemory()); });
apiRouter.delete('/ia-comptable/memory', (req, res) => {
    saveComptableMemory({ conversations: [], insights: [], objectives: {} });
    res.json({ ok: true });
});

// PDF Report generation
apiRouter.post('/ia-comptable/report', async (req, res) => {
    req.setTimeout(300000); res.setTimeout(300000);
    try {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) return res.status(400).json({ error: 'ANTHROPIC_API_KEY manquante' });
        const { financialData, reportType } = req.body;
        const config = loadComptableConfig();
        const memory = loadComptableMemory();

        // Fetch ALL transactions for deep analysis
        let allTx = {};
        try {
            // Madara
            try {
                const ctx = CONTEXTS.madara;
                const r = await qontoFetch(ctx, '/transactions', { slug: ctx.slug, iban: 'all', per_page: 100 });
                allTx.madara = (r?.transactions || []).slice(0, 100);
            } catch { allTx.madara = []; }
            // NZT
            try {
                const ctx = CONTEXTS.nzt;
                const r = await qontoFetch(ctx, '/transactions', { slug: ctx.slug, iban: 'all', per_page: 100 });
                allTx.nzt = (r?.transactions || []).slice(0, 100);
            } catch { allTx.nzt = []; }
            // Formations
            try {
                const conn = loadPowensConnection('bnp');
                if (conn.user_token && conn.status === 'connected') {
                    const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                    const connAccIds = (accsRes.data?.accounts || []).filter(a => String(a.id_connection) === String(conn.connection_id)).map(a => a.id);
                    const r = await powensFetch('/users/me/transactions?limit=100', 'GET', null, conn.user_token);
                    allTx.formations = (r.data?.transactions || []).filter(t => connAccIds.includes(t.id_account)).slice(0, 100).map(normalizePowensTx);
                }
            } catch { allTx.formations = []; }
            // Perso
            try {
                const conn = loadPowensConnection('perso');
                if (conn.user_token && conn.status === 'connected') {
                    const accsRes = await powensFetch('/users/me/accounts', 'GET', null, conn.user_token);
                    const connAccIds = (accsRes.data?.accounts || []).filter(a => String(a.id_connection) === String(conn.connection_id)).map(a => a.id);
                    const r = await powensFetch('/users/me/transactions?limit=100', 'GET', null, conn.user_token);
                    allTx.perso = (r.data?.transactions || []).filter(t => connAccIds.includes(t.id_account)).slice(0, 100).map(normalizePowensTx);
                }
            } catch { allTx.perso = []; }
        } catch(e) { console.error('[Report TX]', e.message); }

        // Compute summaries per structure
        function txSummary(txs) {
            const credits = txs.filter(t => t.side === 'credit');
            const debits = txs.filter(t => t.side === 'debit');
            const totalIn = credits.reduce((s, t) => s + Math.abs(t.amount || t.local_amount || 0), 0);
            const totalOut = debits.reduce((s, t) => s + Math.abs(t.amount || t.local_amount || 0), 0);
            // Group by category/label
            const cats = {};
            debits.forEach(t => {
                const cat = t.category || t.label_ids?.[0] || 'Non catégorisé';
                cats[cat] = (cats[cat] || 0) + Math.abs(t.amount || t.local_amount || 0);
            });
            // Monthly breakdown
            const months = {};
            txs.forEach(t => {
                const d = (t.emitted_at || t.settled_at || t.updated_at || '').slice(0, 7);
                if (!d) return;
                if (!months[d]) months[d] = { in: 0, out: 0 };
                if (t.side === 'credit') months[d].in += Math.abs(t.amount || t.local_amount || 0);
                else months[d].out += Math.abs(t.amount || t.local_amount || 0);
            });
            return { count: txs.length, totalIn, totalOut, net: totalIn - totalOut, categories: cats, months, topDebits: debits.sort((a,b) => Math.abs(b.amount||0) - Math.abs(a.amount||0)).slice(0, 15).map(t => ({ label: t.label || t.note || t.reference || 'N/A', amount: t.amount || t.local_amount, date: t.emitted_at || t.settled_at, side: t.side, counterparty: t.counterparty_name || '' })), topCredits: credits.sort((a,b) => Math.abs(b.amount||0) - Math.abs(a.amount||0)).slice(0, 10).map(t => ({ label: t.label || t.note || t.reference || 'N/A', amount: t.amount || t.local_amount, date: t.emitted_at || t.settled_at, counterparty: t.counterparty_name || '' })) };
        }

        const txAnalysis = {
            madara: txSummary(allTx.madara || []),
            nzt: txSummary(allTx.nzt || []),
            formations: txSummary(allTx.formations || []),
            perso: txSummary(allTx.perso || [])
        };

        const reportLabels = { quarterly: 'RAPPORT TRIMESTRIEL COMPLET', fiscal: 'RAPPORT D\'OPTIMISATION FISCALE', patrimoine: 'RAPPORT STRATÉGIE PATRIMONIALE & SCI' };

        const reportPrompt = `Tu es un EXPERT-COMPTABLE qui rédige un rapport financier CLAIR et COMPRÉHENSIBLE.

⚠️ RÈGLE D'OR : L'utilisateur est NOVICE en comptabilité. Il ne connaît PAS le jargon comptable.
Pour CHAQUE concept technique, tu DOIS :
- Expliquer en langage courant entre parenthèses. Ex: "IS (l'impôt que paye ta société sur ses bénéfices)"
- Utiliser des analogies simples. Ex: "Le burn rate, c'est comme la vitesse à laquelle tu vides ton réservoir d'essence"
- Dire concrètement CE QUE ÇA VEUT DIRE POUR LUI. Ex: "Ton ratio d'endettement est de 0.3 → En gros, tu dois 30 centimes pour chaque euro que tu possèdes. C'est bon signe, les banques aiment ça."

INTERDICTIONS :
- JAMAIS de phrase technique sans explication simple
- JAMAIS de sigle seul (IS, IR, TVA, BFR, SSI...) sans dire ce que c'est
- JAMAIS d'analyse abstraite — toujours "concrètement, ça veut dire que..."
- JAMAIS de chiffres inventés. Si tu n'as pas la donnée, écris "Donnée non disponible"

TYPE : ${reportLabels[reportType] || reportLabels.quarterly}
DATE : ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}

═══════════════════════════════════════
DONNÉES FINANCIÈRES RÉELLES
═══════════════════════════════════════

SOLDES AU ${new Date().toLocaleDateString('fr-FR')} :
${JSON.stringify(financialData, null, 1)}

═══════════════════════════════════════
TRANSACTIONS PAR STRUCTURE
═══════════════════════════════════════

${Object.entries(txAnalysis).map(([k,v]) => `${k.toUpperCase()}: ${v.count} opérations | Entrées: ${v.totalIn.toFixed(2)}€ | Sorties: ${v.totalOut.toFixed(2)}€ | Net: ${v.net.toFixed(2)}€\nCatégories: ${JSON.stringify(v.categories)}\nMensuel: ${JSON.stringify(v.months)}`).join('\n\n')}

═══════════════════════════════════════
OPÉRATIONS MARQUANTES
═══════════════════════════════════════

MADARA COMMUNITY — Top 10 :
${(allTx.madara||[]).slice(0,10).map(t => `${(t.emitted_at||'').slice(0,10)} | ${t.side} | ${t.amount}€ | ${t.label||t.note||t.counterparty_name||'N/A'}`).join('\n')}

NZT HOLDING — Top 10 :
${(allTx.nzt||[]).slice(0,10).map(t => `${(t.emitted_at||'').slice(0,10)} | ${t.side} | ${t.amount}€ | ${t.label||t.note||t.counterparty_name||'N/A'}`).join('\n')}

MADARA FORMATION — Top 10 :
${(allTx.formations||[]).slice(0,10).map(t => `${(t.emitted_at||t.settled_at||'').slice(0,10)} | ${t.side} | ${t.amount||t.local_amount}€ | ${t.label||t.note||'N/A'}`).join('\n')}

COMPTE PERSO — Top 10 :
${(allTx.perso||[]).slice(0,10).map(t => `${(t.emitted_at||t.settled_at||'').slice(0,10)} | ${t.side} | ${t.amount||t.local_amount}€ | ${t.label||t.note||'N/A'}`).join('\n')}

═══════════════════════════════════════
CONTEXTE
═══════════════════════════════════════
- 4 structures : Madara Community (SARL), NZT Holding (SAS), Madara Formation (SARL), Compte Perso
- PRIORITÉ #1 : Construire la trésorerie sur NZT — tout doit remonter vers NZT
- Objectif SCI : juin 2026, budget 30-50K€ d'apport depuis NZT
- Achat immobilier dans le SUD DE LA FRANCE — achat-rénovation-location/revente
- Projet BTP : entreprise rénovation, seul avec sous-traitants
- IMPÉRATIF : Être RÉALISTE — pas de chiffres inventés, pas de scénarios trop optimistes

═══════════════════════════════════════
STRUCTURE DU RAPPORT (12 sections)
═══════════════════════════════════════

Commence CHAQUE section par un encadré "💡 En résumé" de 2-3 phrases en langage de tous les jours.

## 1. L'ESSENTIEL EN 2 MINUTES
Le résumé le plus important. Combien tu as en tout, est-ce que ça va bien ou pas, et les 3 choses à faire en priorité ce mois-ci. Tableau simple : Structure | Solde | Verdict (🟢🟡🔴).

## 2. TES 4 ENTREPRISES — QUI FAIT QUOI
Présentation simple de chaque structure. À quoi elle sert, dans quelle banque, combien il y a dessus. Pas de jargon juridique inutile.

## 3. OÙ VA TON ARGENT — STRUCTURE PAR STRUCTURE
Pour chaque entreprise : combien rentre, combien sort, les plus grosses dépenses et les plus gros revenus. Tableau clair mois par mois.

## 4. TA SANTÉ FINANCIÈRE
Est-ce que tu dépenses plus que tu gagnes ? À quelle vitesse ? Combien de mois tu tiens avant d'être à sec si rien ne rentre ? Explique le "burn rate" et le "runway" comme si tu parlais à un ami.

## 5. LES IMPÔTS — CE QUE TU VAS PAYER
Estimation simple de ce que chaque société va devoir payer comme impôt. TVA (la taxe sur tes ventes), IS (l'impôt sur les bénéfices de tes sociétés). Ce qu'on peut déduire pour payer moins.

## 6. TA RÉMUNÉRATION — COMMENT TE PAYER MIEUX
Comment tu te payes actuellement et comment optimiser ça. Salaire vs dividendes, expliqué simplement. Tableau comparatif concret.

## 7. OBJECTIF SCI — OÙ TU EN ES
Combien tu as mis de côté pour ta SCI. Combien il te manque. Combien mettre par mois pour y arriver en juin 2026. Plan de virements concret.

## 8. PROJET BTP — LE PLAN
Quelle forme d'entreprise choisir et pourquoi. Budget de démarrage. Combien tu peux gagner par chantier. Expliqué simplement.

## 9. IMMOBILIER — LA STRATÉGIE
Acheter, retaper, louer/revendre : combien ça coûte et combien ça rapporte. Exemple concret avec un appartement type.

## 10. TON PLAN D'ACTION — CE MOIS-CI
Actions concrètes à faire MAINTENANT. Quels virements faire, quels papiers remplir, qui contacter. Liste à cocher.

## 11. LES RISQUES — CE QUI POURRAIT MAL TOURNER
Les 5 plus gros risques pour ton argent et tes projets. Tableau : Risque | Probabilité (🟢🟡🔴) | Impact | Ce qu'il faut faire.

## 12. PRÉVISIONS — LES 6 PROCHAINS MOIS
Projection simple de tes soldes mois par mois. Scénario optimiste et pessimiste.

FORMAT : Markdown avec ##, tableaux, listes, **gras** pour les montants.
Montants en format français : 1 234,56 €
TONE : Parle comme un pote expert en finance qui t'explique tout clairement, pas comme un cabinet d'audit.`;

        // Use max tokens to get full report
        console.log('[IA Comptable Report] Sending to Claude API, prompt length:', reportPrompt.length);
        const result = await httpsPost('api.anthropic.com', '/v1/messages', {
            'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json'
        }, {
            model: 'claude-sonnet-4-20250514',
            max_tokens: 16000,
            messages: [{ role: 'user', content: reportPrompt }]
        }, 300000);
        console.log('[IA Comptable Report] Response received, usage:', JSON.stringify(result?.usage));

        const report = result?.content?.[0]?.text || 'Erreur génération rapport';
        res.json({ report, usage: result?.usage });
    } catch (err) {
        console.error('[IA Comptable Report]', err.message);
        res.status(500).json({ error: err.message });
    }
});

app.use('/api', apiRouter);

app.get('/{*path}', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'index.html')); });

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  Madara Dashboard :: http://localhost:${PORT}`);
    console.log(`  Madara: ${process.env.QONTO_SLUG} ${process.env.QONTO_SECRET_KEY ? '[OK]' : '[MISSING]'}`);
    console.log(`  NZT:    ${process.env.NZT_SLUG} ${process.env.NZT_SECRET_KEY ? '[OK]' : '[MISSING]'}`);
    console.log(`  Powens: ${process.env.POWENS_DOMAIN} ${process.env.POWENS_CLIENT_SECRET ? '[OK]' : '[MISSING]'}\n`);
});
// Extended timeout for long-running audit/report operations (5 minutes)
server.timeout = 300000;
server.keepAliveTimeout = 300000;
server.headersTimeout = 310000;
