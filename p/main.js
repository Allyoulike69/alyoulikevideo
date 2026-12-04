// main.js - Semua script termasuk video player

// ==================== SIDE RECOMMEND HEIGHT ALIGN ====================
// Membuat bagian bawah Recommend di side panel sejajar dengan videoInfoSideRow
function alignSideRecommendToInfoRow() {
    const sidePanel = document.querySelector('.side-panel');
    const recommend = sidePanel ? sidePanel.querySelector('.recommend-container') : null;
    const infoRow = document.getElementById('videoInfoSideRow');
    if (!recommend) return;

    // Di bawah 1111px side panel disembunyikan, jadi tidak perlu diatur
    if (window.innerWidth < 1111) {
        recommend.style.height = '';
        return;
    }
    if (!sidePanel || !infoRow || !sidePanel.classList.contains('is-visible') || infoRow.offsetParent === null) {
        recommend.style.height = '';
        return;
    }

    const recommendTop = recommend.getBoundingClientRect().top;
    const infoBottom = infoRow.getBoundingClientRect().bottom;
    const desiredHeight = Math.round(infoBottom - recommendTop);

    if (desiredHeight > 150) {
        recommend.style.height = desiredHeight + 'px';
    } else {
        recommend.style.height = '';
    }
}

function scheduleSideRecommendAlign() {
    requestAnimationFrame(() => {
        alignSideRecommendToInfoRow();
        requestAnimationFrame(alignSideRecommendToInfoRow);
    });
}

