/* ==========================================================================
   MARCH 7TH — HSR WIKI SCRIPT
   Instagram-style Phone Interactions (with localStorage) & 60fps Android Perf
   ========================================================================== */

let snowAnimationId = null;
let toastTimer = null;
let isEvernight = false;

const STORAGE_KEYS = {
    liked: 'm7_post_liked',
    saved: 'm7_post_saved',
    followed: 'm7_creator_followed',
    musicSaved: 'm7_music_saved',
    comments: 'm7_post_comments'
};

const DEFAULT_COMMENTS = [
    { author: 'Astral_Fan', text: "She's the best! 💕" },
    { author: 'TrailBlazer', text: 'March is adorable 🌸' }
];

const BASE_LIKES_COUNT = 24200;
const BASE_SAVES_COUNT = 9400;
const BASE_COMMENTS_COUNT = 1800;

// ─── LOADING SCREEN & INITIALIZATION ───
window.addEventListener('DOMContentLoaded', function () {
    const bar = document.getElementById('loading-bar');
    const percentText = document.getElementById('loading-percent');
    const loadScreen = document.getElementById('loading-screen');
    const pageWrapper = document.getElementById('page-wrapper');

    initPhoneInteractionsState();
    initObservers();
    initMobileNav();
    initCommentEvents();
    initCustomCursor();

    if (!bar || !percentText || !loadScreen || !pageWrapper) return;

    let progress = 0;
    const interval = setInterval(function () {
        progress += Math.random() * 6 + 3;
        if (progress >= 60 && bar.classList.contains('phase-1')) {
            bar.classList.remove('phase-1');
            bar.classList.add('phase-2');
        }

        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            bar.style.width = '100%';
            percentText.textContent = '100%';

            setTimeout(function () {
                loadScreen.classList.add('hidden');
                document.body.classList.add('loaded');
                if (snowAnimationId) {
                    cancelAnimationFrame(snowAnimationId);
                    snowAnimationId = null;
                }
                setTimeout(function () {
                    pageWrapper.classList.add('visible');
                    animateStatCounters();
                }, 250);
            }, 450);
            return;
        }

        bar.style.width = progress + '%';
        percentText.textContent = Math.floor(progress) + '%';
    }, 65);
});

// ─── SNOW CANVAS (Stops automatically after loading) ───
(function initSnow() {
    const canvas = document.getElementById('snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const flakeCount = window.innerWidth < 768 ? 45 : 75;
    const flakes = [];
    for (let i = 0; i < flakeCount; i++) {
        flakes.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 2.8 + 1,
            speed: Math.random() * 1.4 + 0.5,
            drift: Math.random() * 0.5 - 0.25,
            alpha: Math.random() * 0.5 + 0.3
        });
    }

    function drawSnow() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            const colorPrefix = i < flakes.length / 2 ? 'rgba(244,183,204,' : 'rgba(180,100,220,';
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = colorPrefix + f.alpha + ')';
            ctx.fill();

            f.y += f.speed;
            f.x += f.drift;

            if (f.y > canvas.height) {
                f.y = -5;
                f.x = Math.random() * canvas.width;
            }
        }
        snowAnimationId = requestAnimationFrame(drawSnow);
    }

    snowAnimationId = requestAnimationFrame(drawSnow);
})();

// ─── CUSTOM CURSOR (Desktop Fine Pointer Only) ───
function initCustomCursor() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    if (!dot || !ring) return;

    let ringX = 0, ringY = 0;
    let mouseX = -100, mouseY = -100;

    document.addEventListener('mousemove', function (e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.transform = `translate3d(${mouseX - 4}px, ${mouseY - 4}px, 0)`;
    }, { passive: true });

    function animateRing() {
        ringX += (mouseX - ringX) * 0.18;
        ringY += (mouseY - ringY) * 0.18;
        ring.style.transform = `translate3d(${ringX - 16}px, ${ringY - 16}px, 0)`;
        requestAnimationFrame(animateRing);
    }
    requestAnimationFrame(animateRing);
}

