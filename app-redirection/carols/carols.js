/*
 * Community carols on the web, for people who scanned a QR code and don't have the app.
 * Reads the same tables as the app, so a newly added carol shows up with no change here.
 *
 * Links: ?church=<id> shows one church's carols, &song=<id> opens one carol.
 */
(() => {
    'use strict';

    const SUPABASE_URL = 'https://vvecgfmnbhlfbtsemlnt.supabase.co';
    // The public "anon" key, the same one shipped inside the app. Row-level security allows reading only.
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2ZWNnZm1uYmhsZmJ0c2VtbG50Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ2Njk1NTksImV4cCI6MjA3MDI0NTU1OX0.5OZKfvef8z-5zQ3KRbKwl0hBOT5FqDSIUW1SS7qYO0o';
    const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.reyzie.hymns';
    const APP_STORE_URL = 'https://apps.apple.com/us/app/csi-hymns-book/id6759966582';
    const ENGLISH_SEPARATOR = '\n\n---\n\nEnglish Translation:\n';
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const SONGS_BEFORE_REMINDER = 3;
    const PAGE_SIZE = 1000;

    const ua = navigator.userAgent.toLowerCase();
    const isAndroid = ua.includes('android');
    const isIos = /iphone|ipad|ipod/.test(ua) || (ua.includes('macintosh') && navigator.maxTouchPoints > 1);

    const $ = (id) => document.getElementById(id);
    const content = $('content');
    const search = $('search');

    let data = null;
    let query = '';
    let songsOpened = 0;
    let textSize = 1.15;

    // ─── Data ───

    async function fetchAll(table, columns) {
        const rows = [];
        for (let offset = 0; ; offset += PAGE_SIZE) {
            const url = `${SUPABASE_URL}/rest/v1/${table}?select=${columns}&order=created_at.asc,id.asc&limit=${PAGE_SIZE}&offset=${offset}`;
            const response = await fetch(url, {
                headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
                cache: 'no-store',
            });
            if (!response.ok) throw new Error(`${table}: HTTP ${response.status}`);
            const page = await response.json();
            rows.push(...page);
            if (page.length < PAGE_SIZE) return rows;
        }
    }

    async function load() {
        const [churches, songs, pdfs] = await Promise.all([
            fetchAll('carol_churches', 'id,name,description'),
            fetchAll('carol_songs', 'id,church_id,title,song_number,scale,lyrics,lyrics_by,music_by'),
            fetchAll('carol_pdfs', 'id,church_id,title,song_number,pdf_url'),
        ]);
        return { churches, songs, pdfs };
    }

    // ─── Helpers ───

    function el(tag, props = {}, ...children) {
        const node = Object.assign(document.createElement(tag), props);
        node.append(...children.filter(Boolean));
        return node;
    }

    function byNumber(a, b) {
        const left = (a.song_number || '').trim();
        const right = (b.song_number || '').trim();
        if (!left !== !right) return left ? -1 : 1;
        return left.localeCompare(right, undefined, { numeric: true }) || a.title.localeCompare(b.title);
    }

    function matches(...fields) {
        const needle = query.trim().toLowerCase();
        return !needle || fields.some((field) => (field || '').toLowerCase().includes(needle));
    }

    function route() {
        const params = new URLSearchParams(location.search);
        const id = (name) => (UUID.test(params.get(name) || '') ? params.get(name).toLowerCase() : null);
        return { church: id('church'), song: id('song') };
    }

    function linkTo(church, song) {
        const params = new URLSearchParams();
        if (church) params.set('church', church);
        if (song) params.set('song', song);
        const text = params.toString();
        return location.pathname + (text ? `?${text}` : '');
    }

    function go(church, song, replace = false) {
        history[replace ? 'replaceState' : 'pushState']({ inPage: true }, '', linkTo(church, song));
        query = '';
        search.value = '';
        render();
        window.scrollTo(0, 0);
    }

    function row({ number, title, detail, onClick, href }) {
        const children = [
            number ? el('span', { className: 'num', textContent: number }) : null,
            el('span', { className: 'label' }, title, detail ? el('small', { textContent: detail }) : null),
        ];
        if (href) return el('a', { className: 'row', href, target: '_blank', rel: 'noopener' }, ...children);
        return el('button', { className: 'row', type: 'button', onclick: onClick }, ...children);
    }

    function setHeader(title, subtitle, { back = false, reader = false, searchable = false } = {}) {
        $('title').textContent = title;
        $('subtitle').textContent = subtitle;
        $('back').hidden = !back;
        $('smaller').hidden = !reader;
        $('bigger').hidden = !reader;
        search.hidden = !searchable;
        document.title = `${title} — CSI Hymns Book`;
    }

    // ─── Screens ───

    function showChurches() {
        setHeader('Christmas Carols', 'Choose a church', { searchable: true });
        const nameOf = new Map(data.churches.map((c) => [c.id, c.name]));
        const churches = data.churches
            .filter((c) => matches(c.name, c.description))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((c) => {
                const count = data.songs.filter((s) => s.church_id === c.id).length;
                return row({ title: c.name, detail: `${count} ${count === 1 ? 'carol' : 'carols'}`, onClick: () => go(c.id) });
            });
        const songs = query.trim()
            ? data.songs
                .filter((s) => matches(s.title, s.song_number, s.lyrics))
                .sort(byNumber)
                .map((s) => row({ number: s.song_number, title: s.title, detail: nameOf.get(s.church_id), onClick: () => go(s.church_id, s.id) }))
            : [];
        content.replaceChildren(
            ...(query.trim() ? [] : [window.Christmas.hero()]),
            ...churches,
            ...(songs.length ? [el('h2', { className: 'section', textContent: 'Carols' }), ...songs] : []),
        );
        if (!churches.length && !songs.length) content.replaceChildren(el('p', { className: 'note', textContent: 'Nothing found.' }));
    }

    function showChurch(church) {
        setHeader(church.name, church.description || 'Christmas Carols', { back: true, searchable: true });
        const songs = data.songs
            .filter((s) => s.church_id === church.id && matches(s.title, s.song_number, s.lyrics))
            .sort(byNumber)
            .map((s) => row({ number: s.song_number, title: s.title, detail: s.scale, onClick: () => go(church.id, s.id) }));
        const pdfs = data.pdfs
            .filter((p) => p.church_id === church.id && matches(p.title, p.song_number) && /^https:\/\//i.test(p.pdf_url))
            .sort(byNumber)
            .map((p) => row({ number: p.song_number, title: p.title, detail: 'Sheet music (PDF)', href: p.pdf_url }));
        content.replaceChildren(
            ...songs,
            ...(pdfs.length ? [el('h2', { className: 'section', textContent: 'Sheet music' }), ...pdfs] : []),
        );
        if (!songs.length && !pdfs.length) {
            content.replaceChildren(el('p', { className: 'note', textContent: query ? 'Nothing found.' : 'No carols here yet.' }));
        }
    }

    function showSong(church, song) {
        setHeader(song.title, church ? church.name : 'Christmas Carols', { back: true, reader: true });
        const [first, english] = song.lyrics.split(ENGLISH_SEPARATOR);
        const lyrics = el('div', { className: 'lyrics', textContent: first.trim() });
        const tabs = english ? el('div', { className: 'tabs' }) : null;
        if (tabs) {
            const choices = [['ಕನ್ನಡ', first], ['English', english]];
            tabs.append(...choices.map(([label, text], index) => el('button', {
                type: 'button',
                textContent: label,
                ariaPressed: String(index === 0),
                onclick: (event) => {
                    lyrics.textContent = text.trim();
                    [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', String(b === event.currentTarget)));
                },
            })));
            [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0)));
        }

        const list = data.songs.filter((s) => s.church_id === song.church_id).sort(byNumber);
        const index = list.findIndex((s) => s.id === song.id);
        const step = (label, target) => el('button', {
            className: 'row',
            type: 'button',
            textContent: label,
            disabled: !target,
            onclick: () => { go(song.church_id, target.id, true); countSong(); },
        });

        const meta = [song.song_number ? `No. ${song.song_number}` : '', song.scale || ''].filter(Boolean).join(' · ');
        const credits = [
            song.lyrics_by ? `Lyrics Composition By: ${song.lyrics_by}` : '',
            song.music_by ? `Music Composition By: ${song.music_by}` : '',
        ].filter(Boolean);

        content.replaceChildren(...[
            meta ? el('p', { className: 'meta', textContent: meta }) : null,
            tabs,
            lyrics,
            credits.length ? el('div', { className: 'credits' }, ...credits.map((line) => el('p', { textContent: line }))) : null,
            el('div', { className: 'pager' }, step('← Previous', list[index - 1]), step('Next →', list[index + 1])),
        ].filter(Boolean));
    }

    function render() {
        if (!data) return;
        const { church: churchId, song: songId } = route();
        const song = songId && data.songs.find((s) => s.id === songId);
        const church = data.churches.find((c) => c.id === (song ? song.church_id : churchId));
        updateAppLinks();
        window.Christmas.screen(song ? 'song' : church ? 'church' : 'home');
        if (song) showSong(church, song);
        else if (church) showChurch(church);
        else showChurches();
        window.Christmas.decorate(content);
    }

    // ─── "Get the app" ───

    function openInAppUrl() {
        const { church, song } = route();
        const params = new URLSearchParams();
        if (church) params.set('church', church);
        if (song) params.set('song', song);
        // iPhone has no store fallback for this link, so it's only offered as "I already have it".
        if (isIos) return `csihymns://carol_share?${params}`;
        // Opens the app on this screen; goes to the Play Store if the app isn't installed.
        return `intent://carol_share?${params}#Intent;scheme=csihymns;package=com.reyzie.hymns;`
            + `S.browser_fallback_url=${encodeURIComponent(PLAY_URL)};end`;
    }

    function updateAppLinks() {
        const store = isIos ? APP_STORE_URL : PLAY_URL;
        $('bar-cta').href = isAndroid ? openInAppUrl() : store;
        $('bar-cta').textContent = isAndroid ? 'Open app' : 'Get app';
        $('gate-store').href = store;
        $('gate-store').textContent = isIos ? 'Download on the App Store' : 'Get it on Google Play';
        $('gate-store-alt').href = APP_STORE_URL;
        $('gate-store-alt').hidden = isIos || isAndroid; // on a computer, offer both stores
        $('gate-open').href = openInAppUrl();
        $('gate-open').hidden = !(isAndroid || isIos);
    }

    function showGate() {
        updateAppLinks();
        $('gate').hidden = false;
        document.body.classList.add('locked');
    }

    function hideGate() {
        $('gate').hidden = true;
        document.body.classList.remove('locked');
    }

    /** Asks again after a few carols, once per visit. */
    function countSong() {
        songsOpened += 1;
        if (songsOpened === SONGS_BEFORE_REMINDER) showGate();
    }

    // ─── Start ───

    $('gate-skip').addEventListener('click', hideGate);
    $('back').addEventListener('click', () => {
        if (history.state && history.state.inPage) {
            history.back();
            return;
        }
        const { church, song } = route();
        go(song ? church : null, null, true);
    });
    const resize = (delta) => {
        textSize = Math.min(2.2, Math.max(0.9, textSize + delta));
        document.documentElement.style.setProperty('--lyric-size', `${textSize}rem`);
    };
    $('smaller').addEventListener('click', () => resize(-0.15));
    $('bigger').addEventListener('click', () => resize(0.15));
    search.addEventListener('input', () => { query = search.value; render(); });
    content.addEventListener('click', (event) => {
        if (event.target.closest('button.row') && !event.target.closest('.pager') && route().song) countSong();
    });
    window.addEventListener('popstate', () => { query = ''; search.value = ''; render(); });

    async function start() {
        content.replaceChildren(el('p', { className: 'note', textContent: 'Loading carols…' }));
        try {
            data = await load();
            render();
        } catch (error) {
            console.error(error);
            content.replaceChildren(
                el('p', { className: 'note', textContent: "Couldn't load the carols. Check your internet and try again." }),
                el('button', { className: 'row', type: 'button', textContent: 'Try again', onclick: start }),
            );
        }
    }

    updateAppLinks();
    showGate();
    start();
})();
