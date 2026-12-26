/* ============================================================================
   FB COMMENT ASSIST — Motion & Interactive Engine
   Pure vanilla ES6 · Fail-safe entrances · Synced Chrome + Side Panel Loop · All 5 pages
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1. FAIL-SAFE ENTRANCES (.appear & .line-inner) */
  const appearEls = document.querySelectorAll('.appear, .line-inner');
  if (prefersReduced) {
    appearEls.forEach((el) => el.classList.add('is-in'));
  } else {
    appearEls.forEach((el) => {
      el.addEventListener('animationend', () => el.classList.add('is-in'), { once: true });
    });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      setTimeout(() => {
        appearEls.forEach((el) => {
          if (parseFloat(getComputedStyle(el).opacity) < 0.05) {
            el.classList.add('is-in');
          }
        });
      }, 1700);
    }));
  }

  /* 2. SCROLL PROGRESS & STICKY HEADER STATE */
  const headerWrap = document.querySelector('.header-wrap');
  const supportsTimeline = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: scroll()');
  let scrollRaf = 0;

  const updateScrollGlobals = () => {
    scrollRaf = 0;
    const y = window.scrollY || window.pageYOffset || 0;
    if (headerWrap) headerWrap.classList.toggle('is-scrolled', y > 24);
    if (!supportsTimeline) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      document.documentElement.style.setProperty('--scroll-p', Math.min(1, Math.max(0, y / max)).toFixed(4));
    }
  };

  window.addEventListener('scroll', () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollGlobals);
  }, { passive: true });
  updateScrollGlobals();

  /* 3. CUSTOM PRECISION CURSOR (Fine pointer desktop only) */
  if (finePointer && !prefersReduced) {
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    document.body.append(dot, ring);

    let cx = -100, cy = -100, rx = -100, ry = -100, rafC = 0;
    const tickCursor = () => {
      rx += (cx - rx) * 0.18;
      ry += (cy - ry) * 0.18;
      dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      rafC = (Math.abs(cx - rx) > 0.25 || Math.abs(cy - ry) > 0.25) ? requestAnimationFrame(tickCursor) : 0;
    };

    window.addEventListener('pointermove', (e) => {
      cx = e.clientX;
      cy = e.clientY;
      if (!rafC) rafC = requestAnimationFrame(tickCursor);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      if (e.target.closest('a, button, input, .shot-wrap, .pipe-step, .cap-link, .studio-tab, .hsp-tab, .hsp-mini-btn')) {
        ring.classList.add('hover');
      }
    });
    document.addEventListener('pointerout', (e) => {
      if (e.target.closest('a, button, input, .shot-wrap, .pipe-step, .cap-link, .studio-tab, .hsp-tab, .hsp-mini-btn')) {
        ring.classList.remove('hover');
      }
    });
  }

  /* 4. NAVIGATION DROPDOWN & MOBILE DRAWER */
  const dropdown = document.querySelector('.nav-dropdown');
  const dropBtn = dropdown ? dropdown.querySelector('button') : null;
  if (dropdown && dropBtn) {
    dropBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdown.classList.toggle('open');
      dropBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('open');
        dropBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const navToggle = document.querySelector('.nav-toggle');
  if (navToggle) {
    const drawer = document.createElement('div');
    drawer.className = 'mobile-drawer';
    drawer.id = 'mobileDrawer';
    drawer.innerHTML = `
      <a href="index.html">Home</a>
      <a href="how-to-use.html">How to Use (Manual)</a>
      <div class="mobile-sub">
        <a href="how-to-use.html#getting-started">Getting Started</a>
        <a href="how-to-use.html#step1-replies">Step 1 — Replies</a>
        <a href="how-to-use.html#step2-filter">Step 2 — Filter &amp; Rules</a>
        <a href="how-to-use.html#step3-run">Step 3 — Run Settings</a>
        <a href="how-to-use.html#ai-settings">Connect AI Provider</a>
        <a href="how-to-use.html#health-check">Health Check</a>
      </div>
      <a href="features.html">Features</a>
      <a href="developer.html">Developer Docs</a>
      <a href="troubleshooting.html">Troubleshooting</a>
      <a href="api-keys.html">API Keys</a>
    `;
    document.body.appendChild(drawer);

    const currPage = location.pathname.split('/').pop() || 'index.html';
    drawer.querySelectorAll('a').forEach((a) => {
      if (a.getAttribute('href') === currPage) a.classList.add('active');
    });

    navToggle.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.textContent = open ? '✕' : '☰';
    });
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        drawer.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = '☰';
      });
    });
  }

  /* 5. MAGNETIC BUTTONS & CARD RADIAL SPOTLIGHT (Single shared mousemove listener for efficiency) */
  if (finePointer && !prefersReduced) {
    const magnets = [...document.querySelectorAll('.magnet')].map((wrap) => ({
      wrap,
      inner: wrap.firstElementChild,
      padding: +(wrap.dataset.padding || 70),
      strength: +(wrap.dataset.strength || 4),
      active: false,
    })).filter((m) => m.inner);

    if (magnets.length) {
      let mx = 0, my = 0, rafM = 0;
      const tickMagnets = () => {
        rafM = 0;
        magnets.forEach((m) => {
          const r = m.wrap.getBoundingClientRect();
          const dx = mx - (r.left + r.width / 2);
          const dy = my - (r.top + r.height / 2);
          const inside = Math.abs(dx) < r.width / 2 + m.padding && Math.abs(dy) < r.height / 2 + m.padding;
          if (inside) {
            if (!m.active) {
              m.active = true;
              m.inner.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
            }
            m.inner.style.transform = `translate3d(${(dx / m.strength).toFixed(2)}px, ${(dy / m.strength).toFixed(2)}px, 0)`;
          } else if (m.active) {
            m.active = false;
            m.inner.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
            m.inner.style.transform = 'translate3d(0, 0, 0)';
          }
        });
      };
      window.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!rafM) rafM = requestAnimationFrame(tickMagnets);
      }, { passive: true });
    }

    document.querySelectorAll('[data-spotlight]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--mx', '-999px');
        card.style.setProperty('--my', '-999px');
      });
    });
  }

  /* 6. TABULAR COUNT-UP STATS */
  const runCountUp = (el, duration = 1400, delay = 180) => {
    const to = parseFloat(el.dataset.count || '0');
    const dec = +(el.dataset.decimals || 0);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const fmt = (v) => prefix + nf.format(v) + suffix;
    if (prefersReduced) { el.textContent = fmt(to); return; }
    el.textContent = fmt(0);
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        el.textContent = fmt(to * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  };

  if ('IntersectionObserver' in window) {
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        if (entry.target.hasAttribute('data-count-group')) {
          entry.target.querySelectorAll('[data-count]').forEach((el, i) => {
            runCountUp(el, 1200 + i * 100, 220 + i * 80);
          });
        } else {
          runCountUp(entry.target);
        }
      });
    }, { threshold: 0.2 });
    document.querySelectorAll('[data-count-group], [data-count]:not([data-count-group] [data-count])').forEach((el) => countIO.observe(el));
  }

  /* 7. MONO EYEBROW SCRAMBLE DECODER */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:-';
  const scrambleEl = (el) => {
    if (prefersReduced) return;
    const orig = el.textContent;
    const t0 = performance.now();
    const dur = 520;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const locked = Math.floor(p * orig.length);
      let out = '';
      for (let i = 0; i < orig.length; i++) {
        const ch = orig[i];
        out += (ch === ' ' || i < locked) ? ch : glyphs[(i * 7 + ((now / 36) | 0)) % glyphs.length];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = orig;
    };
    requestAnimationFrame(step);
  };

  if ('IntersectionObserver' in window) {
    const scrIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          scrambleEl(entry.target);
          scrIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    document.querySelectorAll('[data-scramble]').forEach((el) => scrIO.observe(el));
  }

  /* 8. SCROLL-LINKED WORD OPACITY REVEAL (#aim Manifesto) */
  const wordTargets = [...document.querySelectorAll('[data-word-reveal]')];
  if (wordTargets.length) {
    const splitNodeWords = (node) => {
      const frag = document.createDocumentFragment();
      node.childNodes.forEach((child) => {
        if (child.nodeType === 3) {
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement('span');
              span.className = 'wr-word';
              span.textContent = part;
              frag.appendChild(span);
            }
          });
        } else if (child.nodeType === 1) {
          const clone = child.cloneNode(false);
          clone.appendChild(splitNodeWords(child));
          frag.appendChild(clone);
        }
      });
      return frag;
    };

    const wordLists = wordTargets.map((target) => {
      const rebuilt = splitNodeWords(target);
      target.innerHTML = '';
      target.appendChild(rebuilt);
      return [...target.querySelectorAll('.wr-word')];
    });

    if (!prefersReduced) {
      let wrRaf = 0;
      const updateWords = () => {
        wrRaf = 0;
        const vh = window.innerHeight || 860;
        wordTargets.forEach((el, idx) => {
          const words = wordLists[idx];
          const rect = el.getBoundingClientRect();
          const progress = Math.min(1, Math.max(0, (vh * 0.88 - rect.top) / (vh * 0.44 + rect.height)));
          words.forEach((w, wi) => {
            const start = (wi / words.length) * 0.72;
            const local = Math.min(1, Math.max(0, (progress - start) / 0.28));
            w.style.opacity = (0.24 + 0.76 * local).toFixed(2);
          });
        });
      };
      window.addEventListener('scroll', () => {
        if (!wrRaf) wrRaf = requestAnimationFrame(updateWords);
      }, { passive: true });
      updateWords();
    }
  }

  /* 9. STAGGERED VIEWPORT REVEALS (.reveal / [data-reveal]) */
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    const step = +(group.dataset.stagger || 90);
    const base = +(group.dataset.staggerBase || 0);
    group.querySelectorAll('[data-reveal], .reveal').forEach((el, i) => {
      el.style.setProperty('--d', `${base + i * step}ms`);
    });
  });

  const revealTargets = document.querySelectorAll('.reveal, [data-reveal]');
  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-in', 'visible'));
  } else {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in', 'visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -5% 0px' });
    revealTargets.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) {
        el.classList.add('is-in', 'visible');
      } else {
        revealIO.observe(el);
      }
    });
  }

  /* 10. HERO SYNCED CHROME BROWSER + 10-COMMENT SCROLLING LIKE & REPLY ANIMATION LOOP */
  const heroStage = document.getElementById('heroBrowserStage');
  const hcbBody = heroStage ? heroStage.querySelector('.hcb-body') : null;
  const simCursor = document.getElementById('hcbSimCursor');
  const commentsViewport = document.getElementById('fbCommentsViewport');
  const commentsTrack = document.getElementById('fbCommentsTrack');
  const scrollbarThumb = document.getElementById('fbScrollbarThumb');

  const hspTabs = document.querySelectorAll('[data-hsp-mode]');
  const hspStepLike = document.getElementById('hspStepLike');
  const hspStepReply = document.getElementById('hspStepReply');
  const hspReading = document.getElementById('hspReading');
  const hspCaptionScan = document.getElementById('hspCaptionScan');
  const hspTagLike = document.getElementById('hspTagLike');
  const hspTagReply = document.getElementById('hspTagReply');
  const hspTagApproved = document.getElementById('hspTagApproved');
  const hspActionCount = document.getElementById('hspActionCount');
  const hspElapsedTime = document.getElementById('hspElapsedTime');
  const hspPauseBtn = document.getElementById('hspPauseBtn');
  const hspSkipBtn = document.getElementById('hspSkipBtn');
  const hspSendBtn = document.getElementById('hspSendBtn');

  if (heroStage && hcbBody && commentsViewport && commentsTrack) {
    const FEED_DATA = [
      { init: 'A', cls: '', handle: '@alex_m', text: 'Awesome breakdown! 👍', ai: 'Thanks Alex! Glad the breakdown helped 🙌', kw: 'Glad you liked it! New tips every Tuesday.', guard: 'Thanks Alex — happy to answer questions anytime.', delay: '4.1s', complaint: false },
      { init: 'S', cls: 'fb-av--2', handle: '@sarah_j', text: 'Where can I order this?', ai: 'Thanks! You can check it out at [Link].', kw: 'Pinned order link is right inside the caption!', guard: 'Thanks! You can check it out at [Link].', delay: '4.2s', complaint: false },
      { init: 'R', cls: '', handle: '@rohan_k', text: 'Does this run completely in Chrome?', ai: 'Yes! 100% browser-local inside Chrome Side Panel.', kw: 'Zero server setup — runs directly in Chrome.', guard: 'Yes! 100% browser-local inside Chrome Side Panel.', delay: '3.9s', complaint: false },
      { init: 'P', cls: 'fb-av--2', handle: '@priya_v', text: 'Does it read the reel caption too?', ai: 'Yep! Every reply is grounded in your caption.', kw: 'Caption scan extracts pricing & pinned links.', guard: 'Yep! Every reply is grounded in your caption.', delay: '4.6s', complaint: false },
      { init: 'D', cls: '', handle: '@dev_studio', text: 'Loving the human-paced typing delay 🔥', ai: 'Randomized jitter keeps every thread natural!', kw: 'Human-paced Gaussian typing built right in.', guard: 'Randomized jitter keeps every thread natural!', delay: '5.1s', complaint: false },
      { init: 'N', cls: 'fb-av--2', handle: '@neha_design', text: 'Hindi aur Hinglish comments pe kaam karta?', ai: 'Bilkul! Matches English, Hindi & Hinglish tone.', kw: 'Supports Hinglish, Hindi & English replies.', guard: 'Bilkul! Matches English, Hindi & Hinglish tone.', delay: '4.4s', complaint: false },
      { init: 'M', cls: '', handle: '@mike_builds', text: 'Shipping arrived late, not happy with support', ai: 'Left for manual review — Guard protection active.', kw: 'Left for manual review — Guard protection active.', guard: 'Skipped automatically via Sentiment Guard.', delay: 'Guard', complaint: true },
      { init: 'A', cls: 'fb-av--2', handle: '@ananya_r', text: 'Price info kahan milegi?', ai: 'All bundle pricing is pinned inside the reel caption!', kw: 'Keyword Rule ("price") -> Link in caption!', guard: 'All bundle pricing is pinned inside the reel caption!', delay: '3.8s', complaint: false },
      { init: 'C', cls: '', handle: '@carlos_fx', text: 'Cleanest FB creator workflow yet', ai: 'Appreciate it Carlos! Happy automating ✨', kw: 'Thank you! Works across Reels & Posts.', guard: 'Appreciate it Carlos! Happy automating ✨', delay: '4.5s', complaint: false },
      { init: 'T', cls: 'fb-av--2', handle: '@tara_tech', text: 'Can I export my reply logs later?', ai: 'Anytime — 1-click CSV audit export is included.', kw: 'Activity Log exports cleanly to CSV.', guard: 'Anytime — 1-click CSV audit export is included.', delay: '4.0s', complaint: false },
    ];

    // Append comments #3..#10 cleanly below the initial 2 comments inside the hidden overflow track
    const buildCommentEl = (item, idx) => {
      const card = document.createElement('div');
      card.className = 'fb-comment';
      card.dataset.cIdx = String(idx);
      card.innerHTML = `
        <span class="fb-av ${item.cls}" aria-hidden="true">${item.init}</span>
        <div class="fb-c-content">
          <div class="fb-c-author">${item.handle}</div>
          <div class="fb-c-text">${item.text}</div>
          <div class="fb-c-actions">
            <span class="fb-like-pill" data-like-btn>👍 Like</span>
            <span class="fb-reply-trigger" data-reply-btn>Reply</span>
          </div>
          <div class="fb-auto-subline" data-subline>Queued · waiting below</div>
          <div class="fb-composer" data-composer>
            <div class="fb-composer-input" data-reply-input>
              <span class="fb-mention-tag" data-mention>${item.handle}</span>&nbsp;<span data-type-target></span><span class="fb-typing-caret" data-caret aria-hidden="true"></span>
            </div>
            <span class="fb-post-btn" data-post-btn>Post</span>
          </div>
          <div class="fb-posted-reply" data-posted-box>
            ↳ <strong>FB Page</strong> <span class="fb-mention-inline" data-posted-mention>${item.handle}</span> <span data-posted-text></span>
          </div>
        </div>
      `;
      return card;
    };

    for (let i = 2; i < FEED_DATA.length; i++) {
      commentsTrack.appendChild(buildCommentEl(FEED_DATA[i], i));
    }

    const commentNodes = [...commentsTrack.querySelectorAll('.fb-comment')];
    const modePresets = {
      ai: { scan: 'Scanning Reel #42 comments locally...', sendLabel: 'Auto-reply · Send', key: 'ai' },
      draft: { scan: 'Reviewing contextual reply drafts...', sendLabel: 'Approve · Send', key: 'ai' },
      keyword: { scan: 'Matching custom Keyword Rules first...', sendLabel: 'Rule · Send Now', key: 'kw' },
      guard: { scan: 'Sentiment Guard inspecting comment tone...', sendLabel: 'Guard · Protected', key: 'guard' },
    };

    let activeMode = 'ai';
    let paused = false;
    let stageVisible = true;
    let actionTotal = 37;
    let elapsedSecs = 84;
    let commentCursor = 0;
    let phase = 'scan'; // 'scroll' | 'scan' | 'like' | 'openReply' | 'focusType' | 'post' | 'done'
    let currentScrollY = 0;
    let loopTimer = 0;
    let typeTimer = 0;

    const formatElapsed = (secs) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `Elapsed: ${m}m ${String(s).padStart(2, '0')}s`;
    };

    const getReplyForMode = (item) => {
      const key = modePresets[activeMode].key;
      return item[key] || item.ai;
    };

    const setTrackScroll = (targetY) => {
      const maxScroll = Math.max(0, commentsTrack.scrollHeight - commentsViewport.clientHeight);
      currentScrollY = Math.min(maxScroll, Math.max(0, targetY));
      commentsTrack.style.transform = `translateY(-${currentScrollY.toFixed(1)}px)`;

      if (scrollbarThumb) {
        const trackBox = scrollbarThumb.parentElement;
        const availH = Math.max(0, (trackBox ? trackBox.clientHeight : 180) - scrollbarThumb.clientHeight);
        const thumbY = maxScroll > 0 ? (currentScrollY / maxScroll) * availH : 0;
        scrollbarThumb.style.transform = `translateY(${thumbY.toFixed(1)}px)`;
      }
    };

    const scrollToPair = (pairIdx) => {
      const firstEl = commentNodes[0];
      const targetEl = commentNodes[pairIdx * 2];
      if (!firstEl || !targetEl) return;
      setTrackScroll(pairIdx === 0 ? 0 : (targetEl.offsetTop - firstEl.offsetTop));
    };

    // Guarantees the entire active comment card + its opened Reply composer or Posted reply is 100% inside the visible viewport
    const ensureCommentInView = (node, extraReserve = 0) => {
      const firstEl = commentNodes[0];
      if (!firstEl || !node) return;
      const topRel = node.offsetTop - firstEl.offsetTop;
      const bottomRel = topRel + node.offsetHeight + extraReserve;
      const vpH = commentsViewport.clientHeight;
      if (bottomRel > currentScrollY + vpH - 4) {
        setTrackScroll(bottomRel - vpH + 8);
      } else if (topRel < currentScrollY) {
        setTrackScroll(topRel);
      }
    };

    const resetCommentNode = (node, idx) => {
      node.classList.remove('is-active');
      const likeBtn = node.querySelector('[data-like-btn]');
      const trigBtn = node.querySelector('[data-reply-btn]');
      const subline = node.querySelector('[data-subline]');
      const composer = node.querySelector('[data-composer]');
      const inputBox = node.querySelector('[data-reply-input]');
      const typeTarget = node.querySelector('[data-type-target]');
      const postBtn = node.querySelector('[data-post-btn]');
      const postedBox = node.querySelector('[data-posted-box]');
      const postedText = node.querySelector('[data-posted-text]');
      if (likeBtn) { likeBtn.className = 'fb-like-pill'; likeBtn.textContent = '👍 Like'; }
      if (trigBtn) trigBtn.className = 'fb-reply-trigger';
      if (subline) subline.textContent = idx < 2 ? 'Queued · waiting in thread' : 'Queued · waiting below';
      if (composer) composer.classList.remove('is-open');
      if (inputBox) inputBox.classList.remove('is-focused');
      if (typeTarget) typeTarget.textContent = '';
      if (postBtn) postBtn.className = 'fb-post-btn';
      if (postedBox) postedBox.classList.remove('is-open');
      if (postedText) postedText.textContent = '';
    };

    const moveSimCursorTo = (el, click = false, onDone = null) => {
      if (!simCursor || !el || !hcbBody) return;
      const br = hcbBody.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      if (br.width < 10 || er.width < 1) return;
      simCursor.classList.add('is-visible');
      simCursor.style.left = `${(er.left - br.left + er.width * 0.62).toFixed(1)}px`;
      simCursor.style.top = `${(er.top - br.top + er.height * 0.58).toFixed(1)}px`;
      if (click) {
        setTimeout(() => simCursor.classList.add('is-clicking'), 240);
        setTimeout(() => {
          simCursor.classList.remove('is-clicking');
          if (onDone) onDone();
        }, 440);
      }
    };

    // Realistic slow human-paced keystroke typing (60-90ms per character with natural spacing hesitation)
    const humanType = (targetEl, fullText, onFinish) => {
      clearTimeout(typeTimer);
      if (prefersReduced) {
        targetEl.textContent = fullText;
        if (onFinish) onFinish();
        return;
      }
      let idx = 0;
      targetEl.textContent = '';
      const tickChar = () => {
        if (paused || document.hidden || !stageVisible) {
          typeTimer = setTimeout(tickChar, 180);
          return;
        }
        idx += 1;
        targetEl.textContent = fullText.slice(0, idx);
        if (idx >= fullText.length) {
          if (onFinish) setTimeout(onFinish, 240);
          return;
        }
        const ch = fullText[idx];
        const delay = (ch === ' ' || ch === '.' || ch === '!' || ch === ',') ? 88 : 56 + ((idx * 17) % 24);
        typeTimer = setTimeout(tickChar, delay);
      };
      typeTimer = setTimeout(tickChar, 80);
    };

    const setStepHighlight = (which) => {
      if (hspStepLike) hspStepLike.classList.toggle('is-on', which === 'like' || which === 'both');
      if (hspStepReply) hspStepReply.classList.toggle('is-on', which === 'reply' || which === 'both');
    };

    const setTags = (likeOn, replyOn, approvedOn) => {
      if (hspTagLike) hspTagLike.classList.toggle('is-like', likeOn);
      if (hspTagReply) hspTagReply.classList.toggle('is-reply', replyOn);
      if (hspTagApproved) hspTagApproved.classList.toggle('is-approved', approvedOn);
    };

    const spawnLikeBurst = (pillEl) => {
      if (!pillEl || prefersReduced) return;
      pillEl.classList.add('is-pop');
      setTimeout(() => pillEl.classList.remove('is-pop'), 260);
      const b = document.createElement('span');
      b.className = 'fb-like-burst';
      b.textContent = '+1 👍';
      pillEl.appendChild(b);
      setTimeout(() => { if (b.parentNode) b.remove(); }, 760);
    };

    const scheduleNext = (delayMs, nextFn) => {
      clearTimeout(loopTimer);
      loopTimer = setTimeout(() => {
        if (!paused && !document.hidden && stageVisible) nextFn();
      }, delayMs);
    };

    const finishActiveComment = (node, item, isGuardSkip) => {
      const trigBtn = node.querySelector('[data-reply-btn]');
      const subline = node.querySelector('[data-subline]');
      const composer = node.querySelector('[data-composer]');
      const inputBox = node.querySelector('[data-reply-input]');
      const postBtn = node.querySelector('[data-post-btn]');
      const postedBox = node.querySelector('[data-posted-box]');
      const postedText = node.querySelector('[data-posted-text]');
      clearTimeout(typeTimer);
      if (trigBtn) trigBtn.classList.remove('is-active');
      if (inputBox) inputBox.classList.remove('is-focused');
      if (postBtn) postBtn.className = 'fb-post-btn';
      if (composer) composer.classList.remove('is-open');
      if (postedText) postedText.textContent = getReplyForMode(item);
      if (postedBox) postedBox.classList.add('is-open');
      if (subline) subline.textContent = isGuardSkip ? '🛡 Protected · Guard Skipped' : `✓ Auto-replied · ${item.delay} human delay`;
      if (!isGuardSkip) actionTotal++;
      if (hspActionCount) hspActionCount.textContent = `Actioned: ${actionTotal}`;
      setStepHighlight('both');
      setTags(!isGuardSkip, true, true);
      setTimeout(() => ensureCommentInView(node, 4), 160);
    };

    const processCommentStep = () => {
      if (paused || prefersReduced || document.hidden || !stageVisible) return;
      const idx = commentCursor % FEED_DATA.length;
      const pairIdx = Math.floor(idx / 2);
      const isFirstInPair = idx % 2 === 0;
      const node = commentNodes[idx];
      const item = FEED_DATA[idx];
      const p = modePresets[activeMode];
      const isGuardSkip = activeMode === 'guard' && item.complaint;

      if (idx === 0 && phase === 'scroll') {
        commentNodes.forEach((n, i) => resetCommentNode(n, i));
        scrollToPair(0);
        if (simCursor) simCursor.classList.remove('is-visible');
        scheduleNext(860, () => { phase = 'scan'; processCommentStep(); });
        return;
      }

      if (phase === 'scroll' && isFirstInPair && pairIdx > 0) {
        if (simCursor) simCursor.classList.remove('is-visible');
        scrollToPair(pairIdx);
        hspReading.textContent = 'Scrolling thread to next comments...';
        hspCaptionScan.textContent = `Loaded ${item.handle} & ${FEED_DATA[idx + 1]?.handle || ''} below`;
        scheduleNext(920, () => { phase = 'scan'; processCommentStep(); });
        return;
      }

      elapsedSecs += 1;
      if (hspElapsedTime) hspElapsedTime.textContent = formatElapsed(elapsedSecs);

      const likeBtn = node.querySelector('[data-like-btn]');
      const trigBtn = node.querySelector('[data-reply-btn]');
      const composer = node.querySelector('[data-composer]');
      const inputBox = node.querySelector('[data-reply-input]');
      const typeTarget = node.querySelector('[data-type-target]');
      const postBtn = node.querySelector('[data-post-btn]');

      if (phase === 'scan') {
        commentNodes.forEach((n) => n.classList.remove('is-active'));
        node.classList.add('is-active');
        ensureCommentInView(node, 14);
        setStepHighlight('like');
        setTags(true, false, false);
        hspReading.textContent = p.scan;
        hspCaptionScan.textContent = `Reading ${item.handle}: "${item.text}"`;
        setTimeout(() => moveSimCursorTo(likeBtn, false), 180);
        scheduleNext(860, () => { phase = 'like'; processCommentStep(); });
      } else if (phase === 'like') {
        moveSimCursorTo(likeBtn, true, () => {
          if (paused) return;
          if (!isGuardSkip && likeBtn) {
            likeBtn.className = 'fb-like-pill is-liked';
            likeBtn.textContent = '👍 Liked';
            spawnLikeBurst(likeBtn);
          }
          setStepHighlight('reply');
          setTags(!isGuardSkip, true, false);
          hspCaptionScan.textContent = `Preparing reply to ${item.handle}...`;
        });
        scheduleNext(940, () => { phase = 'openReply'; processCommentStep(); });
      } else if (phase === 'openReply') {
        if (isGuardSkip) {
          finishActiveComment(node, item, true);
          const nextIdx = (idx + 1) % FEED_DATA.length;
          const willScrollAfter = nextIdx % 2 === 0;
          commentCursor = nextIdx;
          phase = willScrollAfter ? 'scroll' : 'scan';
          scheduleNext(willScrollAfter ? 1100 : 760, processCommentStep);
          return;
        }
        // Step A: Click Reply button -> Facebook opens composer pre-filled with blue @username!
        moveSimCursorTo(trigBtn, true, () => {
          if (paused) return;
          if (trigBtn) trigBtn.classList.add('is-active');
          if (typeTarget) typeTarget.textContent = '';
          if (composer) composer.classList.add('is-open');
          ensureCommentInView(node, 52);
        });
        scheduleNext(980, () => { phase = 'focusType'; processCommentStep(); });
      } else if (phase === 'focusType') {
        // Step B: Move mouse cursor inside the Reply input box -> Click to focus -> Human-paced typing after @username
        hspCaptionScan.textContent = `Human-typing after ${item.handle} mention...`;
        moveSimCursorTo(inputBox, true, () => {
          if (paused) return;
          if (inputBox) inputBox.classList.add('is-focused');
          humanType(typeTarget, getReplyForMode(item), () => {
            if (paused) return;
            if (postBtn) postBtn.classList.add('is-ready');
            phase = 'post';
            scheduleNext(460, processCommentStep);
          });
        });
      } else if (phase === 'post') {
        // Step C: Move mouse cursor to the Post button on the right -> Click -> Reply posts!
        hspCaptionScan.textContent = `Posting reply to ${item.handle}...`;
        moveSimCursorTo(postBtn, true, () => {
          if (paused) return;
          if (postBtn) postBtn.classList.add('is-clicking');
          setTimeout(() => {
            if (paused) return;
            finishActiveComment(node, item, false);
            const nextIdx = (idx + 1) % FEED_DATA.length;
            const willScrollAfter = nextIdx % 2 === 0;
            commentCursor = nextIdx;
            phase = willScrollAfter ? 'scroll' : 'scan';
            scheduleNext(willScrollAfter ? 1250 : 840, processCommentStep);
          }, 260);
        });
      }
    };

    hspTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeMode = tab.dataset.hspMode || 'ai';
        hspTabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', String(on));
        });
        const p = modePresets[activeMode];
        if (hspSendBtn) hspSendBtn.textContent = p.sendLabel;
        clearTimeout(loopTimer);
        clearTimeout(typeTimer);
        phase = 'scan';
        if (!prefersReduced) processCommentStep();
      });
    });

    if (hspSendBtn) {
      hspSendBtn.addEventListener('click', () => {
        clearTimeout(loopTimer);
        clearTimeout(typeTimer);
        paused = false;
        if (hspPauseBtn) hspPauseBtn.textContent = '‖ Pause';
        const idx = commentCursor % FEED_DATA.length;
        finishActiveComment(commentNodes[idx], FEED_DATA[idx], activeMode === 'guard' && FEED_DATA[idx].complaint);
        const nextIdx = (idx + 1) % FEED_DATA.length;
        commentCursor = nextIdx;
        phase = nextIdx % 2 === 0 ? 'scroll' : 'scan';
        scheduleNext(900, processCommentStep);
      });
    }

    if (hspPauseBtn) {
      hspPauseBtn.addEventListener('click', () => {
        paused = !paused;
        hspPauseBtn.textContent = paused ? '▶ Resume' : '‖ Pause';
        if (!paused) processCommentStep();
        else { clearTimeout(loopTimer); clearTimeout(typeTimer); }
      });
    }

    if (hspSkipBtn) {
      hspSkipBtn.addEventListener('click', () => {
        clearTimeout(loopTimer);
        clearTimeout(typeTimer);
        paused = false;
        if (hspPauseBtn) hspPauseBtn.textContent = '‖ Pause';
        const nextPairStart = ((Math.floor((commentCursor % FEED_DATA.length) / 2) + 1) * 2) % FEED_DATA.length;
        commentCursor = nextPairStart;
        phase = 'scroll';
        processCommentStep();
      });
    }

    if (!prefersReduced && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const nowVis = entries[0]?.isIntersecting ?? true;
        if (nowVis !== stageVisible) {
          stageVisible = nowVis;
          if (stageVisible && !paused && !document.hidden) scheduleNext(450, processCommentStep);
          else { clearTimeout(loopTimer); clearTimeout(typeTimer); }
        }
      }, { threshold: 0.1 }).observe(heroStage);
    }

    if (!prefersReduced) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !paused && stageVisible) {
          scheduleNext(450, processCommentStep);
        } else {
          clearTimeout(loopTimer);
          clearTimeout(typeTimer);
        }
      });
    }

    if (!prefersReduced) {
      // Hold initial 2-comment state briefly (~1.7s), reset cleanly, and start continuous sequential scrolling loop
      scheduleNext(1700, () => {
        commentNodes.forEach((n, i) => resetCommentNode(n, i));
        commentCursor = 0;
        phase = 'scan';
        processCommentStep();
      });

      if (finePointer) {
        heroStage.addEventListener('pointermove', (e) => {
          const r = heroStage.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          heroStage.style.transform = `rotateY(${(px * 4.0).toFixed(2)}deg) rotateX(${(-py * 3.0).toFixed(2)}deg)`;
        }, { passive: true });
        heroStage.addEventListener('pointerleave', () => {
          heroStage.style.transform = 'rotateY(0deg) rotateX(0deg)';
        });
      }
    }
  }

  /* 10B. INTERACTIVE COMMENT STUDIO SWITCHER (#showcase) */
  const studioTabs = document.querySelectorAll('[data-studio-tab]');
  const studioCards = document.querySelectorAll('.cm-card[data-card-mode]');
  const studioStatus = document.getElementById('studioStatus');
  const studioNotes = {
    all: ['PIPELINE ROUTE: Skip Check → Keyword Map → Caption-Aware AI Batch → Fallback Pool', 'DELAY: 5s–12s HUMAN JITTER'],
    ai: ['AI MODE: Reads Reel Caption + Commenter Intent → Generates Natural Tone Reply', 'PROVIDERS: GROQ · OPENAI · GEMINI'],
    keyword: ['KEYWORD MAP: Deterministic Rule Match ("link|price") → Instant Template + Optional Signature', 'API CALLS: 0 (LOCAL EXECUTION)'],
    guard: ['SENTIMENT GUARD: JSON-Schema Confidence Check Skips Complaints Before Any Like/Reply', 'SAFEGUARD: 100% BRAND SAFE'],
  };

  if (studioTabs.length && studioCards.length) {
    studioTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.studioTab;
        studioTabs.forEach((t) => {
          const act = t === tab;
          t.classList.toggle('active', act);
          t.setAttribute('aria-selected', String(act));
        });
        studioCards.forEach((card) => {
          const cm = card.dataset.cardMode;
          card.classList.toggle('is-highlighted', mode === 'all' ? cm === 'ai' : cm === mode);
          card.classList.toggle('is-dimmed', mode !== 'all' && cm !== mode);
        });
        if (studioStatus && studioNotes[mode]) {
          studioStatus.innerHTML = `<span>${studioNotes[mode][0]}</span><span class="cyan-ico">${studioNotes[mode][1]}</span>`;
        }
      });
    });
  }

  /* 11. INTERACTIVE PIPELINE & LIVE CONSOLE TICKER (#how-it-works) */
  const consoleBody = document.querySelector('.console-body');
  const pipeSteps = document.querySelectorAll('.pipe-step[data-pipe]');
  const logSamples = [
    ['[INFO]', 'log-tag-info', 'Dual-Signal: Sort control ("Newest") & visible thread agree (7/7 checks OK).'],
    ['[INFO]', 'log-tag-info', 'Filter refreshed: waiting 1.4s for updated Facebook Reel comments to hydrate...'],
    ['[SKIP]', 'log-tag-skip', 'Skipped @rohan_m ("shipping delayed"): matched negative sentiment guardrail.'],
    ['[OK]', 'log-tag-ok', 'Liked & replied to @ananya_k ("Link please") via Keyword Rule in 6.2s.'],
    ['[OK]', 'log-tag-ok', 'AI reply sent to @karthik_99 ("Super helpful breakdown 🙌") — caption grounded.'],
    ['[OK]', 'log-tag-ok', 'Thread quota reached (12/12). Advancing cleanly to next Reel...'],
  ];

  const appendLogLine = (item) => {
    if (!consoleBody) return;
    const row = document.createElement('div');
    row.className = 'log-line';
    const [tag, cls, text] = item;
    row.innerHTML = `<span class="${cls}">${tag}</span> <span>${text}</span>`;
    consoleBody.appendChild(row);
    while (consoleBody.children.length > 4) consoleBody.removeChild(consoleBody.firstElementChild);
  };

  if (consoleBody) {
    appendLogLine(logSamples[0]);
    appendLogLine(logSamples[2]);
    appendLogLine(logSamples[4]);

    let tickIdx = 0;
    let consoleVisible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        consoleVisible = entries[0]?.isIntersecting ?? true;
      }, { threshold: 0.05 }).observe(consoleBody);
    }

    setInterval(() => {
      if (document.hidden || !consoleVisible) return;
      appendLogLine(logSamples[tickIdx % logSamples.length]);
      tickIdx++;
    }, 3200);

    pipeSteps.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = +(btn.dataset.pipe || 0);
        pipeSteps.forEach((b) => b.classList.toggle('is-active', b === btn));
        appendLogLine(logSamples[idx % logSamples.length]);
      });
    });
  }

  /* 12. FEATURES FILTER & SEARCH (features.html) */
  const filterTabs = document.querySelectorAll('[data-filter]');
  const featureSearch = document.getElementById('featureSearch');
  const featureGroups = document.querySelectorAll('.feat-group, .feat-cat-block');
  const noFeatureMatch = document.getElementById('noFeatureMatch');
  let activeCat = 'all';

  const applyFeatureFilter = () => {
    if (!featureGroups.length) return;
    const q = (featureSearch ? featureSearch.value : '').trim().toLowerCase();
    let totalVisible = 0;
    featureGroups.forEach((group) => {
      const cat = group.dataset.category || group.dataset.cat || '';
      const catOk = activeCat === 'all' || cat === activeCat;
      const rows = group.querySelectorAll('.feat-row');
      let visible = 0;
      rows.forEach((row) => {
        const textOk = !q || row.textContent.toLowerCase().includes(q);
        const show = catOk && textOk;
        row.classList.toggle('is-hidden', !show);
        if (show) { visible++; totalVisible++; }
      });
      group.style.display = visible > 0 ? '' : 'none';
      const countEl = group.querySelector('.feat-cat-count');
      if (countEl) countEl.textContent = `${visible} feature${visible === 1 ? '' : 's'}`;
    });
    if (noFeatureMatch) noFeatureMatch.style.display = totalVisible === 0 ? 'flex' : 'none';
  };

  if (filterTabs.length) {
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        filterTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeCat = tab.dataset.filter || 'all';
        applyFeatureFilter();
      });
    });
  }
  if (featureSearch) featureSearch.addEventListener('input', applyFeatureFilter);

  /* 13. USER MANUAL LIVE SEARCH (how-to-use.html) */
  const guideSearch = document.getElementById('guideSearch');
  if (guideSearch) {
    const sections = document.querySelectorAll('.docs-content .doc-section');
    const emptyMsg = document.getElementById('noGuideMatch') || document.getElementById('guideSearchEmpty');
    guideSearch.addEventListener('input', () => {
      const q = guideSearch.value.trim().toLowerCase();
      let shown = 0;
      sections.forEach((sec) => {
        const hit = !q || sec.textContent.toLowerCase().includes(q);
        sec.style.display = hit ? '' : 'none';
        if (hit) shown++;
      });
      if (emptyMsg) emptyMsg.style.display = shown === 0 ? 'flex' : 'none';
    });
  }

  /* 14. TROUBLESHOOTING FILTER & SEARCH (troubleshooting.html) */
  const troubleTabs = document.querySelectorAll('[data-trouble-filter]');
  const troubleSearch = document.getElementById('troubleSearch');
  const troubleSections = document.querySelectorAll('.docs-content .doc-section[data-cat], .docs-content .doc-section[data-tcat]');
  const troubleEmpty = document.getElementById('noTroubleMatch') || document.getElementById('troubleEmpty');
  let activeTrouble = 'all';

  const applyTroubleFilter = () => {
    if (!troubleSections.length) return;
    const q = (troubleSearch ? troubleSearch.value : '').trim().toLowerCase();
    let shown = 0;
    troubleSections.forEach((sec) => {
      const cat = sec.dataset.cat || sec.dataset.tcat || '';
      const catOk = activeTrouble === 'all' || cat === activeTrouble;
      const textOk = !q || sec.textContent.toLowerCase().includes(q);
      const visible = catOk && textOk;
      sec.style.display = visible ? '' : 'none';
      if (visible) shown++;
    });
    if (troubleEmpty) troubleEmpty.style.display = shown === 0 ? 'flex' : 'none';
  };

  if (troubleTabs.length) {
    troubleTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        troubleTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeTrouble = tab.dataset.troubleFilter || 'all';
        applyTroubleFilter();
      });
    });
  }
  if (troubleSearch) troubleSearch.addEventListener('input', applyTroubleFilter);

  /* 15. DOC SIDEBAR ACTIVE TRACKING & MOBILE TOC COLLAPSE */
  const tocToggle = document.querySelector('.toc-toggle');
  const docsSidebar = document.querySelector('.docs-sidebar');
  if (tocToggle && docsSidebar) {
    tocToggle.addEventListener('click', () => {
      const open = docsSidebar.classList.toggle('toc-open');
      tocToggle.setAttribute('aria-expanded', String(open));
    });
  }

  const sidebarLinks = document.querySelectorAll('.sidebar-link[href^="#"]');
  if (sidebarLinks.length && 'IntersectionObserver' in window) {
    const targetSections = [...sidebarLinks]
      .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
      .filter(Boolean);

    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        sidebarLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      });
    }, { rootMargin: '-22% 0px -64% 0px', threshold: 0.02 });

    targetSections.forEach((sec) => navIO.observe(sec));
  }

  /* 16. CODE COPY BUTTONS */
  document.querySelectorAll('.code-block').forEach((block) => {
    const head = block.querySelector('.code-head');
    const pre = block.querySelector('pre');
    if (block.querySelector('.code-copy-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', async () => {
      const raw = (pre ? (pre.innerText || pre.textContent) : block.innerText.replace(/^Copy\s*\n?/, '')).trim();
      try {
        await navigator.clipboard.writeText(raw);
        btn.textContent = 'Copied ✓';
      } catch {
        btn.textContent = 'Select to copy';
      }
      setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
    });
    if (head) head.appendChild(btn);
    else block.prepend(btn);
  });

  /* 16B. FREE STARTER API KEY COPY BUTTONS */
  document.querySelectorAll('[data-copy-key]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.getAttribute('data-copy-key') || '';
      const targetId = btn.getAttribute('data-key-target');
      const codeEl = targetId ? document.getElementById(targetId) : null;
      if (codeEl && window.getSelection) {
        const range = document.createRange();
        range.selectNodeContents(codeEl);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(key);
          copied = true;
        }
      } catch {}
      if (!copied) {
        try {
          const ta = document.createElement('textarea');
          ta.value = key;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          copied = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {}
      }
      const prev = btn.textContent;
      btn.textContent = copied ? 'Copied ✓' : 'Selected ✓';
      btn.classList.add('is-copied');
      setTimeout(() => {
        btn.textContent = prev || 'Copy Key';
        btn.classList.remove('is-copied');
      }, 2000);
    });
  });

  /* 17. SETUP MODAL (EXTENSION INSTALL + 5-STEP ANIMATED DEMO) & SCREENSHOT LIGHTBOX MODAL */
  const setupModal = document.getElementById('setupModal');
  const closeSetupBtn = document.getElementById('closeSetupModal');
  const copyExtUrlBtn = document.getElementById('copyExtUrlBtn');
  const installDemoStage = document.getElementById('installDemoStage');

  let demoStep = 0;
  let demoPaused = false;
  let demoTimer = 0;
  let demoTypeTimer = 0;

  const stopInstallDemo = () => {
    clearTimeout(demoTimer);
    clearTimeout(demoTypeTimer);
  };

  if (copyExtUrlBtn) {
    copyExtUrlBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('chrome://extensions');
        copyExtUrlBtn.textContent = 'Copied chrome://extensions ✓';
      } catch {
        copyExtUrlBtn.textContent = 'Type: chrome://extensions';
      }
      setTimeout(() => { copyExtUrlBtn.textContent = 'Copy chrome://extensions'; }, 2000);
    });
  }

  let startInstallScene = () => {};

  if (installDemoStage) {
    const screenBox = installDemoStage.querySelector('.laptop-screen-16x9');
    const demoCursor = document.getElementById('idDemoCursor');
    const badgeEl = document.getElementById('idStepBadge');
    const scenes = [...installDemoStage.querySelectorAll('.os-scene')];
    const stepCards = setupModal ? [...setupModal.querySelectorAll('[data-demo-jump]')] : [];
    const playBtn = document.getElementById('idTogglePlayBtn');

    const badgeTitles = [
      'Step 1 of 6 · Download Repo ZIP on GitHub',
      'Step 2 of 6 · Right-Click ZIP → Extract All & Save Folder',
      'Step 3 of 6 · Click Chrome Taskbar Icon & Type chrome://extensions',
      'Step 4 of 6 · Enable Developer Mode (Top-Right)',
      'Step 5 of 6 · Load Unpacked Folder & Pin Extension to Toolbar',
      'Step 6 of 6 · Open Facebook & Run Real-Time Extension Side Panel',
    ];

    const moveDemoCursor = (el, click = false) => {
      if (!demoCursor || !screenBox || !el) return;
      const cr = screenBox.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      if (cr.width < 10 || er.width < 1) return;
      demoCursor.classList.add('is-visible');
      demoCursor.style.left = `${(er.left - cr.left + er.width * 0.60).toFixed(1)}px`;
      demoCursor.style.top = `${(er.top - cr.top + er.height * 0.56).toFixed(1)}px`;
      if (click) {
        setTimeout(() => demoCursor.classList.add('is-clicking'), 230);
        setTimeout(() => demoCursor.classList.remove('is-clicking'), 420);
      }
    };

    const resetDemoVisuals = () => {
      const ghDlTray = document.getElementById('idGhDlTray');
      ghDlTray?.classList.remove('is-downloading', 'is-done');
      document.getElementById('idGhMenu')?.classList.remove('is-open');
      document.getElementById('idBtnZip')?.classList.remove('is-hl');
      document.getElementById('idDlToast')?.classList.remove('is-shown');
      document.getElementById('idDlBar')?.classList.remove('is-full');
      const dlIcon = document.getElementById('idDlIcon');
      if (dlIcon) dlIcon.textContent = '↓';
      const dlStatus = document.getElementById('idDlStatus');
      if (dlStatus) dlStatus.textContent = 'Downloading... 142 KB';

      document.getElementById('idCtxMenu')?.classList.remove('is-open');
      document.getElementById('idBtnExtract')?.classList.remove('is-hl');
      document.getElementById('idExtractDialog')?.classList.remove('is-open');
      document.getElementById('idExtractBar')?.classList.remove('is-full');
      document.getElementById('idBtnDoExtract')?.classList.remove('is-hl');
      const extStatus = document.getElementById('idExtractStatus');
      if (extStatus) extStatus.textContent = 'Ready to extract 14 extension files';
      document.getElementById('idFolderTile')?.classList.remove('is-done');
      document.getElementById('idTaskChrome')?.classList.remove('is-hl');
      document.getElementById('idTaskExplorer')?.classList.remove('is-hl');
      document.getElementById('idChromeS2')?.classList.remove('is-open');
      document.getElementById('idOmniWrap')?.classList.remove('is-focused');
      document.getElementById('idOmniDrop')?.classList.remove('is-open');
      document.getElementById('idLoadS2')?.classList.remove('is-loading', 'is-done');
      const omniTxt = document.getElementById('idOmniText');
      if (omniTxt) omniTxt.textContent = '';
      document.getElementById('idExtPagePreview')?.classList.remove('is-on');
      document.getElementById('idDevToggle')?.classList.remove('is-on');
      document.getElementById('idDevToolbar')?.classList.remove('is-on');
      document.getElementById('idS3LoadBtn')?.classList.remove('is-hl');
      document.getElementById('idBtnLoadUnpacked')?.classList.remove('is-hl');
      document.getElementById('idFolderPicker')?.classList.remove('is-open');
      document.getElementById('idBtnSelectFolder')?.classList.remove('is-hl');
      document.getElementById('idExtLoader')?.classList.remove('is-shown');
      document.getElementById('idInstalledCard')?.classList.remove('is-on');
      document.getElementById('idPuzzleMenu')?.classList.remove('is-open');
      document.getElementById('idBtnPinAction')?.classList.remove('is-hl');
      document.getElementById('idS4ToolbarPin')?.classList.remove('is-pinned');
      document.getElementById('idLoadS5')?.classList.remove('is-loading', 'is-done');
      document.getElementById('idBtnPinLaunch')?.classList.remove('is-hl');
      document.getElementById('idLiveSidePanel')?.classList.remove('is-open');
      document.getElementById('idSpBoot')?.classList.remove('is-hidden');
      const bootTxt = document.getElementById('idSpBootText');
      if (bootTxt) bootTxt.textContent = 'Scanning Facebook DOM (7/7)...';
      document.getElementById('idSpRealUi')?.classList.remove('is-shown');
      document.getElementById('idSpShotSetup')?.classList.add('is-shown');
      document.getElementById('idSpShotLive')?.classList.remove('is-shown');
      const fbLike = document.getElementById('idFbLikeBadge');
      if (fbLike) {
        fbLike.classList.remove('is-liked');
        fbLike.textContent = 'Like';
      }
      document.getElementById('idFbLiveReply')?.classList.remove('is-shown');
    };

    const typeString = (targetEl, text, onDone) => {
      let i = 0;
      const tick = () => {
        if (demoPaused || !setupModal?.classList.contains('open')) return;
        i += 1;
        if (targetEl) targetEl.textContent = text.slice(0, i);
        if (i < text.length) demoTypeTimer = setTimeout(tick, 44);
        else if (onDone) onDone();
      };
      tick();
    };

    startInstallScene = (step) => {
      stopInstallDemo();
      demoStep = step % 6;
      resetDemoVisuals();
      scenes.forEach((s, i) => s.classList.toggle('is-active', i === demoStep));
      stepCards.forEach((c, i) => c.classList.toggle('is-active', i === demoStep));
      if (badgeEl) badgeEl.textContent = badgeTitles[demoStep];

      const schedule = (ms, fn) => {
        demoTimer = setTimeout(() => {
          if (!demoPaused && setupModal?.classList.contains('open')) fn();
        }, ms);
      };

      if (prefersReduced) {
        if (demoStep === 0) {
          document.getElementById('idGhMenu')?.classList.add('is-open');
          document.getElementById('idDlToast')?.classList.add('is-shown');
          document.getElementById('idDlBar')?.classList.add('is-full');
          document.getElementById('idGhDlTray')?.classList.add('is-done');
        }
        if (demoStep === 1) { document.getElementById('idFolderTile')?.classList.add('is-done'); }
        if (demoStep === 2) {
          document.getElementById('idChromeS2')?.classList.add('is-open');
          const t = document.getElementById('idOmniText');
          if (t) t.textContent = 'chrome://extensions';
          document.getElementById('idOmniDrop')?.classList.add('is-open');
          document.getElementById('idExtPagePreview')?.classList.add('is-on');
        }
        if (demoStep === 3) {
          document.getElementById('idDevToggle')?.classList.add('is-on');
          document.getElementById('idDevToolbar')?.classList.add('is-on');
        }
        if (demoStep === 4) {
          document.getElementById('idInstalledCard')?.classList.add('is-on');
          document.getElementById('idS4ToolbarPin')?.classList.add('is-pinned');
        }
        if (demoStep === 5) {
          document.getElementById('idLiveSidePanel')?.classList.add('is-open');
          document.getElementById('idSpBoot')?.classList.add('is-hidden');
          document.getElementById('idSpRealUi')?.classList.add('is-shown');
          document.getElementById('idFbLikeBadge')?.classList.add('is-liked');
          document.getElementById('idFbLiveReply')?.classList.add('is-shown');
        }
        return;
      }

      if (demoStep === 0) {
        // Scene 0: GitHub repo -> <> Code -> Download ZIP -> Chrome Download Progress -> Complete
        schedule(320, () => {
          moveDemoCursor(document.getElementById('idBtnCode'), true);
          schedule(480, () => {
            document.getElementById('idGhMenu')?.classList.add('is-open');
            schedule(420, () => {
              const zipBtn = document.getElementById('idBtnZip');
              zipBtn?.classList.add('is-hl');
              moveDemoCursor(zipBtn, true);
              schedule(440, () => {
                document.getElementById('idGhMenu')?.classList.remove('is-open');
                document.getElementById('idGhDlTray')?.classList.add('is-downloading');
                document.getElementById('idDlToast')?.classList.add('is-shown');
                schedule(220, () => {
                  document.getElementById('idDlBar')?.classList.add('is-full');
                  schedule(620, () => {
                    const tray = document.getElementById('idGhDlTray');
                    tray?.classList.remove('is-downloading');
                    tray?.classList.add('is-done');
                    const dlIco = document.getElementById('idDlIcon');
                    if (dlIco) dlIco.textContent = '✓';
                    const dlSt = document.getElementById('idDlStatus');
                    if (dlSt) dlSt.textContent = 'Saved to Downloads · 142 KB (Done)';
                    schedule(1250, () => startInstallScene(1));
                  });
                });
              });
            });
          });
        });
      } else if (demoStep === 1) {
        // Scene 1: Windows File Explorer -> Right-Click ZIP -> Extract All... -> Extracting Progress -> Ready Folder
        document.getElementById('idTaskExplorer')?.classList.add('is-hl');
        schedule(320, () => {
          moveDemoCursor(document.getElementById('idZipTile'), true);
          schedule(460, () => {
            document.getElementById('idCtxMenu')?.classList.add('is-open');
            schedule(440, () => {
              const extBtn = document.getElementById('idBtnExtract');
              extBtn?.classList.add('is-hl');
              moveDemoCursor(extBtn, true);
              schedule(460, () => {
                document.getElementById('idCtxMenu')?.classList.remove('is-open');
                document.getElementById('idExtractDialog')?.classList.add('is-open');
                schedule(440, () => {
                  const doBtn = document.getElementById('idBtnDoExtract');
                  doBtn?.classList.add('is-hl');
                  moveDemoCursor(doBtn, true);
                  schedule(380, () => {
                    const st = document.getElementById('idExtractStatus');
                    if (st) st.textContent = 'Extracting manifest.json & sidepanel.js...';
                    document.getElementById('idExtractBar')?.classList.add('is-full');
                    schedule(680, () => {
                      if (st) st.textContent = 'Extracted 14 files · 100% Complete ✓';
                      schedule(360, () => {
                        document.getElementById('idExtractDialog')?.classList.remove('is-open');
                        document.getElementById('idFolderTile')?.classList.add('is-done');
                        schedule(1250, () => startInstallScene(2));
                      });
                    });
                  });
                });
              });
            });
          });
        });
      } else if (demoStep === 2) {
        // Scene 2: Click Chrome Taskbar -> Focus URL -> Autocomplete + Page Load Sweep
        const taskChrome = document.getElementById('idTaskChrome');
        schedule(300, () => {
          taskChrome?.classList.add('is-hl');
          moveDemoCursor(taskChrome, true);
          schedule(500, () => {
            document.getElementById('idChromeS2')?.classList.add('is-open');
            schedule(420, () => {
              const omni = document.getElementById('idOmniWrap');
              moveDemoCursor(omni, true);
              schedule(400, () => {
                omni?.classList.add('is-focused');
                document.getElementById('idOmniDrop')?.classList.add('is-open');
                typeString(document.getElementById('idOmniText'), 'chrome://extensions', () => {
                  document.getElementById('idLoadS2')?.classList.add('is-loading');
                  schedule(420, () => {
                    document.getElementById('idOmniDrop')?.classList.remove('is-open');
                    document.getElementById('idLoadS2')?.classList.add('is-done');
                    document.getElementById('idExtPagePreview')?.classList.add('is-on');
                    schedule(950, () => startInstallScene(3));
                  });
                });
              });
            });
          });
        });
      } else if (demoStep === 3) {
        // Scene 3: Dark Chrome Extensions -> Flip Developer Mode ON -> Reveals Load unpacked toolbar
        document.getElementById('idTaskChrome')?.classList.add('is-hl');
        schedule(360, () => {
          const tgl = document.getElementById('idDevToggle');
          moveDemoCursor(tgl, true);
          schedule(500, () => {
            tgl?.classList.add('is-on');
            document.getElementById('idDevToolbar')?.classList.add('is-on');
            schedule(480, () => {
              document.getElementById('idS3LoadBtn')?.classList.add('is-hl');
              schedule(1250, () => startInstallScene(4));
            });
          });
        });
      } else if (demoStep === 4) {
        // Scene 4: Load unpacked -> Folder Picker -> Extension Loader -> Card Loaded -> Pin to Toolbar
        document.getElementById('idTaskChrome')?.classList.add('is-hl');
        schedule(300, () => {
          const loadBtn = document.getElementById('idBtnLoadUnpacked');
          loadBtn?.classList.add('is-hl');
          moveDemoCursor(loadBtn, true);
          schedule(500, () => {
            document.getElementById('idFolderPicker')?.classList.add('is-open');
            schedule(480, () => {
              const selBtn = document.getElementById('idBtnSelectFolder');
              selBtn?.classList.add('is-hl');
              moveDemoCursor(selBtn, true);
              schedule(480, () => {
                document.getElementById('idFolderPicker')?.classList.remove('is-open');
                document.getElementById('idExtLoader')?.classList.add('is-shown');
                schedule(520, () => {
                  document.getElementById('idExtLoader')?.classList.remove('is-shown');
                  document.getElementById('idInstalledCard')?.classList.add('is-on');
                  schedule(460, () => {
                    moveDemoCursor(document.getElementById('idS4Puzzle'), true);
                    schedule(420, () => {
                      document.getElementById('idPuzzleMenu')?.classList.add('is-open');
                      const pinAction = document.getElementById('idBtnPinAction');
                      schedule(360, () => {
                        pinAction?.classList.add('is-hl');
                        moveDemoCursor(pinAction, true);
                        schedule(420, () => {
                          document.getElementById('idPuzzleMenu')?.classList.remove('is-open');
                          document.getElementById('idS4ToolbarPin')?.classList.add('is-pinned');
                          schedule(1100, () => startInstallScene(5));
                        });
                      });
                    });
                  });
                });
              });
            });
          });
        });
      } else {
        // Scene 5: Open facebook.com -> Page Load Sweep -> Click Pinned Icon -> Side Panel Boots -> Real Extension UI Live
        document.getElementById('idTaskChrome')?.classList.add('is-hl');
        const fbTxt = document.getElementById('idFbUrlText');
        if (fbTxt) fbTxt.textContent = '';
        schedule(260, () => {
          document.getElementById('idLoadS5')?.classList.add('is-loading');
          typeString(fbTxt, 'facebook.com', () => {
            document.getElementById('idLoadS5')?.classList.add('is-done');
            schedule(280, () => {
              const pinBtn = document.getElementById('idBtnPinLaunch');
              pinBtn?.classList.add('is-hl');
              moveDemoCursor(pinBtn, true);
              schedule(480, () => {
                document.getElementById('idLiveSidePanel')?.classList.add('is-open');
                schedule(520, () => {
                  const bootTxt = document.getElementById('idSpBootText');
                  if (bootTxt) bootTxt.textContent = '✓ 7/7 Health Check Passed';
                  schedule(420, () => {
                    document.getElementById('idSpBoot')?.classList.add('is-hidden');
                    document.getElementById('idSpRealUi')?.classList.add('is-shown');
                    schedule(1150, () => {
                      document.getElementById('idSpShotSetup')?.classList.remove('is-shown');
                      document.getElementById('idSpShotLive')?.classList.add('is-shown');
                      const fbLike = document.getElementById('idFbLikeBadge');
                      if (fbLike) {
                        fbLike.classList.add('is-liked');
                        fbLike.textContent = '👍 Liked';
                      }
                      document.getElementById('idFbLiveReply')?.classList.add('is-shown');
                      schedule(2200, () => startInstallScene(0));
                    });
                  });
                });
              });
            });
          });
        });
      }
    };

    stepCards.forEach((c) => {
      c.addEventListener('click', () => {
        demoPaused = false;
        if (playBtn) playBtn.textContent = '‖ Pause Demo';
        startInstallScene(+(c.dataset.demoJump || 0));
      });
    });

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        demoPaused = !demoPaused;
        playBtn.textContent = demoPaused ? '▶ Play Demo' : '‖ Pause Demo';
        if (!demoPaused) startInstallScene(demoStep);
        else stopInstallDemo();
      });
    }
  }

  document.querySelectorAll('[data-open-setup], #openSetupModal').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!setupModal) return;
      setupModal.classList.add('open');
      demoPaused = false;
      const playBtn = document.getElementById('idTogglePlayBtn');
      if (playBtn) playBtn.textContent = '‖ Pause Demo';
      setTimeout(() => startInstallScene(0), 120);
    });
  });

  const closeSetupModal = () => {
    if (setupModal) setupModal.classList.remove('open');
    stopInstallDemo();
  };

  if (closeSetupBtn && setupModal) {
    closeSetupBtn.addEventListener('click', closeSetupModal);
    setupModal.addEventListener('click', (e) => {
      if (e.target === setupModal) closeSetupModal();
    });
  }

  const lightbox = document.getElementById('lightboxModal');
  if (lightbox) {
    const lbWrap = document.getElementById('lightboxWrap');
    const lbImg = document.getElementById('lightboxImg');
    const lbCap = document.getElementById('lightboxCaption');
    const lbClose = document.getElementById('closeLightbox');
    document.querySelectorAll('.shot-wrap').forEach((wrap) => {
      wrap.title = 'Click to inspect full-size';
      wrap.addEventListener('click', () => {
        const img = wrap.querySelector('img');
        const siblingCap = wrap.parentElement
          ? (wrap.parentElement.querySelector('.shot-full-cap, .step-caption, .step-figure-body h4'))
          : null;
        if (lbWrap) {
          lbWrap.innerHTML = '';
          const clone = wrap.cloneNode(true);
          clone.style.maxWidth = '430px';
          clone.style.width = '100%';
          lbWrap.appendChild(clone);
        } else if (img && lbImg) {
          lbImg.src = img.src;
          lbImg.alt = img.alt || 'Screenshot zoomed preview';
        }
        if (lbCap) lbCap.textContent = siblingCap ? siblingCap.textContent : (img ? img.alt : '');
        lightbox.classList.add('open');
      });
    });
    if (lbClose) lbClose.addEventListener('click', () => lightbox.classList.remove('open'));
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.classList.remove('open');
    });
  }

  /* 18. BACK TO TOP PILL & GLOBAL ESCAPE HANDLER */
  const backTop = document.createElement('button');
  backTop.type = 'button';
  backTop.id = 'backToTopBtn';
  backTop.className = 'back-to-top';
  backTop.setAttribute('aria-label', 'Back to top');
  backTop.textContent = '↑';
  backTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  });
  document.body.appendChild(backTop);

  let topRaf = 0;
  const syncTopBtn = () => {
    topRaf = 0;
    backTop.classList.toggle('is-visible', (window.scrollY || 0) > 520);
  };
  window.addEventListener('scroll', () => {
    if (!topRaf) topRaf = requestAnimationFrame(syncTopBtn);
  }, { passive: true });
  syncTopBtn();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSetupModal();
      if (lightbox) lightbox.classList.remove('open');
      if (dropdown) {
        dropdown.classList.remove('open');
        if (dropBtn) dropBtn.setAttribute('aria-expanded', 'false');
      }
      const mobDrawer = document.getElementById('mobileDrawer');
      if (mobDrawer && mobDrawer.classList.contains('open')) {
        mobDrawer.classList.remove('open');
        if (navToggle) {
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.textContent = '☰';
        }
      }
    }
  });
});