// ─── INTERSECTION OBSERVERS ───
function initObservers() {
    const revealEls = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver(function (entries, observer) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        revealEls.forEach(function (el) {
            revealObserver.observe(el);
        });

        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.nav-links a, .mobile-nav-link');
        const sectionObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    const id = entry.target.getAttribute('id');
                    navLinks.forEach(function (link) {
                        link.classList.toggle('active', link.getAttribute('href') === '#' + id);
                    });
                }
            });
        }, { threshold: 0.45 });

        sections.forEach(function (sec) {
            sectionObserver.observe(sec);
        });
    } else {
        revealEls.forEach(function (el) {
            el.classList.add('active');
        });
    }

    const nav = document.getElementById('navbar');
    let ticking = false;
    window.addEventListener('scroll', function () {
        if (!ticking && nav) {
            requestAnimationFrame(function () {
                nav.classList.toggle('scrolled', window.scrollY > 40);
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });
}

// ─── HERO STAT COUNTERS ───
function animateStatCounters() {
    const counters = document.querySelectorAll('.stat-num[data-target]');
    counters.forEach(function (counter) {
        const target = parseInt(counter.getAttribute('data-target'), 10);
        if (isNaN(target)) return;

        const suffix = counter.querySelector('span') ? counter.querySelector('span').outerHTML : '';
        const duration = 900;
        const startTime = performance.now();

        function updateCount(now) {
            const elapsed = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - elapsed, 3);
            const current = Math.round(eased * target);
            counter.innerHTML = current + suffix;
            if (elapsed < 1) {
                requestAnimationFrame(updateCount);
            }
        }
        requestAnimationFrame(updateCount);
    });
}

// ─── MOBILE DRAWER NAVIGATION ───
function initMobileNav() {
    const toggle = document.getElementById('navToggle');
    const drawer = document.getElementById('mobileDrawer');
    if (!toggle || !drawer) return;

    function closeDrawer() {
        toggle.classList.remove('open');
        drawer.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        drawer.setAttribute('aria-hidden', 'true');
    }

    toggle.addEventListener('click', function () {
        const isOpen = drawer.classList.toggle('open');
        toggle.classList.toggle('open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
        drawer.setAttribute('aria-hidden', String(!isOpen));
    });

    drawer.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', closeDrawer);
    });

    document.addEventListener('click', function (e) {
        if (drawer.classList.contains('open') && !drawer.contains(e.target) && !toggle.contains(e.target)) {
            closeDrawer();
        }
    });
}

// ─── TOAST ───
function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.classList.remove('show');
    }, 2400);
}

// ─── PHONE INTERACTIONS: LOCALSTORAGE HELPERS ───
function safeGetStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw !== null ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}

function safeSetStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        // Ignore storage quota or private mode errors
    }
}

function formatCompactCount(num) {
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return String(num);
}

function initPhoneInteractionsState() {
    // Like state
    const isLiked = safeGetStorage(STORAGE_KEYS.liked, false);
    updateLikeUI(Boolean(isLiked));

    // Save/Bookmark state
    const isSaved = safeGetStorage(STORAGE_KEYS.saved, false);
    updateSaveUI(Boolean(isSaved));

    // Follow & Music state
    const isFollowed = safeGetStorage(STORAGE_KEYS.followed, false);
    const followBtn = document.getElementById('followBtn');
    if (followBtn) {
        followBtn.classList.toggle('active', Boolean(isFollowed));
        followBtn.setAttribute('aria-pressed', String(Boolean(isFollowed)));
    }

    const isMusicSaved = safeGetStorage(STORAGE_KEYS.musicSaved, false);
    const musicBtn = document.getElementById('musicBtn');
    if (musicBtn) {
        musicBtn.classList.toggle('active', Boolean(isMusicSaved));
        musicBtn.setAttribute('aria-pressed', String(Boolean(isMusicSaved)));
    }

    // Comments state
    const comments = safeGetStorage(STORAGE_KEYS.comments, DEFAULT_COMMENTS);
    renderComments(Array.isArray(comments) && comments.length ? comments : DEFAULT_COMMENTS);
}

function updateLikeUI(isLiked) {
    const btn = document.getElementById('likeBtn');
    const countEl = document.getElementById('likeCount');
    const floatLikesText = document.getElementById('floatLikesText');
    const totalLikes = BASE_LIKES_COUNT + (isLiked ? 1 : 0);

    if (btn) {
        btn.classList.toggle('liked', isLiked);
        btn.setAttribute('aria-pressed', String(isLiked));
    }
    if (countEl) {
        countEl.textContent = formatCompactCount(totalLikes);
    }
    if (floatLikesText) {
        floatLikesText.textContent = totalLikes.toLocaleString('en-US') + ' Likes';
    }
}

function updateSaveUI(isSaved) {
    const btn = document.getElementById('saveBtn');
    const countEl = document.getElementById('saveCount');
    const totalSaves = BASE_SAVES_COUNT + (isSaved ? 1 : 0);

    if (btn) {
        btn.classList.toggle('saved', isSaved);
        btn.setAttribute('aria-pressed', String(isSaved));
    }
    if (countEl) {
        countEl.textContent = formatCompactCount(totalSaves);
    }
}