window.addEventListener('resize', scheduleSideRecommendAlign);
window.addEventListener('load', () => {
    scheduleSideRecommendAlign();
    const sidePanel = document.querySelector('.side-panel');
    if (!sidePanel || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(scheduleSideRecommendAlign);
    const episodesSection = sidePanel.querySelector('.video-section-side');
    const infoRow = document.getElementById('videoInfoSideRow');
    if (episodesSection) observer.observe(episodesSection);
    if (infoRow) observer.observe(infoRow);
});

// ==================== VIDEO PLAYER FUNCTION ====================
function initVideoPlayer(containerId, videoIds) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error('Container tidak ditemukan:', containerId);
        return;
    }
    
    if (!videoIds || !Array.isArray(videoIds) || videoIds.length === 0) {
        console.error('videoIds harus berupa array yang berisi ID video');
        container.innerHTML = '<div style="color:red;padding:20px;text-align:center">Error: Video IDs tidak ditemukan</div>';
        return;
    }
    
    console.log('Membuat daftar episode untuk ID:', videoIds);
    container.innerHTML = '';
    
    let currentEpisode = -1;

    const _effForEp = (typeof getEffectiveLink === 'function' && getEffectiveLink()) || (window.location.pathname.split('/').pop() || 'index');
    const storageKey = 'vh_ep_' + _effForEp;
    const savedEpisode = sessionStorage.getItem(storageKey);
    if (savedEpisode !== null) {
        const parsed = parseInt(savedEpisode, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed < videoIds.length) {
            currentEpisode = parsed;
        }
    }
    
    let posterUrl = '';
    let autoTitle = (typeof getAutoTitleFromFileName === 'function') ? getAutoTitleFromFileName() : '';
    const currentFileName = (typeof getEffectiveLink === 'function' && getEffectiveLink()) || decodeURIComponent(window.location.pathname.split('/').pop());
    let posterMatch = allVideos.find(v => {
        const vLink = (v.link || "").trim();
        return vLink === currentFileName ||
               vLink === currentFileName.replace('.html', '') + '.html' ||
               vLink === currentFileName.replace('.html', '');
    });
    if (!posterMatch) posterMatch = allVideos.find(v => titleMatches(v.title, autoTitle));
    if (!posterMatch && window.CURRENT_TITLE) posterMatch = allVideos.find(v => titleMatches(v.title, window.CURRENT_TITLE));
    if (posterMatch) posterUrl = posterMatch.image || '';
    if (posterMatch && posterMatch.title) window.SELECTED_VIDEO_TITLE = posterMatch.title;

    const getEpisodeImage = (index) => (window.EPISODE_IMAGES && window.EPISODE_IMAGES[index])
        ? window.EPISODE_IMAGES[index]
        : posterUrl;
    
    const episodeCollapseState = {};

    function setSidePanelVisible(visible) {
        const sidePanelEl = document.querySelector('.side-panel');
        if (sidePanelEl) sidePanelEl.classList.toggle('is-visible', visible);
        const layoutEl = document.querySelector('.video-layout');
        if (layoutEl) layoutEl.classList.toggle('side-panel-hidden', !visible);
        scheduleSideRecommendAlign();
    }

    function setupEpisodeShowMore(target) {
        const isSide = target.id === 'sideepisodeButtons';
        const p = isSide ? 'sideepisode-' : 'episode-';
        const btn = document.querySelector(`.${p}show-more-btn[data-target="${target.id}"]`);
        const wrap = btn ? btn.closest(`.${p}show-more-wrap`) : null;
        if (!btn) return;

        const getCols = () => {
            const w = window.innerWidth;
            if (w >= 1401) return 3;
            if (w >= 601) return 2;
            return 1;
        };
        const getCollapsedHeight = () => {
            const items = Array.from(target.querySelectorAll(`.${p}item`));
            const limit = target.id === 'sideepisodeButtons' ? getCols() * 4 : getCols() * 2; // 4 rows for side
            if (!items.length) return 0;
            const visible = items.slice(0, limit);
            const gridRect = target.getBoundingClientRect();
            let maxBottom = 0;
            visible.forEach(it => {
                const r = it.getBoundingClientRect();
                maxBottom = Math.max(maxBottom, r.bottom - gridRect.top);
            });
            const cs = getComputedStyle(target);
            const pb = parseFloat(cs.paddingBottom) || 0;
            return Math.ceil(maxBottom + pb);
        };
        const setGridHeight = (expanded, animate = true) => {
            const full = target.scrollHeight;
            if (!animate) {
                target.style.transition = 'none';
                target.style.maxHeight = expanded ? 'none' : getCollapsedHeight() + 'px';
                target.offsetHeight;
                target.style.transition = 'max-height 0.35s ease';
                return;
            }
            if (expanded) {
                const start = target.getBoundingClientRect().height;
                target.style.maxHeight = start + 'px';
                target.offsetHeight;
                target.style.maxHeight = full + 'px';
                const onEnd = (e) => {
                    if (e.propertyName !== 'max-height') return;
                    target.style.maxHeight = 'none';
                    target.removeEventListener('transitionend', onEnd);
                };
                target.addEventListener('transitionend', onEnd);
            } else {
                const start = target.getBoundingClientRect().height;
                target.style.maxHeight = start + 'px';
                target.offsetHeight;
                target.style.maxHeight = getCollapsedHeight() + 'px';
            }
        };
        const apply = (animate = false) => {
            const items = target.querySelectorAll(`.${p}item`);
            const limit = getCols() * 2;
            if (target.id === 'sideepisodeButtons') {
                target.style.maxHeight = '500px';
                target.style.overflowY = 'auto';
                btn.style.display = 'none';
                if (wrap) wrap.style.display = 'none';
                return;
            }
            // Jangan hitung tinggi saat container masih tersembunyi,
            // karena hasilnya bisa 0px dan membuat daftar episode tidak terlihat.
            if (target.offsetParent === null) return;
            if (items.length <= limit) {
                target.style.maxHeight = 'none';
                btn.style.display = 'none';
                btn.textContent = 'Show more';
                if (wrap) wrap.classList.remove('is-collapsed');
                return;
            }
            btn.style.display = 'inline-flex';
            const expanded = episodeCollapseState[target.id] === true;
            if (expanded) {
                btn.textContent = 'Show less';
                if (wrap) wrap.classList.remove('is-collapsed');
                setGridHeight(true, animate);
            } else {
                btn.textContent = 'Show more';
                if (wrap) wrap.classList.add('is-collapsed');
                setGridHeight(false, animate);
            }
        };

        if (episodeCollapseState[target.id] === undefined) episodeCollapseState[target.id] = false;
        btn.onclick = () => {
            episodeCollapseState[target.id] = !episodeCollapseState[target.id];
            apply(true);
        };
        requestAnimationFrame(() => apply(false));
        if (!target.dataset.collapseResizeBound) {
            target.dataset.collapseResizeBound = '1';
            window.addEventListener('resize', () => apply(false));
        }
    }

    function renderEpisodeList() {
        const episodeListContainer = document.getElementById('episodeListContainer');
        const episodeButtons = document.getElementById('episodeButtons');
        const episodeListContainer2 = document.getElementById('episodeListContainer2');
        const episodeButtons2 = document.getElementById('episodeButtons2');
        const sideepisodeButtons = document.getElementById('sideepisodeButtons');
        const targets = [episodeButtons, episodeButtons2, sideepisodeButtons].filter(Boolean);

        const rawEpScore = (posterMatch && posterMatch.rating && String(posterMatch.rating).trim()) ? String(posterMatch.rating).trim() : '';
        const numericEpScore = rawEpScore ? parseFloat(rawEpScore) : NaN;
        const epScore = !rawEpScore ? '-' : (isNaN(numericEpScore) ? rawEpScore : numericEpScore.toFixed(1));
        const epSinopsis = (posterMatch && posterMatch.sinopsis && String(posterMatch.sinopsis).trim()) ? String(posterMatch.sinopsis).trim() : '';
        
        targets.forEach(target => {
            const useActive = target.id === 'episodeButtons2' || target.id === 'sideepisodeButtons';
            const p = target.id === 'sideepisodeButtons' ? 'sideepisode-' : 'episode-';
            target.innerHTML = videoIds.map((_, index) => {
                const num = (index + 1).toString().padStart(2, '0');
                const episodeImg = (window.EPISODE_IMAGES && window.EPISODE_IMAGES[index]) ? window.EPISODE_IMAGES[index] : posterUrl;
                const thumbHtml = episodeImg
                    ? `<img class="${p}thumb" src="${escapeHtml(episodeImg)}" alt="Episode ${num}" loading="lazy">`
                    : `<div class="${p}thumb ${p}thumb-placeholder"><i class="fa-solid fa-play"></i></div>`;
                return `
                    <div class="${p}item${useActive && index === currentEpisode ? ' active' : ''}" data-index="${index}">
                        <span class="${p}badge">Ep${index + 1}</span>
                        <div class="${p}row">
                            <div class="${p}thumb-wrap">${thumbHtml}</div>
                            <div class="${p}info">
                                <div class="${p}info-top">
                                    <div class="${p}item-title">Episode ${num}</div>
                                    <div class="${p}item-score"><i class="fa-solid fa-star"></i> ${escapeHtml(epScore)}</div>
                                </div>
                                ${epSinopsis ? `<div class="${p}item-synopsis">${escapeHtml(epSinopsis)}</div>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
            
            target.querySelectorAll(`.${p}item`).forEach(item => {
                item.addEventListener('click', () => {
                    if (item.classList.contains('active')) return;
                    currentEpisode = parseInt(item.getAttribute('data-index'), 10);
                    renderEpisodeList();
                    playEpisode(currentEpisode);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                });
            });

            setupEpisodeShowMore(target);

            // Side panel punya area scroll sendiri: pastikan episode aktif terlihat
            if (target.id === 'sideepisodeButtons') {
                requestAnimationFrame(() => {
                    const activeEl = target.querySelector('.sideepisode-item.active');
                    if (!activeEl) return;
                    if (target.scrollHeight <= target.clientHeight) return;
                    const contentTop = activeEl.getBoundingClientRect().top - target.getBoundingClientRect().top + target.scrollTop;
                    const desired = contentTop - (target.clientHeight - activeEl.offsetHeight) / 2;
                    const maxScroll = target.scrollHeight - target.clientHeight;
                    target.scrollTop = Math.max(0, Math.min(desired, maxScroll));
                });
            }
        });

        document.querySelectorAll('.episode-list-title').forEach(el => {
            el.textContent = `Episodes (${videoIds.length} total)`;
        });

        const sideTitle = document.querySelector('.sideepisode-list-title');
        if (sideTitle) {
            const shown = currentEpisode >= 0 ? currentEpisode + 1 : 1;
            sideTitle.textContent = `Episode ${shown}/${videoIds.length}`;
        }
    }
    
    function playEpisode(index) {
        sessionStorage.setItem(storageKey, String(index));
        const sideTitleLive = document.querySelector('.sideepisode-list-title');
        if (sideTitleLive) sideTitleLive.textContent = `Episode ${index + 1}/${videoIds.length}`;
        const num = (index + 1).toString().padStart(2, '0');
        const embedUrl = `https://abyssplayer.com/${videoIds[index]}`;
        const fullTitle = (posterMatch && posterMatch.title) ? posterMatch.title : (window.SELECTED_VIDEO_TITLE || autoTitle || '');
        if (typeof window.VH_hitWatch === 'function') window.VH_hitWatch(fullTitle);
        const info2TitleText = document.querySelector('#videoInfoContainer2 .video-title-plain .vtp-text');
        const info2TitleEp = document.querySelector('#videoInfoContainer2 .video-title-plain .vtp-ep');
        if (info2TitleText) info2TitleText.textContent = fullTitle || 'Untitled';
        if (info2TitleEp) info2TitleEp.textContent = ` - Episode ${index + 1}`;
        const hasPrev = index > 0;
        const hasNext = index < videoIds.length - 1;
        const episodeImage = getEpisodeImage(index);
        const wrapperBgStyle = episodeImage
            ? ` style="background-image: url('${escapeHtml(episodeImage)}'); background-size: cover; background-position: center;"`
            : '';
        const posterHtml = episodeImage
            ? `<div class="video-player-poster" title="Klik untuk memutar episode">
                   <img src="${escapeHtml(episodeImage)}" alt="Episode ${num}" loading="lazy">
                   <span class="video-player-poster-play"><i class="fa-solid fa-play"></i></span>
               </div>`
            : '';
        container.innerHTML = `
            <div class="episode-container">
                <div class="video-player-wrapper"${wrapperBgStyle}>
                    <div class="v-frame"${wrapperBgStyle}>
                        <iframe 
                            src="${embedUrl}" 
                            allowfullscreen 
                            loading="lazy"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        ></iframe>
                    </div>
                    ${posterHtml}
                </div>
                <div class="episode-nav">
                    <button class="episode-nav-btn" id="epPrevBtn" ${hasPrev ? '' : 'disabled'}><i class="fa-solid fa-chevron-left"></i> Prev</button>
                    <button class="episode-nav-btn episode-nav-center" id="epListBtn"><i class="fa-solid fa-list"></i> Daftar Episode</button>
                    <button class="episode-nav-btn" id="epNextBtn" ${hasNext ? '' : 'disabled'}>Next <i class="fa-solid fa-chevron-right"></i></button>
                </div>
            </div>
        `;
        const epContainer = container.querySelector('.episode-container');
        if (epContainer) epContainer.style.display = 'block';
        setSidePanelVisible(true);

        // Thumbnail episode tampil di depan player sampai tombol play ditekan.
        // Tombol play kita memicu player agar langsung memutar.
        const posterEl = container.querySelector('.video-player-poster');
        if (posterEl) {
            posterEl.addEventListener('click', (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                posterEl.classList.add('is-hidden');

                const iframe = container.querySelector('.v-frame iframe');
                if (!iframe) return;

                // Coba beberapa format perintah play untuk player pihak ketiga
                try {
                    const target = iframe.contentWindow;
                    target.postMessage('play', '*');
                    target.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: '' }), '*');
                    target.postMessage({ type: 'play' }, '*');
                } catch (err) {}

                // Pastikan player dimuat ulang dengan autoplay
                const autoplayUrl = `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=1`;
                if (iframe.src !== autoplayUrl) iframe.src = autoplayUrl;
            });
        }

        function showInitialView() {
            sessionStorage.removeItem(storageKey);
            if (epContainer) epContainer.style.display = 'none';
            const infoV1 = document.getElementById('videoInfoContainer');
            const listV1 = document.getElementById('episodeListContainer');
            const listV2 = document.getElementById('episodeListContainer2');
            if (infoV1) infoV1.style.display = 'flex';
            if (listV1) listV1.style.display = 'block';
            const infoSideRow = document.getElementById('videoInfoSideRow');
            if (infoSideRow) infoSideRow.classList.remove('is-visible');
            if (listV2) listV2.style.display = 'none';
            // Hitung ulang tinggi daftar episode setelah container terlihat kembali
            const episodeButtonsV1 = document.getElementById('episodeButtons');
            if (episodeButtonsV1) {
                episodeButtonsV1.style.maxHeight = 'none';
                setupEpisodeShowMore(episodeButtonsV1);
            }
            // Hapus penanda episode aktif karena player sedang disembunyikan
            document.querySelectorAll('.episode-item.active, .sideepisode-item.active')
                .forEach(el => el.classList.remove('active'));
            const sideTitleReset = document.querySelector('.sideepisode-list-title');
            if (sideTitleReset) sideTitleReset.textContent = `Episode 1/${videoIds.length}`;
        }

        const centerBtn = container.querySelector('.episode-nav-center');
        if (centerBtn) centerBtn.addEventListener('click', () => {
            setSidePanelVisible(false);
            showInitialView();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        const prevBtn = document.getElementById('epPrevBtn');
        const nextBtn = document.getElementById('epNextBtn');
        if (prevBtn) prevBtn.addEventListener('click', () => {
            if (index > 0) {
                currentEpisode = index - 1;
                renderEpisodeList();
                playEpisode(currentEpisode);
            }
        });
        if (nextBtn) nextBtn.addEventListener('click', () => {
            if (index < videoIds.length - 1) {
                currentEpisode = index + 1;
                renderEpisodeList();
                playEpisode(currentEpisode);
            }
        });

        const infoV1 = document.getElementById('videoInfoContainer');
        const listV1 = document.getElementById('episodeListContainer');
        const listV2 = document.getElementById('episodeListContainer2');
        if (infoV1) infoV1.style.display = 'none';
        if (listV1) listV1.style.display = 'none';
        const infoSideRow = document.getElementById('videoInfoSideRow');
        if (infoSideRow) infoSideRow.classList.add('is-visible');
        if (listV2) listV2.style.display = 'block';
        // .video-section-side (sideepisodeListContainer) sengaja TIDAK disembunyikan,
        // supaya daftar episode di side panel tetap tampil.
    }
    
    // diekspos supaya tombol "Watch Ep 1" bisa memutar episode pertama
    window.VH_playEpisode = playEpisode;

    // Pastikan side panel hanya berisi sideepisodeListContainer (buang sisa side-tabs/side-block lama)
    const sidePanelEl = document.querySelector('.side-panel');
    if (sidePanelEl) {
        const injectedStyle = document.getElementById('side-panel-style');
        if (injectedStyle) injectedStyle.remove();
        sidePanelEl.querySelectorAll('.side-tabs, .side-block').forEach(el => el.remove());
        const sideSection = sidePanelEl.querySelector('.video-section-side');
        if (sideSection) {
            sideSection.style.display = '';
            sideSection.style.removeProperty('display');
        }
    }

    renderEpisodeList();
    
    if (currentEpisode >= 0) {
        playEpisode(currentEpisode);
    }
    
    console.log('Daftar episode selesai, jumlah episode:', videoIds.length);
}

// ==================== KONSTANTA ====================
// LOCALHOST - karena file ini di dalam folder p/
const DATA_URL = "daftar.json";
const DATA_VIDEO_URL = "id-video.json";
const DATA_VIDEO_FALLBACK = "video-data.json";
// Multi-file kayak comichen: daftar..daftar5 + id-video..id-video5 (yang belum ada = kosong)
const DATA_FILES = ["daftar.json", "daftar2.json", "daftar3.json", "daftar4.json", "daftar5.json"];
const DATA_VIDEO_FILES = ["id-video.json", "id-video2.json", "id-video3.json", "id-video4.json", "id-video5.json", "video-data.json"];
const BASE_URL = "";
const BASE_PAGE = "base.html";
const HOME_URL = "../index.html";
const COMIC_URL = "https://allyoulikecomic.pages.dev/";
const VIDEO34_URL = "../comingsoon.html";
const SEARCH_PAGE_URL = "../search.html";

