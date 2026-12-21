/* =========================================================
   main.js — 공통 기반
   · 디자인 데이터(분류·사진·아이콘) · 문자열/날짜 유틸
   · 섹션 이동(한 페이지) · 헤더 · 모달 · 토스트 · 드롭다운
   · 모션 유틸: 스크롤 등장, 카운트업, 패럴랙스, 카드 틸트, AI 타이핑
   · 서버 연결 상태
   ========================================================= */
window.App = (function ($) {
  'use strict';

  // 한 페이지 구성: 각 메뉴는 같은 페이지 안의 섹션으로 이동한다
  var PAGE = 'home';
  var SECTIONS = { home: 'home', fridge: 'fridge', recipe: 'recipe' };

  /* ---------- 재료 분류 (백엔드 IngredientType 15종 그대로) ---------- */
  var CATEGORY = {
    vegetable: { label: '채소',          tint: '#E3EEDF', tone: '#4F8A45', photo: '1610348725531-843dff563e2c' },
    mushroom:  { label: '버섯',          tint: '#EFE6DC', tone: '#8C6A4A', photo: '1504545102780-26774c1bb073' },
    fruit:     { label: '과일',          tint: '#FBE4DC', tone: '#C9503A', photo: '1610832958506-aa56368176cf' },
    meat:      { label: '육류',          tint: '#F7DFDB', tone: '#B04A44', photo: '1607623814075-e51df1bdc82f' },
    seafood:   { label: '해산물',        tint: '#DDECF2', tone: '#3A7590', photo: '1565680018434-b513d5e5fd47' },
    egg_dairy: { label: '달걀·유제품',   tint: '#F8EFD3', tone: '#A9831C', photo: '1550583724-b2692b85b150' },
    bean_tofu: { label: '콩·두부',       tint: '#F1EADB', tone: '#8E7442', photo: '1604908176997-125f25cc6f3d' },
    grain:     { label: '곡류·면·떡',    tint: '#F5EBD6', tone: '#A07732', photo: '1586201375761-83865001e31c' },
    nut_seed:  { label: '견과·씨앗',     tint: '#F0E4D6', tone: '#8E6138', photo: null },
    sauce:     { label: '장·소스',       tint: '#F1E0D8', tone: '#8C4A38', photo: '1506368249639-73a05d6f6488' },
    seasoning: { label: '조미료·향신료', tint: '#ECEBE3', tone: '#6E6F61', photo: '1596040033229-a9821ebd058d' },
    oil:       { label: '기름',          tint: '#EDEFD8', tone: '#7A7D2B', photo: '1474979266404-7eaacbcd87c5' },
    kimchi:    { label: '김치·절임',     tint: '#F9DFD9', tone: '#B8463A', photo: '1583224964978-2257b960c3d3' },
    processed: { label: '가공식품',      tint: '#E9E5F2', tone: '#665A94', photo: null },
    etc:       { label: '기타',          tint: '#ECEBE4', tone: '#72746A', photo: null }
  };
  var STATUS_LABEL = { stored: '보관 중', consumed: '다 먹음', discarded: '버림' };

  /* ---------- 사진 (Unsplash) — 재료 이름/요리 이름에 맞는 대표 사진, 없으면 타이포 대체 ---------- */
  function unsplash(id, w, h) {
    return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + w + (h ? '&h=' + h : '') + '&q=78';
  }
  var INGRE_PHOTOS = [
    [/양파/, '1618512496248-a07fe83aa8cb'], [/당근/, '1598170845058-32b9d6a5da37'], [/토마토/, '1592924357228-91a4daadcfea'],
    [/감자/, '1518977676601-b53f82aba655'], [/콜리플라워/, '1568584711075-3d021a7c3ca3'], [/브로콜리/, '1459411621453-7b03977f4bfc'],
    [/오이/, '1589621316382-008455b857cd'], [/시금치|깻잎|부추|케일/, '1576045057995-568f588f82fb'], [/상추|양상추|배추|양배추/, '1622206151226-18ca2c9ab4a1'],
    [/버섯/, '1504545102780-26774c1bb073'], [/사과/, '1560806887-1e4cd0b6cbd6'], [/바나나/, '1571771894821-ce9b6c11b08e'],
    [/딸기/, '1601004890684-d8cbf643f5f2'], [/귤|한라봉/, '1557800636-894a64c1696f'], [/오렌지|레몬|자몽|라임/, '1546548970-71785318a17b'],
    [/망고/, '1553279768-865429fa0078'], [/수박/, '1587049352846-4a222e784d38'], [/계란|달걀/, '1525351484163-7529414344d8'],
    [/우유|요거트|요구르트/, '1550583724-b2692b85b150'], [/치즈/, '1486297678162-eb2a19b0a32d'], [/닭/, '1604503468506-a8da13d82791'],
    [/연어|생선|고등어|참치|갈치|대구/, '1519708227418-c8fd9a32b7a2'], [/새우/, '1565680018434-b513d5e5fd47'],
    [/소고기|돼지|삼겹|목살|등심|안심|고기/, '1607623814075-e51df1bdc82f'], [/두부/, '1604908176997-125f25cc6f3d'],
    [/김치/, '1583224964978-2257b960c3d3'], [/빵|식빵|바게트/, '1509440159596-0249088772ff'], [/쌀|현미|찹쌀/, '1586201375761-83865001e31c'],
    [/파스타|스파게티/, '1551183053-bf91a1d81141'], [/면|국수|라면|우동/, '1569718212165-3a8278d5f624'], [/만두/, '1534422298391-e4f8c172dddb'],
    [/기름|올리브/, '1474979266404-7eaacbcd87c5']
  ];
  /* 화면 장식용 에디토리얼 사진 (데이터 아님) */
  var EDITORIAL = {
    board: '1466637574441-749b8f19452f', spread: '1498837167922-ddd27525d352', market: '1542838132-92c53300491e',
    produce: '1488459716781-31db52582fe9', korean: '1498654896293-37aacf113fd9', pasta: '1563379926898-05f4575a45d8',
    breakfast: '1493770348161-369560ae357d', kitchen: '1556911220-bff31c812dba', table: '1535140728325-a4d3707eee61', spices: '1506368249639-73a05d6f6488'
  };

  function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function ingrePhotoId(name, type) {
    for (var i = 0; i < INGRE_PHOTOS.length; i++) if (INGRE_PHOTOS[i][0].test(name || '')) return INGRE_PHOTOS[i][1];
    return (CATEGORY[type] || CATEGORY.etc).photo;
  }
  function img(id, w, h, cls) {
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + unsplash(id, w, h) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">';
  }
  /** 재료 사진: 이름에 맞는 사진 → 분류 사진 → (없거나 실패하면) 이름 첫 글자 타이포 */
  function photo(name, type, w) {
    var c = CATEGORY[type] || CATEGORY.etc, id = ingrePhotoId(name, type), size = w || 480;
    return '<span class="ph" style="--tint:' + c.tint + ';--tone:' + c.tone + '"><span class="ph-fallback" aria-hidden="true">' + esc(String(name || '?').trim().charAt(0)) + '</span>' +
      (id ? img(id, size, Math.round(size * 0.8)) : '') + '</span>';
  }
  function thumb(name, type) { return '<span class="thumb">' + photo(name, type, 160) + '</span>'; }

  /* ---------- 아이콘 ---------- */
  var ICONS = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    fridge: '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M5 10h14M9 5v2M9 13v3"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    out: '<path d="M7 17 17 7M8 7h9v9"/>',
    spark: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19 13 11"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
    flame: '<path d="M12 21c4 0 7-2.7 7-6.6 0-3.6-2.6-5.7-4-8.4-.6 2-1.7 3-3 3.6C12 6.4 11 4.2 8.6 3c.4 3-1.3 4.8-2.6 6.6A7.4 7.4 0 0 0 5 14.4C5 18.3 8 21 12 21z"/>',
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h2M20 10h2M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; }

  /* ---------- AI 비서 표식 (mood: idle | thinking | happy | sad) ---------- */
  function bot(mood, big) {
    return '<span class="bot' + (big ? ' big' : '') + '" data-mood="' + (mood || 'idle') + '" aria-hidden="true">' +
      '<span class="bot-ring"></span><svg viewBox="0 0 24 24">' + ICONS.leaf + '</svg></span>';
  }

  function hydrate(root) {
    var $r = $(root || document);
    $r.find('[data-icon]').each(function () {
      if (!this.querySelector('svg')) this.insertAdjacentHTML('afterbegin', icon(this.getAttribute('data-icon')));
    });
    $r.find('[data-bot]').each(function () { if (!this.firstChild) this.innerHTML = bot('idle', this.getAttribute('data-bot') === 'big'); });
    $r.find('[data-photo]').each(function () {
      if (this.querySelector('img')) return;
      var id = EDITORIAL[this.getAttribute('data-photo')] || this.getAttribute('data-photo');
      var w = Number(this.getAttribute('data-w')) || 1200;
      this.insertAdjacentHTML('afterbegin', img(id, w, Number(this.getAttribute('data-h')) || null));
    });
  }

  /* ---------- 문자열 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 화면 표시용: AI 문장 속 내부 식별자(id=3 등)만 숨긴다. 원문은 실제 데이터 확인용으로 따로 사용 */
  function hideIds(text) {
    return String(text || '')
      .replace(/\s*[(\[]\s*id\s*[=:]\s*\d+\s*[)\]]/gi, '')
      .replace(/\bid\s*[=:]\s*\d+\s*(?:인|의|번)?\s*,?\s*/gi, '')
      .replace(/[ \t]+([,.)])/g, '$1');
  }

  /** AI 응답 문자열 표시: HTML 이스케이프 후 줄바꿈·목록·굵게만 적용 */
  function formatText(text) {
    var lines = esc(hideIds(text)).replace(/\r\n?/g, '\n').split('\n');
    var html = [], list = null, para = [];
    function inline(s) { return s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+?)`/g, '<code>$1</code>'); }
    function flushPara() { if (para.length) { html.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } }
    function flushList() { if (list) { html.push('<' + list.tag + '>' + list.items.map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') + '</' + list.tag + '>'); list = null; } }
    lines.forEach(function (line) {
      var t = line.trim(), m;
      if (!t) { flushPara(); flushList(); return; }
      if ((m = t.match(/^#{1,6}\s+(.*)$/))) { flushPara(); flushList(); html.push('<h4>' + inline(m[1]) + '</h4>'); return; }
      if ((m = t.match(/^[-*•·]\s+(.*)$/))) { flushPara(); if (!list || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); return; }
      if ((m = t.match(/^\d+[.)]\s+(.*)$/))) { flushPara(); if (!list || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); return; }
      flushList(); para.push(t);
    });
    flushPara(); flushList();
    return html.join('');
  }

  /** 응답 속 "id=N" 표기 추출 — 화면에 보여주지 않고 상세 API로 실제 데이터를 불러오는 내부 용도 */
  function extractIds(text) {
    var found = [], m, re = /\bid\s*(?:=|:|는|가)?\s*["']?(\d{1,9})/gi;
    while ((m = re.exec(text || ''))) { var n = Number(m[1]); if (n > 0 && found.indexOf(n) === -1) found.push(n); }
    return found.slice(0, 50);
  }

  /* ---------- 날짜 / 수량 ---------- */
  function parseDate(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function daysUntil(s) { var d = parseDate(s); return d ? Math.round((d - today()) / 86400000) : null; }
  function fmtDate(s, short) {
    var d = parseDate(s); if (!d) return '-';
    var md = (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    return short ? md : d.getFullYear() + '년 ' + md;
  }
  function fmtAmount(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isFinite(n) ? String(Math.round(n * 100) / 100) : String(v); }

  /** 7일 초과 여유 / 4~7 주의 / 1~3 임박 / 0 오늘까지 / 음수 경과 */
  function ddayInfo(expiry, status) {
    if (status && status !== 'stored') return { level: 'done', label: STATUS_LABEL[status] || status, text: STATUS_LABEL[status] || status };
    var n = daysUntil(expiry);
    if (n === null) return { level: 'normal', label: '-', text: '-' };
    if (n < 0) return { level: 'expired', label: (-n) + '일 지남', text: '소비기한 경과', days: n };
    if (n === 0) return { level: 'today', label: '오늘까지', text: '오늘까지', days: n };
    if (n <= 3) return { level: 'urgent', label: 'D-' + n, text: '임박', days: n };
    if (n <= 7) return { level: 'caution', label: 'D-' + n, text: '주의', days: n };
    return { level: 'normal', label: 'D-' + n, text: '여유', days: n };
  }
  /** 구매일→소비기한 중 남은 비율 (0~1) */
  function freshness(it) {
    var total = daysUntil(it.expiry_date) - daysUntil(it.purchase_date), left = daysUntil(it.expiry_date);
    if (left === null || total === null || isNaN(total)) return 1;
    if (left < 0) return 0;
    return Math.max(0, Math.min(1, left / Math.max(1, total)));
  }

  /* ---------- 확인된 항목 저장소 (실제 API로 확인된 것만, 데이터는 매번 API로 다시 조회) ---------- */
  var Store = {
    key: function (kind) { return 'fridge.' + kind + 'Ids'; },
    ids: function (kind) { try { var v = JSON.parse(localStorage.getItem(this.key(kind)) || '[]'); return Array.isArray(v) ? v.filter(Number.isInteger) : []; } catch (e) { return []; } },
    save: function (kind, ids) { try { localStorage.setItem(this.key(kind), JSON.stringify(ids)); } catch (e) {} },
    add: function (kind, id) { var ids = this.ids(kind); if (ids.indexOf(id) === -1) { ids.unshift(id); this.save(kind, ids); return true; } return false; },
    remove: function (kind, id) { this.save(kind, this.ids(kind).filter(function (x) { return x !== id; })); }
  };

  /* ---------- 상대 시간 ---------- */
  function ago(ts) {
    if (!ts) return '';
    var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return '방금 전';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    var d = new Date(ts); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  /* 움직임 줄이기 — OS 설정(prefers-reduced-motion)을 따른다 */
  function reduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* =========================================================
     모션 유틸
     ========================================================= */
  /* 숫자 카운트업 — 같은 key는 직전 값에서 이어서 움직인다 */
  var countCache = {};
  function countUp(el, to) {
    var key = el.getAttribute('data-count-key') || '', from = key in countCache ? countCache[key] : 0;
    countCache[key] = to;
    if (reduced() || from === to) { el.textContent = to; return; }
    var t0 = performance.now(), dur = 900;
    (function frame(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
  }
  function countAll(root) { $(root || document).find('[data-count]').each(function () { countUp(this, Number(this.getAttribute('data-count')) || 0); }); }

  /* 스크롤 등장 */
  var revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  function reveal(root) {
    $(root || document).find('[data-reveal]:not(.is-in)').each(function () { if (revealIO && !reduced()) revealIO.observe(this); else this.classList.add('is-in'); });
  }

  /* 패럴랙스 (이미지의 미세한 움직임) */
  var parallaxEls = [], ticking = false;
  function updateParallax() {
    ticking = false;
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var f = Number(el.getAttribute('data-parallax')) || 0.08;
      el.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * -f).toFixed(1) + 'px');
    });
  }
  function onScroll() {
    $('#siteHeader').toggleClass('is-scrolled', window.scrollY > 8);
    $('#topBtn').toggleClass('is-shown', window.scrollY > 600);
    setActiveNav(currentSection());
    if (!ticking && parallaxEls.length && !reduced()) { ticking = true; requestAnimationFrame(updateParallax); }
  }

  /* 카드 틸트 — .tilt 요소 위에서 마우스 방향으로 살짝 기운다 */
  function bindTilt() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $(document).on('pointermove', '.tilt', function (e) {
      if (reduced()) return;
      var r = this.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      this.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
      this.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
      this.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
      this.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
    }).on('pointerleave', '.tilt', function () { this.style.removeProperty('--rx'); this.style.removeProperty('--ry'); });
  }

  /* AI 응답 타이핑 효과 — 서식(HTML)을 유지한 채 글자를 순서대로 드러낸다 */
  function typeIn(root, onStep) {
    if (!root || reduced()) return Promise.resolve();
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n, total = 0;
    while ((n = walker.nextNode())) { if (!n.nodeValue) continue; nodes.push([n, n.nodeValue]); total += n.nodeValue.length; n.nodeValue = ''; }
    if (!total) return Promise.resolve();
    root.classList.add('is-typing');
    var perFrame = Math.max(1, Math.ceil(total / 100));
    return new Promise(function (resolve) {
      var i = 0, off = 0;
      (function step() {
        var budget = perFrame;
        while (budget > 0 && i < nodes.length) {
          var full = nodes[i][1], take = Math.min(budget, full.length - off);
          off += take; budget -= take; nodes[i][0].nodeValue = full.slice(0, off);
          if (off >= full.length) { i++; off = 0; }
        }
        if (onStep) onStep();
        if (i < nodes.length) requestAnimationFrame(step); else { root.classList.remove('is-typing'); resolve(); }
      })();
    });
  }

  /* ---------- 토스트 ---------- */
  function toast(msg, type) {
    var ic = type === 'error' ? 'alert' : type === 'success' ? 'check' : 'spark';
    var $t = $('<div class="toast ' + (type || '') + '" role="status"><span class="toast-ic">' + icon(ic) + '</span><span class="toast-msg"></span><span class="toast-bar"></span></div>');
    $t.find('.toast-msg').text(msg);
    $('#toastStack').append($t);
    setTimeout(function () { $t.addClass('is-out'); setTimeout(function () { $t.remove(); }, 320); }, 3200);
  }

  /* ---------- 모달 (등장/닫기 애니메이션) ---------- */
  var lastFocus = null, closeTimer = null;
  function openModal(html, opts) {
    opts = opts || {};
    clearTimeout(closeTimer);
    if (!$('#modal').hasClass('is-open')) lastFocus = document.activeElement;
    var $m = $('#modal').removeClass('is-closing wide flush').toggleClass('wide', !!opts.wide).toggleClass('flush', !!opts.flush)
      .addClass('is-open').attr('aria-hidden', 'false');
    var $b = $('#modalBody').html(html);
    $m.find('.modal-panel').scrollTop(0);
    $('body').addClass('no-scroll');
    hydrate($b);
    setTimeout(function () { var f = $m.find('.modal-close')[0]; if (f && document.activeElement === document.body) f.focus({ preventScroll: true }); }, 30);
    return $b;
  }
  function closeModal() {
    var $m = $('#modal');
    if (!$m.hasClass('is-open')) return;
    $m.addClass('is-closing');
    $('body').removeClass('no-scroll');
    closeTimer = setTimeout(function () { $m.removeClass('is-open is-closing').attr('aria-hidden', 'true'); }, reduced() ? 0 : 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function confirmModal(o) {
    return new Promise(function (resolve) {
      var $b = openModal('<div class="confirm-box"><span class="confirm-ic' + (o.danger ? ' is-danger' : '') + '">' + icon(o.icon || 'help') + '</span>' +
        '<h3>' + esc(o.title) + '</h3><p>' + esc(o.desc || '') + '</p>' +
        '<div class="actions"><button class="btn btn-line" data-act="no">취소</button>' +
        '<button class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-act="yes">' + esc(o.ok || '확인') + '</button></div></div>');
      var done = false;
      function finish(v) { if (done) return; done = true; $(document).off('modal:closed.confirm'); closeModal(); resolve(v); }
      $b.find('[data-act="yes"]').on('click', function () { finish(true); });
      $b.find('[data-act="no"]').on('click', function () { finish(false); });
      $(document).one('modal:closed.confirm', function () { finish(null); }); // X·배경·Esc로 닫으면 null (취소 버튼과 구분)
    });
  }

  /* ---------- 승인 대기(HITL) 작업 승인/거절/수정 ----------
     백엔드(llm/agent.py HumanInTheLoopMiddleware)가 {status:'pending', actions} 로 멈추면
     버튼을 보여주고, 누른 결과를 POST /agent/resume 으로 보낸다.
     · update_ingre / update_recipe : approve · edit · reject
     · delete_ingre / delete_recipe : approve · reject
     · edit 은 대기 작업이 1개일 때만 가능 (백엔드 규칙) */
  var TOOL_LABEL = { update_ingre: '재료 수정', delete_ingre: '재료 삭제', update_recipe: '레시피 수정', delete_recipe: '레시피 삭제' };
  var ARG_LABEL = { id: 'ID', amount: '보유량', status: '상태', name: '이름', ingredients: '재료', steps: '조리 순서' };
  var EDITABLE = { update_ingre: true, update_recipe: true };
  function argValue(k, v) {
    if (v === null || v === undefined) return null;
    if (k === 'status') return STATUS_LABEL[v] || v;
    if (k === 'ingredients' && Array.isArray(v)) return v.map(function (i) { return i.name + (i.amount != null ? ' ' + fmtAmount(i.amount) + (i.unit || '') : ''); }).join(', ');
    if (k === 'steps' && Array.isArray(v)) return v.length + '단계';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  }
  function argsText(input) {
    return Object.keys(input || {}).map(function (k) {
      var v = argValue(k, input[k]);
      return v === null ? null : (ARG_LABEL[k] || k) + ': ' + v;
    }).filter(Boolean).join(' · ');
  }
  // edit 입력칸: 백엔드 IngredientUpdate(amount, status) / RecipeUpdate(name) 중 화면에서 고칠 수 있는 값만
  function editFields(t) {
    var a = t.input || {};
    if (t.name === 'update_ingre') {
      return '<label><span>보유량</span><input type="number" name="amount" min="0" step="0.01" value="' + esc(a.amount != null ? fmtAmount(a.amount) : '') + '" placeholder="그대로"></label>' +
        '<label><span>상태</span><select name="status"><option value="">그대로</option>' +
        Object.keys(STATUS_LABEL).map(function (k) { return '<option value="' + k + '"' + (a.status === k ? ' selected' : '') + '>' + STATUS_LABEL[k] + '</option>'; }).join('') + '</select></label>';
    }
    return '<label class="is-wide"><span>레시피 이름</span><input type="text" name="name" maxlength="100" value="' + esc(a.name || '') + '" placeholder="그대로"></label>';
  }
  function readEdit($form, t) {
    var a = t.input || {}, out = {};
    $form.find('[name]').each(function () {
      var k = this.name, v = $.trim(this.value);
      if (v === '') return;
      if (k === 'amount') { v = Number(v); if (!isFinite(v) || v < 0) return; if (a.amount != null && Number(a.amount) === v) return; }
      else if (String(a[k] == null ? '' : a[k]) === v) return;
      out[k] = v;
    });
    return out;
  }
  // 한 번 결정하고, resume 결과(res)로 resolve. 오류는 박스 안에 표시하고 다시 누를 수 있게 둔다
  function askApproval($target, tools, $before) {
    return new Promise(function (resolve) {
      var canEdit = tools.length === 1 && EDITABLE[tools[0].name];
      var $box = $('<div class="approval"><p class="approval-title">' + icon('help') + '아래 작업은 승인해야 반영돼요</p><ul class="approval-list">' +
        tools.map(function (t) {
          return '<li><b>' + esc(TOOL_LABEL[t.name] || t.name) + '</b><span>' + esc(argsText(t.input)) + '</span></li>';
        }).join('') + '</ul>' +
        (canEdit ? '<form class="approval-edit" hidden>' + editFields(tools[0]) + '<div class="approval-actions"><button type="button" class="btn btn-ghost sm" data-edit-cancel>취소</button>' +
          '<button type="submit" class="btn btn-primary sm">' + icon('check') + '이대로 반영</button></div></form>' : '') +
        '<p class="approval-state" hidden></p>' +
        '<div class="approval-actions" data-main><button type="button" class="btn btn-line sm" data-decision="reject">거절</button>' +
        (canEdit ? '<button type="button" class="btn btn-soft sm" data-edit-open>' + icon('edit') + '고쳐서 승인</button>' : '') +
        '<button type="button" class="btn btn-primary sm" data-decision="approve">' + icon('check') + '승인</button></div></div>');
      if ($before && $before.length) $box.insertBefore($before); else $box.appendTo($target);
      var $state = $box.find('.approval-state'), $form = $box.find('.approval-edit');

      function decide(d, args) {
        $box.find('button, input, select').prop('disabled', true);
        $state.prop('hidden', false).removeClass('is-error').text(d === 'reject' ? '취소하는 중이에요...' : '반영하는 중이에요...');
        busy(true);
        FridgeAPI.agent.resume(d, args)
          .then(function (res) { res.decision = d; $box.remove(); resolve(res); },
                function (err) { $state.addClass('is-error').text(err.message); $box.find('button, input, select').prop('disabled', false); })
          .then(function () { busy(false); });
      }
      $box.on('click', '[data-decision]', function () { decide($(this).data('decision')); });
      $box.on('click', '[data-edit-open]', function () { $form.prop('hidden', false); $box.find('[data-main]').prop('hidden', true); $form.find('input, select').first().trigger('focus'); });
      $box.on('click', '[data-edit-cancel]', function () { $form.prop('hidden', true); $box.find('[data-main]').prop('hidden', false); });
      $form.on('submit', function (e) {
        e.preventDefault();
        var args = readEdit($form, tools[0]);
        if (!Object.keys(args).length) return decide('approve');   // 바뀐 값이 없으면 그대로 승인
        decide('edit', args);
      });
    });
  }
  // 응답이 승인 대기면 승인/거절이 끝날 때까지 반복하고, 마지막 응답으로 resolve
  // render(res): 응답마다 $target에 결과 문구를 그리는 함수
  function settleApproval($target, res, render) {
    if (render) render(res);
    if (!res.pendingTools || !res.pendingTools.length) return Promise.resolve(res);
    return askApproval($target, res.pendingTools).then(function (next) { return settleApproval($target, next, render); });
  }

  // 삭제: 사용자가 이미 확인창에서 '삭제'를 눌렀으므로, 서버의 승인 대기가 바로 그 삭제(같은 id)면 자동 승인한다.
  // 다른 작업이 대기 중이면(이전 요청이 남은 경우) 거절해서 정리하고 다시 시도하게 한다.
  function removeConfirmed(domain, id) {
    var tool = 'delete_' + domain;
    return FridgeAPI[domain].remove(id).then(function step(res) {
      var p = res.pendingTools || [];
      if (!p.length) return res;
      var mine = p.every(function (t) { return t.name === tool && Number(t.input.id) === Number(id); });
      return FridgeAPI.agent.resume(mine ? 'approve' : 'reject').then(function (next) {
        if (!mine) throw new FridgeAPI.ApiError('server', '이전 요청이 승인 대기 중이라 정리했어요. 한 번 더 삭제해 주세요.');
        return step(next);
      });
    }).then(function (res) {
      // 실제로 지워졌는지 상세 조회로 확인 (404면 삭제 완료)
      return FridgeAPI[domain].get(id).then(
        function () { throw new FridgeAPI.ApiError('server', res.text || '삭제되지 않았어요.'); },
        function (err) { if (err.kind === 'notfound') return res; throw err; });
    });
  }

  /* ---------- 드롭다운 (정렬 등) ---------- */
  function setDropdown($dd, value) {
    var $opt = $dd.find('[data-value="' + value + '"]');
    if (!$opt.length) return;
    $opt.addClass('is-active').attr('aria-selected', 'true').siblings().removeClass('is-active').attr('aria-selected', 'false');
    $dd.find('.dd-label').text($opt.data('label') || $opt.text());
  }
  function bindDropdowns() {
    function closeAll($except) { $('.dropdown.is-open').not($except || $()).removeClass('is-open').find('.dd-btn').attr('aria-expanded', 'false'); }
    $(document).on('click', '.dd-btn', function () {
      var $dd = $(this).closest('.dropdown'), open = !$dd.hasClass('is-open');
      closeAll($dd);
      if (open) {
        // 메뉴는 기본적으로 버튼 오른쪽 끝에 맞춘다. 화면 왼쪽 밖으로 나가면(모바일에서 버튼이 왼쪽에 있을 때) 왼쪽 끝에 맞춘다
        $dd.removeClass('is-left');
        var menu = $dd.find('.dd-menu')[0];
        if (menu && menu.getBoundingClientRect().left < 8) $dd.addClass('is-left');
      }
      $dd.toggleClass('is-open', open); $(this).attr('aria-expanded', String(open));
    }).on('click', '.dd-menu [data-value]', function () {
      var $dd = $(this).closest('.dropdown'), v = $(this).data('value');
      setDropdown($dd, v);
      $dd.removeClass('is-open').find('.dd-btn').attr('aria-expanded', 'false').trigger('focus');
      $dd.trigger('dd:change', [v]);
    }).on('pointerdown', function (e) { closeAll($(e.target).closest('.dropdown')); }) // 바깥(다른 드롭다운·메뉴 포함)을 누르면 닫기
      .on('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
  }

  /* ---------- 섹션 이동 ---------- */
  function go(view, suffix) {
    var id = SECTIONS[view];
    if (!id) return;
    var sel = suffix && suffix.charAt(0) === '#' ? suffix : '#' + id;
    var t = document.querySelector(sel);
    if (!t) return;
    if (view === 'home' && !suffix) window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    else t.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', sel);
  }
  function param(name) { try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; } }

  /* 상단 내비게이션 잉크 — 현재 메뉴에 놓이고, 마우스를 따라 움직인다 */
  function placeInk($link) {
    var $ink = $('#gnav .gnav-ink');
    if (!$link || !$link.length || !$link.is(':visible')) { $ink.css('opacity', 0); return; }
    $ink.css({ opacity: 1, width: $link.outerWidth() + 'px', transform: 'translateX(' + $link.position().left + 'px)' });
  }
  /* 스크롤 위치에 따라 현재 보고 있는 섹션의 메뉴를 활성화한다 */
  var activeNav = null;
  function currentSection() {
    var line = window.innerHeight * 0.35, cur = 'home';
    $.each(SECTIONS, function (view, id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= line) cur = view;
    });
    return cur;
  }
  function setActiveNav(view) {
    if (view === activeNav) return;
    activeNav = view;
    $('[data-nav]').removeClass('is-active').removeAttr('aria-current');
    $('[data-nav="' + view + '"]').addClass('is-active').attr('aria-current', 'location');
    placeInk($('#gnav [data-nav].is-active'));
  }
  function bindNav() {
    $('#gnav').on('pointerenter', '[data-nav]', function () { placeInk($(this)); })
      .on('pointerleave', function () { placeInk($('#gnav [data-nav].is-active')); });
    $(document).on('click', '[data-nav]', function (e) { e.preventDefault(); go($(this).data('nav')); });
    $(window).on('resize', function () { placeInk($('#gnav [data-nav].is-active')); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeInk($('#gnav [data-nav].is-active')); });
    $('#gnav .gnav-ink').addClass('no-anim'); setActiveNav(currentSection());
    setTimeout(function () { $('#gnav .gnav-ink').removeClass('no-anim'); }, 50);
  }

  /* ---------- 서버 상태 ---------- */
  var busyCount = 0;
  function setStatus(state, text) { $('[data-server-pill]').attr('data-state', state); $('#statusText').text(text); $(document).trigger('server:status', [state]); }
  function checkServer() {
    if (busyCount) return;
    FridgeAPI.ping().then(function (ok) { if (!busyCount) setStatus(ok ? 'online' : 'offline', ok ? '연결됨' : '서버 연결 안 됨'); });
  }
  function busy(on) {
    busyCount = Math.max(0, busyCount + (on ? 1 : -1));
    if (busyCount) setStatus('busy', '처리 중'); else checkServer();
  }
  function setBadge(sel, n) { $(sel).text(n || '').prop('hidden', !n); }

  $(function () {
    hydrate(document);
    var d = new Date();
    $('#todayText').text((d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + '일월화수목금토'.charAt(d.getDay()) + '요일');

    bindNav(); bindDropdowns(); bindTilt();
    $('#topBtn').on('click', function () { go('home'); });
    $(document).on('click', '[data-goto]', function (e) { e.preventDefault(); go($(this).data('goto'), $(this).data('goto-suffix')); });
    $('#modal').on('click', '[data-close]', function () { closeModal(); $(document).trigger('modal:closed'); });
    $(document).on('keydown', function (e) { if (e.key === 'Escape' && $('#modal').hasClass('is-open') && !$('#modal').hasClass('is-closing')) { closeModal(); $(document).trigger('modal:closed'); } });

    parallaxEls = $('[data-parallax]').toArray();
    $(window).on('scroll', onScroll); onScroll(); updateParallax();
    reveal(document);
    requestAnimationFrame(function () { document.documentElement.classList.add('is-ready'); });

    checkServer();
    setInterval(checkServer, 20000);
  });

  return {
    page: PAGE, CATEGORY: CATEGORY, STATUS_LABEL: STATUS_LABEL, EDITORIAL: EDITORIAL,
    icon: icon, bot: bot, hydrate: hydrate, esc: esc, formatText: formatText, extractIds: extractIds,
    fmtDate: fmtDate, daysUntil: daysUntil, ddayInfo: ddayInfo, freshness: freshness, fmtAmount: fmtAmount,
    photo: photo, thumb: thumb, unsplash: unsplash, hash: hash,
    Store: Store, toast: toast, ago: ago, reduced: reduced,
    openModal: openModal, closeModal: closeModal, confirm: confirmModal, setDropdown: setDropdown,
    askApproval: askApproval, settleApproval: settleApproval, removeConfirmed: removeConfirmed,
    countAll: countAll, reveal: reveal, typeIn: typeIn,
    go: go, param: param, busy: busy, setBadge: setBadge, checkServer: checkServer
  };
})(jQuery);