function renderComments(comments) {
    const list = document.getElementById('commentList');
    const commentCountEl = document.getElementById('commentCount');
    if (!list) return;

    list.innerHTML = '';
    comments.forEach(function (c) {
        const item = document.createElement('div');
        item.className = 'comment-item';
        const author = document.createElement('strong');
        author.textContent = (c.author || 'You') + ': ';
        item.appendChild(author);
        item.appendChild(document.createTextNode(c.text || ''));
        list.appendChild(item);
    });

    list.scrollTop = list.scrollHeight;

    if (commentCountEl) {
        const extra = Math.max(0, comments.length - DEFAULT_COMMENTS.length);
        commentCountEl.textContent = formatCompactCount(BASE_COMMENTS_COUNT + extra);
    }
}

// ─── SOUND TOGGLE ───
function toggleSound() {
    const video = document.getElementById('bgVideo');
    const btn = document.getElementById('soundBtn');
    if (!video || !btn) return;

    video.muted = !video.muted;
    const isUnmuted = !video.muted;
    btn.classList.toggle('unmuted', isUnmuted);
    btn.setAttribute('aria-pressed', String(isUnmuted));
    showToast(isUnmuted ? '🔊 Sound on' : '🔇 Sound off');
}

// ─── LIKE / SAVE / SHARE / FOLLOW / MUSIC / COMMENT ───
function toggleLike() {
    const btn = document.getElementById('likeBtn');
    if (!btn) return;

    const nextLiked = !btn.classList.contains('liked');
    updateLikeUI(nextLiked);
    safeSetStorage(STORAGE_KEYS.liked, nextLiked);
    showToast(nextLiked ? '❤️ Liked!' : '🤍 Unliked');
}

function toggleSave() {
    const btn = document.getElementById('saveBtn');
    if (!btn) return;

    const nextSaved = !btn.classList.contains('saved');
    updateSaveUI(nextSaved);
    safeSetStorage(STORAGE_KEYS.saved, nextSaved);
    showToast(nextSaved ? '🔖 Saved to collection!' : '📌 Removed from saved');
}

function sharePost() {
    const shareData = {
        title: 'March 7th — HSR Wiki',
        text: 'Check out March 7th on HSR Wiki!',
        url: window.location.href
    };

    if (navigator.share) {
        navigator.share(shareData).catch(function () {});
        return;
    }

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(window.location.href).catch(function () {});
    }
    showToast('🔗 Link copied!');
}

function toggleFollow() {
    const btn = document.getElementById('followBtn');
    if (!btn) return;

    const nextState = !btn.classList.contains('active');
    btn.classList.toggle('active', nextState);
    btn.setAttribute('aria-pressed', String(nextState));
    safeSetStorage(STORAGE_KEYS.followed, nextState);
    showToast(nextState ? '✦ Following March 7th!' : '✦ Unfollowed');
}

function toggleMusicSave() {
    const btn = document.getElementById('musicBtn');
    if (!btn) return;

    const nextState = !btn.classList.contains('active');
    btn.classList.toggle('active', nextState);
    btn.setAttribute('aria-pressed', String(nextState));
    safeSetStorage(STORAGE_KEYS.musicSaved, nextState);
    showToast(nextState ? '♪ Audio saved!' : '♪ Audio removed');
}

function toggleComment() {
    const popup = document.getElementById('commentPopup');
    const commentBtn = document.getElementById('commentBtn');
    if (!popup) return;

    const isOpen = popup.classList.toggle('open');
    popup.setAttribute('aria-hidden', String(!isOpen));

    if (commentBtn) {
        commentBtn.classList.toggle('active', isOpen);
        commentBtn.setAttribute('aria-expanded', String(isOpen));
    }

    if (isOpen) {
        const input = document.getElementById('commentInput');
        if (input) setTimeout(function () { input.focus(); }, 200);
    }
}

function sendComment() {
    const input = document.getElementById('commentInput');
    if (!input) return;

    const text = input.value.trim();
    if (!text) return;

    const comments = safeGetStorage(STORAGE_KEYS.comments, DEFAULT_COMMENTS);
    const updated = Array.isArray(comments) ? comments.slice() : DEFAULT_COMMENTS.slice();
    updated.push({ author: 'You', text: text });

    safeSetStorage(STORAGE_KEYS.comments, updated);
    renderComments(updated);
    input.value = '';
    showToast('💬 Comment posted!');
}