let videoDataMap = {};
function getLinkParam() {
    try {
        const p = new URLSearchParams(window.location.search);
        return p.get('link') || p.get('title') || p.get('v');
    } catch(e) { return null; }
}
function stripHtmlExt(s) {
    if (!s) return s;
    return String(s).replace(/\.html$/i, '');
}
function buildVideoUrl(link) {
    if (!link) return BASE_PAGE;
    if (link.startsWith('http')) return link;
    // Pretty URL: /p/Judul (tanpa .html, tanpa base.html?link=)
    return encodeURIComponent(stripHtmlExt(link));
}
function getEffectiveLink() {
    const lp = getLinkParam();
    if (lp) return lp;
    try {
        const fn = decodeURIComponent(window.location.pathname.split('/').pop() || '');
        if (!fn || fn === '') return null;
        const low = fn.toLowerCase();
        // abaikan file asli
        if (['base.html','daftar.json','id-video.json','video-data.json','main.js','header.html','footer.html','topbanner.html','middlebanner.html','bottombanner.html','sosialbar.html'].includes(low)) return null;
        return fn;
    } catch(e) {}
    return null;
}
function findVideoByLink(effectiveLink) {
    if (!effectiveLink || !allVideos.length) return null;
    const dec = (() => { try { return decodeURIComponent(effectiveLink); } catch(e){ return effectiveLink; } })();
    const candidates = [effectiveLink, dec];
    // tambah / hapus .html biar cocok dua-duanya
    const extra = [];
    candidates.forEach(c => {
        extra.push(c);
        if (/\.html$/i.test(c)) extra.push(stripHtmlExt(c));
        else extra.push(c + '.html');
    });
    for (const cand of extra) {
        const found = allVideos.find(v => {
            const vl = (v.link || '').trim();
            return vl === cand || vl.toLowerCase() === String(cand).toLowerCase();
        });
        if (found) return found;
    }
    return null;
}
function getVideoDataEntry(linkKey) {
    if (!linkKey || !videoDataMap) return null;
    if (videoDataMap[linkKey]) return videoDataMap[linkKey];
    try {
        const dec = decodeURIComponent(linkKey);
        if (videoDataMap[dec]) return videoDataMap[dec];
    } catch(e) {}
    if (/\.html$/i.test(linkKey)) {
        const s = stripHtmlExt(linkKey);
        if (videoDataMap[s]) return videoDataMap[s];
    } else {
        if (videoDataMap[linkKey + '.html']) return videoDataMap[linkKey + '.html'];
    }
    return null;
}

let allVideos = [];
let selectedVideo = null;

// ==================== FUNGSI UTILITY ====================
function escapeHtml(str) { 
    if (!str) return ''; 
    return str.replace(/[&<>]/g, m => m === '&' ? '&amp;' : m === '<' ? '&lt;' : m === '>' ? '&gt;' : m); 
}

function goHome() { window.location.href = HOME_URL; }
function goComic() { window.location.href = COMIC_URL; }
function openVideo34() { window.open(VIDEO34_URL, '_blank'); }
function goToSearchPage(query) { 
    if (query.trim()) window.location.href = `${SEARCH_PAGE_URL}?q=${encodeURIComponent(query.trim())}`; 
}
function filterByGenre(genre) { window.location.href = `${HOME_URL}?genre=${encodeURIComponent(genre)}`; }

function getRandomVideo() { 
    if (!allVideos.length) return; 
    const randomItem = allVideos[Math.floor(Math.random() * allVideos.length)]; 
    window.open(buildVideoUrl(randomItem.link), '_blank'); 
}

// ==================== PENCOCOKAN JUDUL (TAHAN BEDA TANDA BACA) ====================
function titleMatches(videoTitle, queryTitle) {
    if (!videoTitle) return false;
    if (videoTitle.toLowerCase().includes(queryTitle.toLowerCase())) return true;
    const normalize = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const clean = (n) => n
        .replace(/gyaru/g, 'gal')
        .replace(/ananii/g, 'ananie')
        .replace(/(ova|sub|eng|subeng|theanimation|episode|season|subindonesia|batch)+$/g, '');
    const v = clean(normalize(videoTitle));
    const q = clean(normalize(queryTitle));
    return q !== '' && (v.includes(q) || q.includes(v));
}

// ==================== FUNGSI OTOMATIS AMBIL JUDUL DARI NAMA FILE ====================
function getAutoTitleFromFileName() {
    const fileName = window.location.pathname.split('/').pop();
    let titleFromFileName = fileName.replace('.html', '').replace(/%20/g, ' ').replace(/\+/g, ' ');
    titleFromFileName = decodeURIComponent(titleFromFileName);
    return titleFromFileName;
}

// ==================== FUNGSI REKOMENDASI BERDASARKAN GENRE (BARU, TANPA CACHE) ====================
function getGenreRecommendations(videos, currentVideo, count = 12, minSameGenre = 1, excludeLinks = []) {
    // TIDAK PAKAI CACHE, selalu generate baru setiap load
    
    if (excludeLinks && excludeLinks.length > 0) {
        videos = videos.filter(v => !excludeLinks.includes(v.link));
    }
    
    if (!currentVideo || !currentVideo.genre || currentVideo.genre.trim() === '') {
        // Jika tidak ada genre, random saja
        let randomVideos = videos.filter(v => v.title !== currentVideo?.title);
        for (let i = randomVideos.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [randomVideos[i], randomVideos[j]] = [randomVideos[j], randomVideos[i]];
        }
        return randomVideos.slice(0, count);
    }
    
    // Ambil genre dari video saat ini
    const currentGenres = currentVideo.genre.split(',').map(g => g.trim().toLowerCase());
    
    // Cari video dengan genre yang sama (prioritas utama)
    let sameGenreVideos = videos.filter(v => {
        if (v.title === currentVideo.title) return false;
        if (!v.genre) return false;
        const videoGenres = v.genre.split(',').map(g => g.trim().toLowerCase());
        const matchCount = currentGenres.filter(g => videoGenres.includes(g)).length;
        return matchCount >= minSameGenre;
    });
    
    // Urutkan berdasarkan jumlah genre yang cocok (tertinggi dulu), lalu acak dalam grup yang sama
    sameGenreVideos = sameGenreVideos.map(v => {
        const videoGenres = v.genre.split(',').map(g => g.trim().toLowerCase());
        const matchCount = currentGenres.filter(g => videoGenres.includes(g)).length;
        return { video: v, matchCount };
    });
    sameGenreVideos.sort((a, b) => {
        if (a.matchCount !== b.matchCount) return b.matchCount - a.matchCount;
        return Math.random() - 0.5;
    });
    sameGenreVideos = sameGenreVideos.map(x => x.video);
    
    // Jika kurang dari count, tambahkan video random lainnya
    if (sameGenreVideos.length < count) {
        const otherVideos = videos.filter(v => 
            v.title !== currentVideo.title && 
            !sameGenreVideos.some(existing => existing.title === v.title)
        );
        
        // Acak video lainnya
        for (let i = otherVideos.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [otherVideos[i], otherVideos[j]] = [otherVideos[j], otherVideos[i]];
        }
        
        const needed = count - sameGenreVideos.length;
        sameGenreVideos = [...sameGenreVideos, ...otherVideos.slice(0, needed)];
    }
    
    return sameGenreVideos.slice(0, count);
}

// ==================== RENDER SLIDER ====================
function renderSlider(trackId, videos, isNewUpdate = false) {
    const track = document.getElementById(trackId);
    if (!track) return;
    if (videos.length === 0) { 
        track.innerHTML = '<div style="padding:20px;text-align:center">Tidak ada video</div>'; 
        return; 
    }
    track.innerHTML = '';
    videos.forEach((video) => {
        const link = buildVideoUrl(video.link);
        const imgUrl = video.image || 'https://placehold.co/400x225/222/fff?text=No+Image';
        const title = video.title || 'Untitled';
        const newBadge = isNewUpdate ? '<span class="badge-new">NEW</span>' : '';
        track.innerHTML += `
            <div class="slider-item" data-url="${link}">
                <div class="slider-thumb">
                    <img src="${imgUrl}" loading="lazy" onerror="this.src='https://placehold.co/400x225/222/fff?text=Error'">
                    <div class="slider-play-overlay"><i class="fa-solid fa-play"></i></div>
                    ${newBadge}
                </div>
                <div class="title-post">${escapeHtml(title)}</div>
            </div>
        `;
    });
    document.querySelectorAll(`#${trackId} .slider-item`).forEach(item => {
        item.addEventListener('click', () => { 
            const url = item.getAttribute('data-url'); 
            if(url) window.open(url, '_blank'); 
        });
    });
}

function createSlider(trackId, prevBtnId, nextBtnId) {
    let currentIdx = 0;
    const track = document.getElementById(trackId);
    if (!track) return;
    
    function updateDimensions() {
        const itemsList = document.querySelectorAll(`#${trackId} .slider-item`);
        if (itemsList.length === 0) return;
        let visibleColumns = 4;
        if (window.innerWidth <= 600) visibleColumns = 2;
        else if (window.innerWidth <= 900) visibleColumns = 3;
        let maxIndex = Math.max(0, itemsList.length - visibleColumns);
        if (currentIdx > maxIndex) currentIdx = maxIndex;
        if (currentIdx < 0) currentIdx = 0;
        const itemWidth = itemsList[0].offsetWidth;
        const gap = 15;
        track.style.transform = `translateX(-${currentIdx * (itemWidth + gap)}px)`;
        const prevBtn = document.getElementById(prevBtnId);
        const nextBtn = document.getElementById(nextBtnId);
        if (prevBtn) prevBtn.disabled = (currentIdx === 0);
        if (nextBtn) nextBtn.disabled = (currentIdx === maxIndex || maxIndex === 0);
    }
    
    function moveSlide(direction) {
        const itemsList = document.querySelectorAll(`#${trackId} .slider-item`);
        if (itemsList.length === 0) return;
        let visibleColumns = 4;
        if (window.innerWidth <= 600) visibleColumns = 2;
        else if (window.innerWidth <= 900) visibleColumns = 3;
        let maxIndex = Math.max(0, itemsList.length - visibleColumns);
        currentIdx += direction;
        if (currentIdx < 0) currentIdx = 0;
        if (currentIdx > maxIndex) currentIdx = maxIndex;
        const itemWidth = itemsList[0].offsetWidth;
        const gap = 15;
        track.style.transform = `translateX(-${currentIdx * (itemWidth + gap)}px)`;
        const prevBtn = document.getElementById(prevBtnId);
        const nextBtn = document.getElementById(nextBtnId);
        if (prevBtn) prevBtn.disabled = (currentIdx === 0);
        if (nextBtn) nextBtn.disabled = (currentIdx === maxIndex || maxIndex === 0);
    }
    
    const prevBtn = document.getElementById(prevBtnId);
    const nextBtn = document.getElementById(nextBtnId);
    if (prevBtn) prevBtn.onclick = () => moveSlide(-1);
    if (nextBtn) nextBtn.onclick = () => moveSlide(1);
    window.addEventListener('resize', updateDimensions);
    updateDimensions();
}

// ==================== DRAG-TO-SCROLL UNTUK SLIDER GRID ====================
function enableSliderDrag(slider) {
    if (!slider) return;
    slider.style.touchAction = 'pan-x pan-y';
    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let hasDragged = false;
    let lastX = 0;
    let lastTime = 0;
    let velocity = 0;
    let rafId = null;

    const stopAnim = () => {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    };

    const snapToNearest = (currentScroll) => {
        const cards = slider.querySelectorAll('.video-item');
        if (!cards.length) return currentScroll;
        const gap = parseInt(getComputedStyle(slider).gap) || 5;
        const cardWidth = cards[0].offsetWidth + gap;
        const index = Math.round(currentScroll / cardWidth);
        return Math.max(0, Math.min(index * cardWidth, slider.scrollWidth - slider.clientWidth));
    };

    const animateTo = (target, duration, easing) => {
        stopAnim();
        const start = slider.scrollLeft;
        const diff = target - start;
        const startTime = performance.now();
        const step = (now) => {
            const t = Math.min(1, (now - startTime) / duration);
            const eased = easing(t);
            slider.scrollLeft = start + diff * eased;
            if (t < 1) {
                rafId = requestAnimationFrame(step);
            } else {
                rafId = null;
                slider.scrollLeft = target;
            }
        };
        rafId = requestAnimationFrame(step);
    };

    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    const release = (e) => {
        if (!isDown) return;
        isDown = false;
        slider.style.cursor = 'grab';
        if (slider.releasePointerCapture) {
            try { slider.releasePointerCapture(e.pointerId); } catch (err) {}
        }

        const now = performance.now();
        const dt = now - lastTime;
        if (dt > 0) velocity = (slider.scrollLeft - lastX) / dt * 16.7;
        else velocity = 0;

        if (hasDragged && Math.abs(velocity) > 0.5) {
            let target = slider.scrollLeft - velocity * 12;
            target = Math.max(0, Math.min(target, slider.scrollWidth - slider.clientWidth));
            const snap = snapToNearest(target);
            const dist = Math.abs(snap - slider.scrollLeft);
            const duration = Math.min(700, 350 + dist * 0.35);
            animateTo(snap, duration, easeOutQuart);
        } else if (hasDragged) {
            const snap = snapToNearest(slider.scrollLeft);
            animateTo(snap, 300, easeOutCubic);
        }
    };

    slider.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        stopAnim();
        isDown = true;
        hasDragged = false;
        velocity = 0;
        e.preventDefault();
        startX = e.pageX - slider.offsetLeft;
        scrollLeft = slider.scrollLeft;
        lastX = slider.scrollLeft;
        lastTime = performance.now();
        slider.style.cursor = 'grabbing';
        if (slider.setPointerCapture) {
            try { slider.setPointerCapture(e.pointerId); } catch (err) {}
        }
    });

    slider.addEventListener('pointermove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - slider.offsetLeft;
        const walk = x - startX;
        if (Math.abs(walk) > 5) hasDragged = true;
        slider.scrollLeft = scrollLeft - walk;

        const now = performance.now();
        const dt = now - lastTime;
        if (dt > 0) {
            velocity = ((slider.scrollLeft - lastX) / dt) * 16.7;
        }
        lastX = slider.scrollLeft;
        lastTime = now;
    });

    slider.addEventListener('dragstart', (e) => e.preventDefault());
    slider.addEventListener('pointerup', release);
    slider.addEventListener('pointercancel', release);
    slider.addEventListener('pointerleave', (e) => {
        if (isDown && e.pointerType === 'mouse') {
            release(e);
        }
    });

    slider.addEventListener('click', (e) => {
        if (hasDragged) {
            e.preventDefault();
            e.stopPropagation();
            hasDragged = false;
            return;
        }
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const card = el ? el.closest('.video-item') : null;
        if (card) {
            const url = card.getAttribute('data-url');
            if (url) {
                e.preventDefault();
                e.stopPropagation();
                window.open(url, '_blank');
            }
        }
        hasDragged = false;
    }, true);
}

// ==================== RENDER VIDEO GRID (seperti index) ====================
function renderVideoGrid(videos, gridId, isNewUpdate = false, prefix = 'similar') {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    if (videos.length === 0) {
        grid.innerHTML = '<div style="padding:20px;text-align:center">Tidak ada video</div>';
        return;
    }
    grid.innerHTML = '';
    const itemClass = prefix === 'similar' ? 'video-item' : `${prefix}-item`;
    videos.forEach((video, idx) => {
        const link = buildVideoUrl(video.link);
        const imgUrl = video.image || 'https://placehold.co/300x450?text=Video+Thumb';
        const title = video.title || 'Untitled Video';
        const ratingText = (video.rating && video.rating.trim())
            ? (() => {
                const r = parseFloat(video.rating.trim());
                return isNaN(r) ? video.rating.trim() : r.toFixed(1);
            })()
            : '-';
        const synopsisText = (video.sinopsis && String(video.sinopsis).trim()) ? String(video.sinopsis).trim() : '';
        const synopsisHtml = synopsisText ? `<div class="${prefix}-synopsis">${escapeHtml(synopsisText)}</div>` : '';
        const yearMatch = String(video['First air date'] || '').match(/\b(\d{4})\b/);
        const yearText = yearMatch ? yearMatch[1] : '';
        const episodeRaw = String(video.episode || '').trim();
        const episodeText = episodeRaw ? `${episodeRaw} Episodes` : '';
        const metaParts = [yearText, episodeText].filter(Boolean);
        const metaHtml = metaParts.length
            ? `<div class="${prefix}-meta">${metaParts.map(part => `<span>${escapeHtml(part)}</span>`).join('')}</div>`
            : '';
        // Recommend hanya menampilkan thumbnail (tanpa wrapper info)
        const infoHtml = prefix === 'recommend' ? '' : `
                    <div class="${prefix}-info">
                        <div class="${prefix}-info-top">
                            <div class="${prefix}-title">${escapeHtml(title)}</div>
                            <div class="${prefix}-score"><i class="fa-solid fa-star"></i> ${escapeHtml(ratingText)}</div>
                        </div>
                        ${synopsisHtml}
                        ${metaHtml}
                    </div>
                `;
        grid.innerHTML += `
            <div class="${itemClass}" data-url="${link}">
                <div class="${prefix}-row">
                    <div class="${prefix}-thumb-wrap">
                        <img class="${prefix}-thumb" src="${escapeHtml(imgUrl)}" loading="lazy" draggable="false"
                             onerror="this.src='https://placehold.co/300x450?text=Video+Unavailable'">
                    </div>
                    ${infoHtml}
                </div>
            </div>
        `;
    });
    document.querySelectorAll(`#${gridId} .${itemClass}`).forEach(card => {
        card.addEventListener('click', (e) => {
            const url = card.getAttribute('data-url');
            if (url) window.open(url, '_blank');
        });
    });
}

// ==================== SHOW MORE GRID (SIMILAR / RECOMMEND) ====================
function setupVideoGridShowMore(grid, showMoreBtn) {
    if (!grid || !showMoreBtn) return;

    const getRowLimit = () => {
        const w = window.innerWidth;
        if (w >= 1401) return 3;
        if (w >= 601) return 2;
        return 1;
    };
    const getCollapsedHeight = () => {
        const items = Array.from(grid.querySelectorAll('.video-item'));
        const limit = getRowLimit();
        if (!items.length) return 0;
        const visible = items.slice(0, limit);
        const gridRect = grid.getBoundingClientRect();
        let maxBottom = 0;
        visible.forEach(it => {
            const r = it.getBoundingClientRect();
            maxBottom = Math.max(maxBottom, r.bottom - gridRect.top);
        });
        const cs = getComputedStyle(grid);
        const pb = parseFloat(cs.paddingBottom) || 0;
        return Math.ceil(maxBottom + pb);
    };
    const setGridHeight = (expanded, animate = true) => {
        const full = grid.scrollHeight;
        if (!animate) {
            grid.style.transition = 'none';
            grid.style.maxHeight = expanded ? 'none' : getCollapsedHeight() + 'px';
            // force reflow then restore transition
            grid.offsetHeight;
            grid.style.transition = 'max-height 0.35s ease';
            return;
        }
        if (expanded) {
            const start = grid.getBoundingClientRect().height;
            grid.style.maxHeight = start + 'px';
            grid.offsetHeight;
            grid.style.maxHeight = full + 'px';
            const onEnd = (e) => {
                if (e.propertyName !== 'max-height') return;
                grid.style.maxHeight = 'none';
                grid.removeEventListener('transitionend', onEnd);
            };
            grid.addEventListener('transitionend', onEnd);
        } else {
            const start = grid.getBoundingClientRect().height;
            grid.style.maxHeight = start + 'px';
            grid.offsetHeight;
            grid.style.maxHeight = getCollapsedHeight() + 'px';
        }
    };
    const showMoreWrap = showMoreBtn.closest('.similar-show-more-wrap');
    const applyCollapse = (animate = false) => {
        const items = grid.querySelectorAll('.video-item');
        const limit = getRowLimit();
        if (items.length <= limit) {
            grid.classList.remove('is-collapsed');
            grid.style.maxHeight = 'none';
            showMoreBtn.style.display = 'none';
            showMoreBtn.textContent = 'Show more';
            if (showMoreWrap) showMoreWrap.classList.remove('is-collapsed');
            return;
        }
        showMoreBtn.style.display = 'inline-flex';
        const expanded = showMoreBtn.dataset.expanded === 'true';
        if (expanded) {
            grid.classList.remove('is-collapsed');
            showMoreBtn.textContent = 'Show less';
            if (showMoreWrap) showMoreWrap.classList.remove('is-collapsed');
            setGridHeight(true, animate);
        } else {
            grid.classList.add('is-collapsed');
            showMoreBtn.textContent = 'Show more';
            if (showMoreWrap) showMoreWrap.classList.add('is-collapsed');
            setGridHeight(false, animate);
        }
    };
    showMoreBtn.dataset.expanded = 'false';
    showMoreBtn.onclick = () => {
        const expanded = showMoreBtn.dataset.expanded === 'true';
        showMoreBtn.dataset.expanded = expanded ? 'false' : 'true';
        applyCollapse(true);
    };
    // Initial apply after images have a chance to lay out
    requestAnimationFrame(() => applyCollapse(false));
    window.addEventListener('resize', () => applyCollapse(false));
}