function initCommentEvents() {
    const input = document.getElementById('commentInput');
    const popup = document.getElementById('commentPopup');
    const commentBtn = document.getElementById('commentBtn');

    if (input) {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                sendComment();
            }
        });
    }

    document.addEventListener('click', function (e) {
        if (!popup || !popup.classList.contains('open')) return;
        const clickedInsidePopup = popup.contains(e.target);
        const clickedCommentBtn = commentBtn && commentBtn.contains(e.target);
        if (!clickedInsidePopup && !clickedCommentBtn) {
            toggleComment();
        }
    });
}

// ─── SWITCH MODE (MARCH <-> EVERNIGHT) ───
function switchMode() {
    const body = document.body;
    const subtitle = document.getElementById('heroSubtitle');
    const bgVideo = document.getElementById('bgVideo');
    const heroTitle = document.getElementById('heroTitle');
    const bgImage = document.getElementById('bgImage');
    const overlay = document.getElementById('ripple-overlay');
    const modeIcon = document.getElementById('modeIcon');
    const modeLabelText = document.getElementById('modeLabelText');
    const modeSwitchBtn = document.getElementById('mode-switch');
    const themeColorMeta = document.getElementById('themeColorMeta');

    if (!body || !overlay) return;

    const ripple = document.createElement('div');
    ripple.className = 'ripple-circle';
    const size = Math.hypot(window.innerWidth, window.innerHeight) * 2.2;

    let originX = window.innerWidth - 40;
    let originY = window.innerHeight - 40;
    if (modeSwitchBtn) {
        const rect = modeSwitchBtn.getBoundingClientRect();
        originX = rect.left + rect.width / 2;
        originY = rect.top + rect.height / 2;
    }

    Object.assign(ripple.style, {
        width: size + 'px',
        height: size + 'px',
        left: (originX - size / 2) + 'px',
        top: (originY - size / 2) + 'px',
        position: 'absolute',
        borderRadius: '50%',
        transform: 'scale(0)',
        willChange: 'transform, opacity',
        transition: 'transform 0.75s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.35s ease'
    });

    isEvernight = !isEvernight;
    ripple.style.background = isEvernight ? '#0d0a14' : '#e8f0f8';
    overlay.appendChild(ripple);

    requestAnimationFrame(function () {
        ripple.style.transform = 'scale(1)';
    });

    setTimeout(function () {
        if (isEvernight) {
            body.classList.add('evernight');
            if (themeColorMeta) themeColorMeta.setAttribute('content', '#0d0a14');
            if (bgImage) bgImage.style.backgroundImage = "url('assets/image/evernight.jpg')";
            if (heroTitle) heroTitle.innerHTML = '<span class="highlight">EVER</span><span class="outline">NIGHT</span>';
            if (subtitle) subtitle.textContent = 'Descend into the eternal darkness of Evernight. Where shadows reign and the forgotten truth awaits those brave enough to seek it.';
            if (modeIcon) modeIcon.textContent = '☀️';
            if (modeLabelText) modeLabelText.textContent = 'DAYLIGHT';
            if (bgVideo) {
                bgVideo.src = './assets/videos/snaptik_7633934048024415509_v3.mp4';
                bgVideo.load();
                bgVideo.play().catch(function () {});
            }
            showToast('🌙 Evernight Mode');
        } else {
            body.classList.remove('evernight');
            if (themeColorMeta) themeColorMeta.setAttribute('content', '#e8f0f8');
            if (bgImage) bgImage.style.backgroundImage = "url('./assets/image/marchbackground.jpg')";
            if (heroTitle) heroTitle.innerHTML = '<span class="highlight">MARCH</span><span class="outline">7Th</span>';
            if (subtitle) subtitle.textContent = 'Gadis ceria dengan kamera di tangan, siap mengabadikan setiap sudut galaksi. Di balik senyum manisnya, tersimpan misteri masa lalu yang membeku. Bersama March 7th, setiap perjalanan adalah kenangan yang takkan pernah pudar!';
            if (modeIcon) modeIcon.textContent = '🌙';
            if (modeLabelText) modeLabelText.textContent = 'EVERNIGHT';
            if (bgVideo) {
                bgVideo.src = './assets/videos/snaptik_7481483860631489810_v3 (1).mp4';
                bgVideo.load();
                bgVideo.play().catch(function () {});
            }
            showToast('☀️ March Mode');
        }
    }, 350);

    setTimeout(function () {
        ripple.style.opacity = '0';
        setTimeout(function () {
            if (ripple.parentNode === overlay) {
                overlay.removeChild(ripple);
            }
        }, 350);
    }, 800);
}