// ==================== HEADER NAV (HAMBURGER & DROPDOWN) ====================
function initHeaderNav() {
    const dropdownBtn = document.querySelector('.dropbtn-click');
    const dropdownContent = document.querySelector('.dropdown-content-click');
    if (dropdownBtn && dropdownContent) {
        dropdownBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropdownContent.classList.toggle('show');
        });
        document.addEventListener('click', (e) => {
            if (!dropdownBtn.contains(e.target) && !dropdownContent.contains(e.target)) {
                dropdownContent.classList.remove('show');
            }
        });
    }

    document.querySelectorAll('.more-sites-trigger').forEach((trigger) => {
        const dropdown = trigger.nextElementSibling;
        if (dropdown && dropdown.classList.contains('more-sites-dropdown')) {
            trigger.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropdown.classList.toggle('show');
            });
            document.addEventListener('click', (e) => {
                if (!trigger.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.classList.remove('show');
                }
            });
        }
    });

    const hamburger = document.getElementById('hamburgerMenu');
    const mobileNavOverlay = document.getElementById('mobileNavOverlay');
    if (hamburger && mobileNavOverlay) {
        hamburger.addEventListener('click', (e) => {
            e.stopPropagation();
            mobileNavOverlay.classList.toggle('show');
        });
        document.addEventListener('click', (e) => {
            if (e.target.closest('.mobile-nav-sidebar a')) {
                mobileNavOverlay.classList.remove('show');
            }
        });
    }

    const navRandomMobile = document.getElementById('navRandomMobile');
    if (navRandomMobile) {
        navRandomMobile.addEventListener('click', (e) => {
            e.preventDefault();
            if (allVideos.length) {
                const randomIndex = Math.floor(Math.random() * allVideos.length);
                const item = allVideos[randomIndex];
                window.open(buildVideoUrl(item.link), '_blank');
            }
        });
    }
}

// ==================== HEADER EVENTS ====================
window.attachHeaderEvents = function() {
    const searchBtnDesktop = document.getElementById('searchBtnDesktop');
    const searchInputDesktop = document.getElementById('searchInputDesktop');
    if (searchBtnDesktop) searchBtnDesktop.onclick = () => goToSearchPage(searchInputDesktop?.value || '');
    if (searchInputDesktop) searchInputDesktop.onkeypress = (e) => { if(e.key === 'Enter') goToSearchPage(e.target.value); };
    
    const mobileIcon = document.getElementById('searchIconMobile');
    const mobileOverlay = document.getElementById('mobileSearchOverlay');
    const closeSearch = document.getElementById('closeSearchBtn');
    const mobileSearchBtn = document.getElementById('searchBtnMobile');
    const mobileSearchInput = document.getElementById('searchInputMobile');
    
    if(mobileIcon) mobileIcon.onclick = () => { if(mobileOverlay) mobileOverlay.style.display = 'block'; setTimeout(() => mobileSearchInput?.focus(), 100); };
    if(closeSearch) closeSearch.onclick = () => { if(mobileOverlay) mobileOverlay.style.display = 'none'; if(mobileSearchInput) mobileSearchInput.value = ''; };
    if(mobileSearchBtn) mobileSearchBtn.onclick = () => { const q = mobileSearchInput?.value.trim() || ''; if(mobileOverlay) mobileOverlay.style.display = 'none'; goToSearchPage(q); };
    if(mobileSearchInput) mobileSearchInput.onkeypress = (e) => { if(e.key === 'Enter') { const q = e.target.value.trim(); if(mobileOverlay) mobileOverlay.style.display = 'none'; goToSearchPage(q); } };
    if(mobileOverlay) mobileOverlay.addEventListener('click', (e) => { if(e.target === mobileOverlay) mobileOverlay.style.display = 'none'; });
    
    const navHome = document.getElementById('navHome');
    const navRandom = document.getElementById('navRandom');
    const navComic = document.getElementById('navComic');
    const navVideo34 = document.getElementById('navVideo34');
    const logoClick = document.getElementById('logoClick');
    
    if(navHome) navHome.onclick = (e) => { e.preventDefault(); goHome(); };
    if(navRandom) navRandom.onclick = (e) => { e.preventDefault(); getRandomVideo(); };
    if(navComic) navComic.onclick = (e) => { e.preventDefault(); goComic(); };
    if(navVideo34) navVideo34.onclick = (e) => { e.preventDefault(); openVideo34(); };
    if(logoClick) logoClick.onclick = () => goHome();
    
    const genreBtn = document.getElementById('navGenre');
    const genreDropdown = document.getElementById('genreDropdown');
    if(genreBtn) genreBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if(genreDropdown) genreDropdown.classList.toggle('show'); });
    document.addEventListener('click', (e) => { if(!genreBtn?.contains(e.target) && !genreDropdown?.contains(e.target)) genreDropdown?.classList.remove('show'); });
    
    document.addEventListener('click', (e) => {
        if(genreDropdown && genreDropdown.contains(e.target) && e.target.getAttribute('data-genre')) {
            const genre = e.target.getAttribute('data-genre');
            window.location.href = `../genre.html?genre=${encodeURIComponent(genre)}`;
            genreDropdown.classList.remove('show');
        }
    });

    initHeaderNav();
};

// ==================== LOAD DATA UTAMA (BASE.HTML MODE) ====================
function normalizeVideoData(raw) {
    const map = {};
    if (!raw) return map;
    const src = raw.videos ? raw.videos : raw;
    Object.keys(src).forEach(k => {
        if (k.startsWith('_')) return;
        const e = src[k] || {};
        const ids = e.videoIds || e.ids || [];
        const imgs = e.episodeImages || e.images || {};
        map[k] = { ids: Array.isArray(ids) ? ids : [], images: imgs || {} };
        // alias biar dua format jalan
        map[k].videoIds = map[k].ids;
        map[k].episodeImages = map[k].images;
    });
    return map;
}
async function loadData() {
    try {
        const daftarLists = await Promise.all(DATA_FILES.map(u => fetch(u + '?t=' + Date.now()).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => d.pages || []).catch(() => [])));
        const seenLink = {};
        const mergedPages = [];
        daftarLists.forEach(items => items.forEach(p => {
            if (!p || !p.link) return;
            const k = String(p.link).trim().toLowerCase();
            if (seenLink[k]) return;
            seenLink[k] = true;
            mergedPages.push(p);
        }));
        allVideos = mergedPages.filter(item => (item.lengkap || "").trim().toLowerCase() === "yes").map(item => ({ ...item }));

        try {
            const vidRaws = await Promise.all(DATA_VIDEO_FILES.map(u => fetch(u + '?t=' + Date.now()).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => null)));
            videoDataMap = {};
            vidRaws.forEach(rawVid => {
                if (!rawVid) return;
                const part = normalizeVideoData(rawVid);
                Object.keys(part).forEach(k => { if (!videoDataMap[k]) videoDataMap[k] = part[k]; });
            });
            console.log("id-video loaded:", Object.keys(videoDataMap).length);
        } catch(e) { console.warn("id-video gagal:", e); }

        console.log("Data loaded:", allVideos.length);

        selectedVideo = null;
        const urlParams = new URLSearchParams(window.location.search);
        const linkParam = urlParams.get('link');
        const titleParam = urlParams.get('title') || urlParams.get('v');
        const effectiveLink = getEffectiveLink();

        // --- PRETTY + BASE MODE: cari via ?link= atau /p/Judul ---
        if (!selectedVideo && effectiveLink && allVideos.length > 0) {
            selectedVideo = findVideoByLink(effectiveLink);
            if (selectedVideo) console.log("Video ditemukan dari URL :", effectiveLink, "→", selectedVideo.title);
        }

        // --- isi VIDEO_IDS dari id-video.json ---
        if ((!window.VIDEO_IDS || window.VIDEO_IDS.length === 0) && selectedVideo) {
            const ent = getVideoDataEntry(selectedVideo.link) || getVideoDataEntry(effectiveLink);
            if (ent) {
                window.VIDEO_IDS = ent.ids || [];
                window.EPISODE_IMAGES = ent.images || {};
                window.CURRENT_TITLE = selectedVideo.title;
                console.log("VIDEO_IDS diisi dari id-video.json:", window.VIDEO_IDS);
            }
        }
        // fallback: coba effectiveLink langsung sebagai key (walau belum ketemu di daftar)
        if ((!window.VIDEO_IDS || window.VIDEO_IDS.length === 0) && effectiveLink) {
            const ent2 = getVideoDataEntry(effectiveLink);
            if (ent2) {
                window.VIDEO_IDS = ent2.ids || [];
                window.EPISODE_IMAGES = ent2.images || {};
                console.log("VIDEO_IDS diisi via effectiveLink key:", effectiveLink);
            }
        }

        if (window.VIDEO_IDS && window.VIDEO_IDS.length > 0) {
            console.log("Memanggil initVideoPlayer dengan IDs:", window.VIDEO_IDS);
            initVideoPlayer('videoArea', window.VIDEO_IDS);
        } else {
            console.error('VIDEO_IDS tidak ditemukan!');
            const _va = document.getElementById('videoArea');
            if (_va) _va.innerHTML = '<div style="color:red;padding:20px;text-align:center">Error: VIDEO_IDS tidak ditemukan. Coba buka via ?link=NamaFile.html</div>';
        }
        
        // ==================== OTOMATIS AMBIL JUDUL DARI NAMA FILE ====================
        let autoTitle = getAutoTitleFromFileName();
        const currentFileName = decodeURIComponent(window.location.pathname.split('/').pop());
        
        // CEK dari link/NAMA FILE (paling akurat - link di daftar.json = nama file)
        if (!selectedVideo && currentFileName && allVideos.length > 0) {
            selectedVideo = allVideos.find(video => {
                const vLink = (video.link || "").trim();
                return vLink === currentFileName ||
                       vLink === currentFileName.replace('.html', '') + '.html' ||
                       vLink === currentFileName.replace('.html', '');
            });
            if (selectedVideo) {
                console.log("Video ditemukan dari nama file (link):", currentFileName, "→", selectedVideo.title);
            }
        }
        
        // CEK dari autoTitle (nama file) - PAKAI includes
        if (!selectedVideo && autoTitle && autoTitle !== '' && autoTitle !== 'index' && allVideos.length > 0) {
            selectedVideo = allVideos.find(video => 
                titleMatches(video.title, autoTitle)
            );
            if (selectedVideo) {
                console.log("Video ditemukan dari nama file (includes):", autoTitle, "â†’", selectedVideo.title);
            }
        }
        
        // Jika tidak ketemu, cek dari window.CURRENT_TITLE (jika ada)
        if (!selectedVideo && window.CURRENT_TITLE && allVideos.length > 0) {
            selectedVideo = allVideos.find(video => 
                titleMatches(video.title, window.CURRENT_TITLE)
            );
            if (selectedVideo) {
                console.log("Video ditemukan dari window.CURRENT_TITLE (includes):", window.CURRENT_TITLE, "â†’", selectedVideo.title);
            }
        }
        
        // Jika tidak ketemu, cek dari URL parameter
        if (!selectedVideo && titleParam && allVideos.length > 0) {
            selectedVideo = allVideos.find(video => 
                titleMatches(video.title, titleParam)
            );
            if (selectedVideo) {
                console.log("Video ditemukan dari URL parameter (includes):", titleParam, "â†’", selectedVideo.title);
            }
        }
        
if (selectedVideo) {
            window.SELECTED_VIDEO_TITLE = selectedVideo.title;
        } else {
            selectedVideo = null;
        }
        
        if (!selectedVideo) {
            console.error("VIDEO TIDAK DITEMUKAN! AutoTitle:", autoTitle);
            const videoInfoContainer = document.getElementById('videoInfoContainer');
            const videoInfoContainer2 = document.getElementById('videoInfoContainer2');
            [videoInfoContainer, videoInfoContainer2].filter(Boolean).forEach(container => {
                container.innerHTML = `
                    <h1><i class="fa-solid fa-circle-exclamation"></i> Video Tidak Ditemukan</h1>
                    <div class="genre-tags-container">
                        <span class="genre-label">Judul "${autoTitle || window.CURRENT_TITLE || titleParam || 'Unknown'}" tidak ada di database</span>
                    </div>
                `;
            });
        }
        
        const videoInfoContainer = document.getElementById('videoInfoContainer');
        const videoInfoContainer2 = document.getElementById('videoInfoContainer2');
        const infoContainers = [videoInfoContainer, videoInfoContainer2].filter(Boolean);
        if (infoContainers.length > 0 && selectedVideo) {
            let genresHtml = '';
            if (selectedVideo.genre && selectedVideo.genre.trim() !== '') {
                const genreList = selectedVideo.genre.split(',').map(g => g.trim());
                genresHtml = genreList.map(genre => `
                    <div class="genre-tag" data-genre="${escapeHtml(genre)}">
                        ${escapeHtml(genre)}
                    </div>
                `).join('');
            } else {
                genresHtml = '<div style="color:#666">Tidak ada genre tersedia</div>';
            }
            
            let studiosHtml = '';
            if (selectedVideo.studio && selectedVideo.studio.trim() !== '') {
                const studioList = selectedVideo.studio.split(',').map(s => s.trim()).filter(Boolean);
                studiosHtml = studioList.map(studio => `
                    <span class="studio-tag" data-studio="${escapeHtml(studio)}">${escapeHtml(studio)}</span>
                `).join('');
            } else {
                studiosHtml = '<span style="color:#666">-</span>';
            }
            
            document.title = `${selectedVideo.title} - Allyoulike Video`;

            const posterHtml = selectedVideo.image && selectedVideo.image.trim() !== ''
                ? `<img class="video-poster" src="${escapeHtml(selectedVideo.image)}" alt="${escapeHtml(selectedVideo.title || 'Poster')}" onerror="this.style.display='none'">`
                : '';

            const months = ['Jan.','Feb.','Mar.','Apr.','May','Jun.','Jul.','Aug.','Sep.','Oct.','Nov.','Dec.'];
            const formatDate = (d) => {
                if (!d) return '-';
                const dt = new Date(d);
                if (isNaN(dt.getTime())) return d;
                return `${months[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
            };

            const airDate = formatDate(selectedVideo['First air date']);
            const lastAirDate = formatDate(selectedVideo['Last air date']);
            const rawScore = (selectedVideo.rating && selectedVideo.rating.trim()) ? selectedVideo.rating.trim() : '';
            const numericScore = rawScore ? parseFloat(rawScore) : NaN;
            const scoreValue = !rawScore ? '-' : (isNaN(numericScore) ? escapeHtml(rawScore) : numericScore.toFixed(1));

            let rating = '';
            if (rawScore !== '') {
                const filledStars = isNaN(numericScore) ? 0 : Math.max(0, Math.min(10, Math.round(numericScore)));
                const emptyStars = 10 - filledStars;
                const starsHtml = `${'<i class="fa-solid fa-star star-filled"></i>'.repeat(filledStars)}${'<i class="fa-regular fa-star star-empty"></i>'.repeat(emptyStars)}`;
                rating = `<div class="video-rating"><span class="rating-box">${scoreValue}</span><span class="rating-stars">${starsHtml}</span></div>`;
            }

            const sinopsisText = selectedVideo.sinopsis && selectedVideo.sinopsis.trim() !== '' ? selectedVideo.sinopsis.trim() : '';
            const sinopsis = sinopsisText
                ? `<div class="sinopsis-box"><div class="sinopsis-label">Synopsis</div><p class="video-sinopsis">${escapeHtml(sinopsisText)}</p><button type="button" class="synopsis-toggle-btn" style="display:none;">Show more</button></div>`
                : '';

            const pageUrl = window.location.href;
            const watchEpButton = `<button class="watch-ep-btn" type="button" title="Watch Episode 1"><i class="fa-solid fa-play"></i> Watch Ep 1</button>`;
            const shareButtons = `
                <div class="share-buttons">
                    ${watchEpButton}
                    <span class="share-label">Share <span class="vh-share-el">0</span></span>
                    <button class="share-btn share-fb" type="button" title="Share ke Facebook" aria-label="Share ke Facebook" data-platform="facebook" data-url="${escapeHtml(pageUrl)}"><i class="fa-brands fa-facebook-f"></i></button>
                    <button class="share-btn share-tw" type="button" title="Share ke X" aria-label="Share ke X" data-platform="twitter" data-url="${escapeHtml(pageUrl)}"><i class="fa-brands fa-x-twitter"></i></button>
                    <button class="share-btn share-tg" type="button" title="Share ke Telegram" aria-label="Share ke Telegram" data-platform="telegram" data-url="${escapeHtml(pageUrl)}"><i class="fa-solid fa-paper-plane"></i></button>
                    <button class="share-btn share-copy" type="button" title="Salin link" aria-label="Salin link" data-platform="copy" data-url="${escapeHtml(pageUrl)}"><i class="fa-solid fa-link"></i></button>
                </div>
            `;
            const shareButtons2 = shareButtons.replace(watchEpButton, '');

            const infoHtml = `
                <div class="video-left-col">
                    ${posterHtml}
                    <div class="video-details">
                        <div class="detail-row"><span class="detail-label">Score</span><span class="detail-value score-value"><i class="fa-solid fa-star"></i> ${scoreValue}</span></div>
                        <div class="detail-row"><span class="detail-label">First air date</span><span class="detail-value date-value">${escapeHtml(airDate)}</span></div>
                        <div class="detail-row"><span class="detail-label">Last air date</span><span class="detail-value date-value">${escapeHtml(lastAirDate)}</span></div>
                        <div class="detail-row"><span class="detail-label">Episodes</span><span class="detail-value">${escapeHtml(selectedVideo.episode || '-')}</span></div>
                        <div class="detail-row"><span class="detail-label">Studio</span><span class="detail-value">${studiosHtml}</span></div>
                        <div class="detail-row"><span class="detail-label">Status</span><span class="detail-value status-value">${escapeHtml(selectedVideo.Status || '-')}</span></div>
                    </div>
                </div>
                <div class="video-right-col">
                    <h1 class="video-title-plain">${escapeHtml(selectedVideo.title || 'Untitled')}</h1>
                    <div class="video-airdate"><i class="fa-regular fa-calendar"></i> ${escapeHtml(airDate)}</div>
                    <div class="genre-tags-container">${genresHtml}</div>
                    <hr class="info-separator">
                    ${rating}
                    <hr class="info-separator">
                    ${shareButtons}
                    ${sinopsis}
                </div>
            `;

            const infoHtml2 = `
                <div class="video-left-col">
                    ${posterHtml}
                </div>
                <div class="video-right-col">
                    <h1 class="video-title-plain"><span class="vtp-text">${escapeHtml(selectedVideo.title || 'Untitled')}</span><span class="vtp-ep"></span></h1>
                    <div class="video-airdate"><i class="fa-regular fa-calendar"></i> ${escapeHtml(airDate)}</div>
                    <div class="genre-tags-container">${genresHtml}</div>
                    <hr class="info-separator">
                    ${rating}
                    ${shareButtons2}
                    ${sinopsis}
                </div>
            `;

            infoContainers.forEach((container, idx) => {
                container.innerHTML = (idx === 1) ? infoHtml2 : infoHtml;
            });

            infoContainers.forEach(container => {
                container.querySelectorAll('.detail-value.status-value').forEach(el => {
                    const s = (el.textContent || "").trim().toLowerCase();
                    if (s.includes('complete') || s.includes('selesai') || s.includes('lengkap')) {
                        el.classList.add('status-complete');
                    } else if (s.includes('ongoing') || s.includes('berjalan')) {
                        el.classList.add('status-ongoing');
                    }
                });
            });

            if (typeof window.VH_hitVideoPage === 'function') window.VH_hitVideoPage(selectedVideo.title);
            if (typeof window.VH_fillVideoStats === 'function') window.VH_fillVideoStats(selectedVideo.title);

            document.querySelectorAll('.share-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const platform = btn.getAttribute('data-platform');
                    const url = btn.getAttribute('data-url');
                    const title = selectedVideo.title || '';
                    const encUrl = encodeURIComponent(url);
                    const encTitle = encodeURIComponent(title);
                    let shareUrl = '';
                    if (platform === 'facebook') shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`;
                    if (platform === 'twitter') shareUrl = `https://twitter.com/intent/tweet?url=${encUrl}&text=${encTitle}`;
                    if (platform === 'telegram') shareUrl = `https://t.me/share/url?url=${encUrl}&text=${encTitle}`;

                    if (navigator.clipboard) {
                        navigator.clipboard.writeText(url).catch(() => {});
                    } else {
                        const ta = document.createElement('textarea');
                        ta.value = url;
                        document.body.appendChild(ta);
                        ta.select();
                        try { document.execCommand('copy'); } catch (e) {}
                        document.body.removeChild(ta);
                    }

                    if (platform === 'copy') {
                        const icon = btn.querySelector('i');
                        const oldIconClass = icon ? icon.className : '';
                        const oldTitle = btn.getAttribute('title');
                        if (icon) icon.className = 'fa-solid fa-check';
                        btn.setAttribute('title', 'Tersalin!');
                        setTimeout(() => {
                            if (icon) icon.className = oldIconClass;
                            if (oldTitle) btn.setAttribute('title', oldTitle);
                        }, 1500);
                        return;
                    }

                    // hit dulu (keepalive) baru buka popup biar tidak ke-cancel
                    if (typeof window.VH_hitShare === 'function' && title) {
                        try{ window.VH_hitShare(title); }catch(e){ console.warn('hitShare err',e); }
                    } else {
                        console.warn('[VH] hitShare tidak ada/title kosong', title);
                    }
                    window.open(shareUrl, '_blank');
                });
            });

            document.querySelectorAll('.watch-ep-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (typeof window.VH_playEpisode === 'function') {
                        window.VH_playEpisode(0);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                });
            });

            document.querySelectorAll('.genre-tag').forEach(tag => {
                tag.addEventListener('click', () => {
                    const genre = tag.getAttribute('data-genre');
                    if (genre) window.location.href = `../genre.html?genre=${encodeURIComponent(genre)}`;
                });
            });

            document.querySelectorAll('.studio-tag').forEach(tag => {
                tag.addEventListener('click', () => {
                    const studio = tag.getAttribute('data-studio');
                    if (studio) window.location.href = `../genre.html?genre=${encodeURIComponent(studio)}`;
                });
            });

            setupSynopsisToggle();
        }

        function setupSynopsisToggle() {
            const containers = ['videoInfoContainer', 'videoInfoContainer2']
                .map(id => document.getElementById(id))
                .filter(Boolean);

            const setups = containers.map(container => {
                const box = container.querySelector('.sinopsis-box');
                const p = container.querySelector('.video-sinopsis');
                const btn = container.querySelector('.synopsis-toggle-btn');
                if (!box || !p || !btn) return null;

                const rightCol = container.querySelector('.video-right-col');
                const placeSynopsis = () => {
                    if (container.id !== 'videoInfoContainer' || !box || !rightCol) return;
                    const narrow = window.matchMedia('(max-width: 450px)').matches;
                    if (narrow) {
                        if (box.parentElement !== container) container.appendChild(box);
                    } else {
                        if (box.parentElement !== rightCol) rightCol.appendChild(box);
                    }
                };

                const apply = () => {
                    placeSynopsis();
                    const mobile = window.matchMedia('(max-width: 600px)').matches;
                    if (!mobile) {
                        p.classList.remove('is-collapsed', 'is-expanded');
                        btn.style.display = 'none';
                        btn.textContent = 'Show more';
                        return;
                    }
                    if (p.classList.contains('is-expanded')) {
                        btn.style.display = 'inline-block';
                        btn.textContent = 'Show less';
                        return;
                    }
                    p.classList.add('is-collapsed');
                    // show button only if text overflows 3 lines
                    const overflowing = p.scrollHeight > p.clientHeight + 1;
                    btn.style.display = overflowing ? 'inline-block' : 'none';
                    btn.textContent = 'Show more';
                };

                btn.onclick = () => {
                    const expanded = p.classList.toggle('is-expanded');
                    p.classList.toggle('is-collapsed', !expanded);
                    btn.textContent = expanded ? 'Show less' : 'Show more';
                };

                requestAnimationFrame(apply);
                return apply;
            }).filter(Boolean);

            if (window.__vhSynopsisResize) window.removeEventListener('resize', window.__vhSynopsisResize);
            window.__vhSynopsisResize = () => setups.forEach(fn => fn());
            window.addEventListener('resize', window.__vhSynopsisResize, { passive: true });
        }
        
        // ==================== NEW UPDATE (SELALU FRESH, TIDAK PAKAI CACHE) ====================
        const sortedByDate = [...allVideos].sort((a, b) => new Date(b.date) - new Date(a.date));
        let newUpdates = sortedByDate.slice(0, 16);
        
        if (selectedVideo) {
            newUpdates = newUpdates.filter(video => video.title !== selectedVideo.title);
            
            if (newUpdates.length < 12 && allVideos.length > newUpdates.length) {
                const additional = allVideos.filter(v => 
                    v.title !== selectedVideo.title && 
                    !newUpdates.some(existing => existing.title === v.title)
                ).slice(0, 12 - newUpdates.length);
                newUpdates = [...newUpdates, ...additional];
            }
        }
        newUpdates = newUpdates.slice(0, 12);
        
        // ==================== RECOMMEND (RANDOM, DISIMPAN 24 JAM) ====================
        const RECOMMEND_CACHE_KEY = 'vh_random_recommend_v1';
        const RECOMMEND_TTL = 24 * 60 * 60 * 1000;
        const RECOMMEND_LIMIT = 12;
        const videoKeyOf = (v) => (v && v.link) ? String(v.link) : (v && v.title ? `title:${String(v.title).trim().toLowerCase()}` : '');
        const titleKeyOf = (v) => (v && v.title) ? String(v.title).trim().toLowerCase() : '';
        const currentKey = selectedVideo ? videoKeyOf(selectedVideo) : '';
        const currentTitleKey = selectedVideo ? titleKeyOf(selectedVideo) : '';
        const isCurrentVideo = (v) => !!v && (
            (currentKey && videoKeyOf(v) === currentKey) ||
            (currentTitleKey && titleKeyOf(v) === currentTitleKey)
        );
        const recommendLimit = Math.min(RECOMMEND_LIMIT, Math.max(0, allVideos.length - (selectedVideo ? 1 : 0)));

        function shuffleVideos(list) {
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [list[i], list[j]] = [list[j], list[i]];
            }
            return list;
        }

        function readCachedRecommend() {
            try {
                const raw = localStorage.getItem(RECOMMEND_CACHE_KEY);
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (!parsed || !Array.isArray(parsed.links) || !parsed.savedAt) return null;
                if (Date.now() - Number(parsed.savedAt) >= RECOMMEND_TTL) return null;
                const byKey = new Map(allVideos.map(v => [videoKeyOf(v), v]));
                const seen = new Set();
                const items = [];
                parsed.links.forEach(key => {
                    const video = byKey.get(key);
                    if (!video) return;
                    const videoKey = videoKeyOf(video);
                    if (seen.has(videoKey)) return;
                    seen.add(videoKey);
                    items.push(video);
                });
                return items.length ? items : null;
            } catch (e) {
                return null;
            }
        }

        function pickRandomRecommend() {
            const seen = new Set();
            const pool = allVideos.filter(v => {
                if (isCurrentVideo(v)) return false;
                const key = videoKeyOf(v);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
            return shuffleVideos(pool).slice(0, recommendLimit);
        }

        let recommendVideos = readCachedRecommend();
        if (!recommendVideos || recommendVideos.length === 0) {
            recommendVideos = pickRandomRecommend();
            try {
                localStorage.setItem(RECOMMEND_CACHE_KEY, JSON.stringify({
                    links: recommendVideos.map(videoKeyOf),
                    savedAt: Date.now()
                }));
            } catch (e) {}
        }
        renderVideoGrid(recommendVideos, 'recommend-videos-grid', false, 'recommend');
        renderVideoGrid(recommendVideos, 'main-recommend-videos-grid', false);

        // ==================== SIMILAR TITLES (TIDAK BOLEH SAMA DENGAN RECOMMEND) ====================
        const recommendLinkSet = new Set(recommendVideos.map(videoKeyOf));
        const recommendTitleSet = new Set(recommendVideos.map(titleKeyOf).filter(Boolean));
        let recommendations = getGenreRecommendations(allVideos, selectedVideo, 12, 2, Array.from(recommendLinkSet));
        const seenSimilarKeys = new Set();
        recommendations = recommendations.filter(v => {
            const videoKey = videoKeyOf(v);
            if (seenSimilarKeys.has(videoKey)) return false;
            seenSimilarKeys.add(videoKey);
            return !recommendTitleSet.has(titleKeyOf(v));
        });

        if (recommendations.length < 12) {
            const usedLink = new Set([...recommendLinkSet, ...recommendations.map(videoKeyOf)]);
            const usedTitle = new Set([...recommendTitleSet, ...recommendations.map(titleKeyOf).filter(Boolean)]);
            const fillers = shuffleVideos(allVideos.filter(v => {
                if (isCurrentVideo(v)) return false;
                if (usedLink.has(videoKeyOf(v))) return false;
                if (usedTitle.has(titleKeyOf(v))) return false;
                return true;
            }));
            recommendations = recommendations.concat(fillers.slice(0, 12 - recommendations.length));
        }
        window.SIDE_SIMILAR_TITLES = recommendations.map(v => v.title);

        renderVideoGrid(recommendations, 'similar-videos-grid', false);
        // Duplikat daftar yang sama untuk panel samping
        renderVideoGrid(recommendations, 'side-similar-videos-grid', false);
        const sideSimilarTitle = document.getElementById('sideSimilarTitle');
        if (sideSimilarTitle) sideSimilarTitle.textContent = `Side Similar Titles (${recommendations.length})`;

        setupVideoGridShowMore(
            document.getElementById('similar-videos-grid'),
            document.getElementById('similarShowMoreBtn')
        );
        setupVideoGridShowMore(
            document.getElementById('main-recommend-videos-grid'),
            document.getElementById('mainRecommendShowMoreBtn')
        );
        
        const genreDropdown = document.getElementById('genreDropdown');
        if (genreDropdown && allVideos.length > 0) {
            const allGenres = new Set();
            allVideos.forEach(video => {
                if (video.genre) {
                    video.genre.split(',').forEach(g => allGenres.add(g.trim()));
                }
            });
            genreDropdown.innerHTML = Array.from(allGenres).map(genre => 
                `<a href="#" data-genre="${escapeHtml(genre)}">${escapeHtml(genre)}</a>`
            ).join('');
        }

        scheduleSideRecommendAlign();
        
    } catch(err) {
        console.error('Gagal load data:', err);
        const videoInfoContainer = document.getElementById('videoInfoContainer');
        if (videoInfoContainer) {
            videoInfoContainer.innerHTML = `
                <h1><i class="fa-solid fa-circle-exclamation"></i> Gagal Memuat Data</h1>
                <div class="genre-tags-container"><span class="genre-label">Error loading data</span></div>
            `;
        }
    }
}

// ==================== SIDE PANEL (GENRE / YEARS / PRODUCTION) ====================
function renderSidePanel() {
    // Disabled: side panel now shows episode list (sideepisodeListContainer)
    return;
    const panel = document.querySelector('.side-panel');
    if (!panel || !allVideos || allVideos.length === 0) return;
    
    const styleId = 'side-panel-style';
    if (!document.getElementById(styleId)) {
        const st = document.createElement('style');
        st.id = styleId;
        st.textContent = `
            .side-tabs {
                display: flex;
                border-bottom: 2px solid #a200f9;
            }
            .side-tab {
                flex: 1;
                background: none;
                border: none;
                color: #999;
                padding: 10px 4px;
                font-size: 12px;
                font-weight: 700;
                text-transform: uppercase;
                cursor: pointer;
                transition: all 0.2s;
                letter-spacing: 0.5px;
            }
            .side-tab:hover { color: #fff; background: #1c1c1c; }
            .side-tab.active { color: #fff; background: #a200f9; }
            .side-block { padding: 12px; border-bottom: 1px solid #333; }
            .side-block:last-child { border-bottom: none; }
            .side-block-title {
                color: #a200f9;
                font-size: 14px;
                font-weight: 700;
                letter-spacing: 1px;
                text-transform: uppercase;
                margin-bottom: 10px;
                border-bottom: 2px solid #a200f9;
                padding-bottom: 6px;
            }
            .side-items { display: flex; flex-direction: column; gap: 2px; max-height: 320px; overflow-y: auto; }
            .side-items::-webkit-scrollbar { width: 4px; }
            .side-items::-webkit-scrollbar-thumb { background: #a200f9; border-radius: 4px; }
            .side-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                color: #ccc;
                padding: 6px 8px;
                border-radius: 4px;
                font-size: 13px;
                text-decoration: none;
                transition: all 0.2s;
            }
            .side-item:hover { background: #a200f9; color: #fff; padding-left: 12px; }
            .side-item:hover .side-count { color: #fff6f6; }
            .side-item:hover .side-icon { color: #fffeff; }
            .side-icon { color: #a200f9; font-size: 12px; margin-right: 6px; flex-shrink: 0; }
            .side-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .side-count { color: #a200f9; font-size: 12px; margin-left: 8px; flex-shrink: 0; }
            .side-empty { color: #666; font-size: 13px; }
            .side-recommend-title {
                color: #a200f9;
                font-size: 14px;
                font-weight: 700;
                letter-spacing: 1px;
                text-transform: uppercase;
                margin-bottom: 10px;
                border-bottom: 2px solid #a200f9;
                padding-bottom: 6px;
            }
            .side-recommend-items { display: flex; flex-direction: column; gap: 8px; max-height: 500px; overflow-y: auto; }
            .side-recommend-items::-webkit-scrollbar { width: 4px; }
            .side-recommend-items::-webkit-scrollbar-thumb { background: #a200f9; border-radius: 4px; }
            .side-recommend-item {
                display: flex;
                flex-direction: column;
                align-items: stretch;
                padding: 4px;
                border-radius: 4px;
                text-decoration: none;
                transition: all 0.2s;
                background: #1a1a1a;
                border: 1px solid #333;
            }
            .side-recommend-item:hover { border-color: #a200f9; background: #222; }
            .side-recommend-thumb-wrap {
                position: relative;
                width: 280px;
                height: 130px;
                border-radius: 3px;
                overflow: hidden;
                flex-shrink: 0;
                background: #111;
            }
            .side-recommend-thumb {
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: top;
                display: block;
            }
            .side-recommend-overlay {
                position: absolute;
                left: 0;
                right: 0;
                bottom: 0;
                padding: 6px;
                background: linear-gradient(transparent, rgba(0,0,0,0.85));
            }
            .side-recommend-name {
                color: #fff;
                font-size: 12px;
                line-height: 1.4;
                overflow: hidden;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
            }
            .side-recommend-item:hover .side-recommend-name { color: #fff; }
        `;
        document.head.appendChild(st);
    }
    
    const genreMap = new Map();
    const studioMap = new Map();
    const yearMap = new Map();
    
    allVideos.forEach(video => {
        if (video.genre) {
            video.genre.split(',').map(g => g.trim()).filter(Boolean).forEach(g => {
                genreMap.set(g, (genreMap.get(g) || 0) + 1);
            });
        }
        if (video.studio) {
            video.studio.split(',').map(s => s.trim()).filter(Boolean).forEach(s => {
                if (s.toLowerCase() !== "n/a") {
                    studioMap.set(s, (studioMap.get(s) || 0) + 1);
                }
            });
        }
        const year = (video['First air date'] || video.date || "").toString().slice(-4);
        if (year && year.length === 4) {
            yearMap.set(year, (yearMap.get(year) || 0) + 1);
        }
    });
    
    const buildList = (title, map, block, isYear = false) => {
        const items = Array.from(map.entries())
            .sort((a, b) => isYear ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0]))
            .map(([name, count]) => `
                <a class="side-item" data-filter="${escapeHtml(name)}" href="../genre.html?genre=${encodeURIComponent(name)}">
                    <span class="side-icon"><i class="fa-solid fa-caret-right"></i></span><span class="side-name">${escapeHtml(name)}</span><span class="side-count">${count}</span>
                </a>
            `).join('');
        return `
            <div class="side-block" data-block="${block}" style="display:${block === 'genre' ? 'block' : 'none'}">
                <div class="side-items">${items || '<div class="side-empty">Kosong</div>'}</div>
            </div>
        `;
    };
    
    panel.innerHTML = `
        <div class="side-tabs">
            <button class="side-tab active" data-tab="genre">Genre</button>
            <button class="side-tab" data-tab="years">Years</button>
            <button class="side-tab" data-tab="production">Production</button>
        </div>
        ${buildList('Genre', genreMap, 'genre')}
        ${buildList('Years', yearMap, 'years', true)}
        ${buildList('Production', studioMap, 'production')}
        <div class="side-block">
            <div class="side-recommend-title">Recommend</div>
            <div class="side-recommend-items">${renderSideRecommend()}</div>
        </div>
    `;
    
    panel.querySelectorAll('.side-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            panel.querySelectorAll('.side-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            panel.querySelectorAll('.side-block').forEach(b => b.style.display = 'none');
            const target = panel.querySelector(`.side-block[data-block="${tab.dataset.tab}"]`);
            if (target) target.style.display = 'block';
        });
    });
}

// ==================== SIDE PANEL RECOMMEND ====================
function renderSideRecommend(count = 6) {
    if (!allVideos || allVideos.length === 0) return '<div class="side-empty">Kosong</div>';
    
    let pool = allVideos.slice();
    if (window.SELECTED_VIDEO_TITLE) {
        pool = pool.filter(v => !titleMatches(v.title, window.SELECTED_VIDEO_TITLE));
    }
    if (window.SIDE_SIMILAR_TITLES && window.SIDE_SIMILAR_TITLES.length > 0) {
        pool = pool.filter(v => !window.SIDE_SIMILAR_TITLES.includes(v.title));
    }
    // Fisher-Yates shuffle for randomness
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    let recommended = pool.slice(0, count);
    
    return recommended.map(v => {
        const img = (v.image && v.image.trim() !== '')
            ? `<img class="side-recommend-thumb" src="${escapeHtml(v.image)}" alt="" onerror="this.style.display='none'">`
            : '<div class="side-recommend-thumb"></div>';
        return `
            <a class="side-recommend-item" href="${encodeURIComponent(v.link)}">
                <div class="side-recommend-thumb-wrap">
                    ${img}
                    <div class="side-recommend-overlay"><span class="side-recommend-name">${escapeHtml(v.title)}</span></div>
                </div>
            </a>
        `;
    }).join('');
}

// ==================== START ====================
document.addEventListener("DOMContentLoaded", () => {
    console.log("DOM ready, memulai aplikasi...");
    loadData();
});
