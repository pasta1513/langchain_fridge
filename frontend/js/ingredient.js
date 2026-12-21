/* =========================================================
   ingredient.js — 재료 데이터 + 내 냉장고 페이지 + 홈(히어로 · 기한 지남 · 3일 이내)
   ---------------------------------------------------------
   전체 목록 JSON API가 없으므로:
   · "냉장고 불러오기" = AI 조회(GET /ingre/search) 응답에 나온 재료를 상세 API(GET /ingre/{id})로
     하나씩 확인해서, 확인된 실제 데이터만 표시한다.
   · 재료 추가 = POST /ingre (자연어 문장 그대로 전달)
   · ID는 내부에서만 쓰고 화면에 보여주거나 입력받지 않는다.
   · 목록 API가 생기면 sync()만 교체하면 된다.
   ========================================================= */
(function ($, App, API) {
  'use strict';

  var items = {};
  var filter = { type: 'all', status: 'all', q: '' }, sortMode = 'expiry', viewMode = 'grid';
  var syncing = false, booting = false, adding = false, newIds = [];
  var SYNC_REQ = '보관 중인 재료를 모두 id, 이름, 분류, 소비기한과 함께 빠짐없이 목록으로 알려줘';

  function real() { return App.Store.ids('ingre').map(function (id) { return items[id]; }).filter(Boolean); }
  function list() { return real(); }
  function levelOf(it) { return App.ddayInfo(it.expiry_date, it.status).level; }
  function isSoon(lv) { return lv === 'urgent' || lv === 'today'; }
  function byExpiry(a, b) { return String(a.expiry_date).localeCompare(String(b.expiry_date)); }
  function storedFirst(a, b) { return (a.status === 'stored' ? 0 : 1) - (b.status === 'stored' ? 0 : 1); }
  function cat(it) { return App.CATEGORY[it.type] || App.CATEGORY.etc; }
  function loading() { return (syncing || booting) && !real().length; }

  function matches(it) {
    if (filter.type !== 'all' && it.type !== filter.type) return false;
    if (filter.q && it.name.indexOf(filter.q) === -1 && cat(it).label.indexOf(filter.q) === -1) return false;
    var lv = levelOf(it);
    if (filter.status === 'urgent') return isSoon(lv);
    if (filter.status === 'expired') return lv === 'expired';
    if (filter.status === 'done') return it.status !== 'stored';
    if (filter.status === 'stored') return it.status === 'stored';
    return true;
  }
  function counts(arr) {
    var c = { stored: 0, urgent: 0, expired: 0, caution: 0, fresh: 0, done: 0, total: arr.length };
    arr.forEach(function (it) {
      if (it.status !== 'stored') { c.done++; return; }
      c.stored++;
      var lv = levelOf(it);
      if (isSoon(lv)) c.urgent++;
      else if (lv === 'expired') c.expired++;
      else if (lv === 'caution') c.caution++;
      else c.fresh++;
    });
    return c;
  }

  /* =========================================================
     홈
     ========================================================= */
  function renderHomeHero(all) {
    if (!$('#homeTitle').length) return;
    var c = counts(all), need = c.urgent + c.expired, title, sub;
    if (!c.total) { title = '오늘의 냉장고,<br><em>무엇이 남아 있나요?</em>'; sub = '산 재료를 말로 알려주면 분류와 소비기한을 정리하고, 기한이 가까운 재료부터 챙겨 드려요.'; }
    else if (need) { title = '재료 ' + c.stored + '개 중<br><em>' + need + '개는 서둘러 주세요</em>'; sub = (c.expired ? '기한 지남 ' + c.expired + '개' : '') + (c.expired && c.urgent ? ' · ' : '') + (c.urgent ? '3일 이내 ' + c.urgent + '개' : '') + '. 먼저 챙겨 드세요.'; }
    else { title = '재료 ' + c.stored + '개,<br><em>모두 여유 있어요</em>'; sub = '가장 빠른 소비기한까지 천천히 드셔도 괜찮아요. 새로 산 재료가 있다면 알려 주세요.'; }
    $('#homeTitle').html(title);
    $('#homeSub').text(sub);
  }

  // 홈 메인 비주얼 패널: 기한 지남 / 3일 이내 목록 (각 최대 3개)
  var HA_MAX = 3;
  function renderHomeList(sel, countSel, arr, empty, jump) {
    var $l = $(sel);
    if (!$l.length) return;
    $(countSel).text(arr.length ? arr.length + '개' : '');
    if (!arr.length) {
      $l.html('<li class="ha-empty">' + App.icon(empty.icon) + '<span>' + empty.title + '</span></li>');
      return;
    }
    $l.html(arr.slice(0, HA_MAX).map(function (it) {
      var d = App.ddayInfo(it.expiry_date, it.status);
      return '<li><button class="ha-row" data-open-ingre="' + it.id + '">' + App.thumb(it.name, it.type) +
        '<span class="ha-text"><b>' + App.esc(it.name) + '</b><small>' + cat(it).label + ' · ' + App.fmtDate(it.expiry_date, true) + '까지</small></span>' +
        '<span class="badge ' + d.level + '">' + App.esc(d.label) + '</span></button></li>';
    }).join('') + (arr.length > HA_MAX ? '<li><a class="ha-more" href="#fridge" data-status-jump="' + jump + '">' + (arr.length - HA_MAX) + '개 더 보기 ' + App.icon('arrow') + '</a></li>' : ''));
  }

  function renderHomeExpiry(all) {
    var stored = all.filter(function (it) { return it.status === 'stored'; }).sort(byExpiry);
    var none = !all.length, wait = loading();
    var msg = function (title) {
      return wait ? { icon: 'leaf', title: '불러오는 중이에요' }
        : none ? { icon: 'leaf', title: '재료를 등록하면 알려드려요' }
        : { icon: 'check', title: title };
    };
    renderHomeList('#homeExpired', '#homeExpiredCount', stored.filter(function (it) { return levelOf(it) === 'expired'; }),
      msg('기한이 지난 재료가 없어요'), 'expired');
    renderHomeList('#homeSoon', '#homeSoonCount', stored.filter(function (it) { return isSoon(levelOf(it)); }),
      msg('3일 안에 끝나는 재료가 없어요'), 'urgent');
  }

  /* =========================================================
     내 냉장고 페이지
     ========================================================= */
  var ZONES = [
    { key: 'expired', title: '기한이 지났어요', note: '상태를 확인하고 정리해 주세요', test: function (lv) { return lv === 'expired'; } },
    { key: 'urgent', title: '3일 안에 드세요', note: '기한이 가까운 재료부터 먼저 챙겨 보세요', test: isSoon },
    { key: 'caution', title: '이번 주 안에', note: '일주일 이내에 소비기한이 끝나요', test: function (lv) { return lv === 'caution'; } },
    { key: 'normal', title: '여유 있어요', note: '천천히 드셔도 괜찮아요', test: function (lv) { return lv === 'normal'; } },
    { key: 'done', title: '다 먹었거나 버린 재료', note: '기록으로 남아 있어요', test: function (lv) { return lv === 'done'; } }
  ];

  function cardHtml(it, i) {
    var c = cat(it), d = App.ddayInfo(it.expiry_date, it.status), amt = App.fmtAmount(it.amount), fr = it.status === 'stored' ? App.freshness(it) : 0;
    return '<button class="ingre-card tilt lv-' + d.level + (it.status !== 'stored' ? ' is-done' : '') + (newIds.indexOf(it.id) > -1 ? ' is-new' : '') +
      '" style="--i:' + Math.min(i, 16) + ';--tone:' + c.tone + '" data-id="' + it.id + '">' +
      '<span class="ic-photo">' + App.photo(it.name, it.type, 480) + '<span class="badge ' + d.level + '">' + App.esc(d.label) + '</span>' + '</span>' +
      '<span class="ic-body"><span class="ic-cat"><i style="background:' + c.tone + '"></i>' + c.label + '</span>' +
        '<span class="ic-name">' + App.esc(it.name) + '</span>' +
        '<span class="ic-fresh"><span class="ic-bar"><span style="width:' + Math.round(fr * 100) + '%"></span></span><span class="ic-date num">' + App.fmtDate(it.expiry_date, true) + '까지</span></span>' +
        '<span class="ic-meta"><span>보유량 <b class="num">' + (amt != null ? amt : '-') + '</b></span><span>구매 <b class="num">' + App.fmtDate(it.purchase_date, true) + '</b></span></span>' +
      '</span><span class="ic-shine" aria-hidden="true"></span></button>';
  }

  function renderPage(all) {
    if (!$('#ingreGrid').length) return;
    var c = counts(all), has = all.length > 0;
    $('#ingreHeadNote').html(has ? '재료 <b class="num">' + all.length + '</b>개' + (syncedAt() ? ' · 마지막 불러오기 ' + App.ago(syncedAt()) : '') : (loading() ? '재료를 불러오는 중이에요' : '아직 불러온 재료가 없어요'));

    var segCount = { all: all.length, urgent: c.urgent, expired: c.expired, done: c.done };
    $('#ingreStatusSeg [data-status]').each(function () {
      var k = $(this).data('status');
      $(this).toggleClass('is-active', filter.status === k).attr('aria-pressed', String(filter.status === k)).find('.cnt').text(has ? segCount[k] : '');
    });

    var typeCount = {};
    all.forEach(function (it) { typeCount[it.type] = (typeCount[it.type] || 0) + 1; });
    var chips = '<button class="chip' + (filter.type === 'all' ? ' is-active' : '') + '" data-type="all">전체 <span class="cnt">' + all.length + '</span></button>';
    Object.keys(App.CATEGORY).forEach(function (k) {
      if (!typeCount[k] && filter.type !== k) return;
      var ct = App.CATEGORY[k];
      chips += '<button class="chip' + (filter.type === k ? ' is-active' : '') + '" data-type="' + k + '"><i style="background:' + ct.tone + '"></i>' + ct.label + ' <span class="cnt">' + (typeCount[k] || 0) + '</span></button>';
    });
    $('#ingreTypeChips').html(has ? chips : '');

    $('#ingreSourceNote').html('<span class="ln-text">' + (has ? '서버에서 확인된 재료만 보여드려요' : '') + '</span>');

    var shown = all.filter(matches);
    var $grid = $('#ingreGrid').toggleClass('is-list', viewMode === 'list');
    if (loading()) {
      $grid.html('<div class="zone"><div class="zone-grid">' + new Array(9).join('<div class="ingre-card skeleton"><span class="ic-photo"></span><span class="ic-body"><i></i><i></i><i></i></span></div>') + '</div></div>');
      return;
    }
    if (!has) {
      $grid.html('<div class="empty-state"><figure class="es-photo" data-photo="market" data-w="900"></figure><div class="es-copy"><p class="eyebrow">Empty Fridge</p><h3>냉장고가 텅 비었어요</h3>' +
        '<p>위 입력창에 산 재료를 말로 적어 주면 분류와 소비기한까지 정리해 드려요. 이미 등록한 재료가 있다면 불러오기를 눌러 주세요.</p>' +
        '<div class="row"><button class="btn btn-primary" data-sync>' + App.icon('refresh') + '냉장고 불러오기</button><button class="btn btn-line" data-focus-add>' + App.icon('plus') + '재료 추가하기</button></div></div></div>');
      App.hydrate($grid);
      return;
    }
    if (!shown.length) {
      $grid.html('<div class="empty-state is-compact"><div class="es-copy"><span class="es-ic">' + App.icon('search') + '</span><h3>조건에 맞는 재료가 없어요</h3><p>검색어나 필터를 바꿔 보세요.</p>' +
        '<div class="row"><button class="btn btn-line sm" data-reset-filter>필터 초기화</button></div></div></div>');
      return;
    }

    var groups = [], idx = 0;
    if (sortMode === 'expiry') {
      ZONES.forEach(function (z) {
        var g = shown.filter(function (it) { return z.test(levelOf(it)); }).sort(byExpiry);
        if (g.length) groups.push({ key: z.key, title: z.title, note: z.note, items: g });
      });
    } else if (sortMode === 'type') {
      Object.keys(App.CATEGORY).forEach(function (k) {
        var g = shown.filter(function (it) { return it.type === k; }).sort(function (a, b) { return storedFirst(a, b) || byExpiry(a, b); });
        if (g.length) groups.push({ key: 'type', tone: App.CATEGORY[k].tone, title: App.CATEGORY[k].label, items: g });
      });
    } else {
      var arr = shown.slice().sort(sortMode === 'name'
        ? function (a, b) { return storedFirst(a, b) || a.name.localeCompare(b.name, 'ko'); }
        : function (a, b) { return storedFirst(a, b) || String(b.purchase_date).localeCompare(String(a.purchase_date)); });
      groups.push({ key: 'flat', items: arr });
    }
    $grid.html(groups.map(function (g) {
      var head = g.title ? '<header class="zone-head zone-' + g.key + '"' + (g.tone ? ' style="--zone:' + g.tone + '"' : '') + '><h3>' + g.title + '</h3><span class="zone-count num">' + g.items.length + '</span>' +
        (g.note ? '<p>' + g.note + '</p>' : '') + '</header>' : '';
      return '<section class="zone">' + head + '<div class="zone-grid">' + g.items.map(function (it) { return cardHtml(it, idx++); }).join('') + '</div></section>';
    }).join(''));
  }

  function render() {
    var all = list();
    renderHomeHero(all); renderHomeExpiry(all); renderPage(all);
    App.setBadge('#fridgeBadge', counts(real()).stored);
    $(document).trigger('fridge:changed', [all, { syncing: syncing || booting }]);
    newIds = [];
  }

  /* ---------- 데이터 ---------- */
  function fetchOne(id) { return API.ingre.get(id).then(function (r) { items[id] = r.data; return r.data; }); }

  /** 응답에서 확인된 ID를 상세 API로 검증 → 실제로 존재하는 것만 반영 */
  function trackIds(ids) {
    var found = [], added = 0;
    return Promise.all(ids.map(function (id) {
      return fetchOne(id).then(function (it) { found.push(it); if (App.Store.add('ingre', id)) { added++; newIds.push(id); } })
        .catch(function (err) { if (err.kind === 'notfound') App.Store.remove('ingre', id); });
    })).then(function () { render(); return { items: found, added: added }; });
  }

  function reload() {
    return Promise.all(App.Store.ids('ingre').map(function (id) {
      return fetchOne(id).catch(function (err) { if (err.kind === 'notfound') { delete items[id]; App.Store.remove('ingre', id); } });
    })).then(function () { booting = false; render(); });
  }

  function sync() {
    if (syncing) return Promise.resolve();
    syncing = true;
    var $btn = $('#ingreSyncBtn, [data-sync]').prop('disabled', true).addClass('is-loading');
    render(); App.busy(true);
    return API.ingre.search(SYNC_REQ)
      .then(function (res) {
        var ids = App.extractIds(res.text);
        if (!ids.length) { markSynced(); App.toast(/없/.test(res.text) ? '보관 중인 재료가 없어요' : '불러올 재료를 찾지 못했어요'); return; }
        return trackIds(ids).then(function (r) { markSynced(); App.toast(r.added ? '재료 ' + r.added + '개를 불러왔어요' : '냉장고가 최신 상태예요', 'success'); });
      })
      .catch(function (err) { App.toast(err.message, 'error'); })
      .then(function () { syncing = false; App.busy(false); $btn.prop('disabled', false).removeClass('is-loading'); render(); });
  }

  function markSynced() {
    try { localStorage.setItem('fridge.ingreSyncedAt', String(Date.now())); } catch (e) {}
  }
  function syncedAt() { return Number(localStorage.getItem('fridge.ingreSyncedAt')) || 0; }

  /* ---------- 재료 추가 (내 냉장고 페이지) : POST /ingre ---------- */
  function create(text) {
    if (adding) return;
    adding = true;
    var $box = $('#ingreAddResult').prop('hidden', false), $form = $('#ingreAddForm').addClass('is-sending');
    $form.find('button, input').prop('disabled', true);
    $box.html('<div class="ar-head">' + App.bot('thinking') + '<span>재료를 정리하고 있어요</span></div><div class="bubble is-pending"><span class="typing"><span class="typing-dots"><i></i><i></i><i></i></span><span class="typing-text">분류와 소비기한을 계산하는 중이에요</span></span></div>');
    App.busy(true);
    API.ingre.create(text)
      .then(function (res) {
        $box.html('<div class="ar-head">' + App.bot('happy') + '<span>재료 등록 · ' + (res.elapsed / 1000).toFixed(1) + '초</span><button type="button" class="icon-btn" data-close-add aria-label="닫기">' + App.icon('x') + '</button></div>' +
          '<div class="bubble">' + App.formatText(res.text || '처리가 끝났어요.') + '</div>');
        App.typeIn($box.find('.bubble')[0]);
        $('#ingreAddInput').val('');
        var ids = App.extractIds(res.text);
        return (ids.length ? trackIds(ids) : Promise.resolve({ added: 0 })).then(function (r) {
          if (r.added) App.toast('냉장고에 재료 ' + r.added + '개가 들어갔어요', 'success');
          return reload();
        });
      })
      .catch(function (err) {
        $box.html('<div class="ar-head">' + App.bot('sad') + '<span>재료 등록</span><button type="button" class="icon-btn" data-close-add aria-label="닫기">' + App.icon('x') + '</button></div>' +
          '<div class="bubble is-error"><p class="err-title">재료를 등록하지 못했어요</p><p>' + App.esc(err.message) + '</p></div>');
      })
      .then(function () { adding = false; App.busy(false); $form.removeClass('is-sending').find('button, input').prop('disabled', false); });
  }

  /* ---------- 상세 ---------- */
  function detailHtml(it) {
    var c = cat(it), d = App.ddayInfo(it.expiry_date, it.status), amt = App.fmtAmount(it.amount);
    var expired = typeof it.is_expired === 'boolean' ? it.is_expired : App.daysUntil(it.expiry_date) < 0;
    var used = it.status === 'stored' ? 1 - App.freshness(it) : 1;
    var actions = '<div class="panel"><p class="section-title">상태 바꾸기</p>' +
        '<div class="quick-row"><button class="btn btn-soft sm" data-req="다 먹었어">' + App.icon('check') + '다 먹었어요</button><button class="btn btn-soft sm" data-req="상해서 버렸어">' + App.icon('trash') + '버렸어요</button><button class="btn btn-soft sm" data-req="절반 정도 사용했어">' + App.icon('pot') + '절반 썼어요</button></div>' +
        '<form class="inline-form" id="ingreUpdateForm"><input type="text" placeholder="직접 입력 (예: 남은 양을 0.5로 바꿔줘)" aria-label="재료 상태 변경 요청"><button class="btn btn-primary sm" type="submit">요청</button></form>' +
        '<div class="action-result" id="ingreActionResult"></div>' +
        '<div class="danger-row"><span>잘못 등록한 재료라면 삭제할 수 있어요.</span><button class="btn btn-danger-ghost sm" data-delete>' + App.icon('trash') + '삭제</button></div></div>';
    return '<div class="id-hero lv-' + d.level + '">' + App.photo(it.name, it.type, 900) + '<div class="id-hero-text"><span class="badge ' + d.level + '">' + App.esc(d.label) + '</span>' +
        '<h3>' + App.esc(it.name) + '</h3><p><i style="background:' + c.tone + '"></i>' + c.label + ' · ' + (App.STATUS_LABEL[it.status] || App.esc(it.status)) + '</p></div></div>' +
      '<div class="id-body"><dl class="detail-grid"><div><dt>보유량</dt><dd class="num">' + (amt != null ? amt : '-') + '</dd></div>' +
        '<div><dt>구매일</dt><dd class="num">' + App.fmtDate(it.purchase_date) + '</dd></div><div><dt>소비기한</dt><dd class="num">' + App.fmtDate(it.expiry_date) + '</dd></div>' +
        '<div><dt>소비기한 경과</dt><dd class="' + (expired ? 'is-bad' : 'is-good') + '">' + (expired ? '지났어요' : '아직 괜찮아요') + '</dd></div></dl>' +
      '<div class="expiry lv-' + d.level + '"><div class="expiry-track"><div class="expiry-fill" data-w="' + Math.round(used * 100) + '"></div></div>' +
        '<div class="expiry-legend"><span>구매 ' + App.fmtDate(it.purchase_date, true) + '</span><span>' + App.esc(d.text) + '</span><span>소비기한 ' + App.fmtDate(it.expiry_date, true) + '</span></div></div>' + actions + '</div>';
  }

  function showDetail(it) {
    var $b = App.openModal(detailHtml(it), { flush: true });
    setTimeout(function () { var $f = $b.find('.expiry-fill'); $f.css('width', $f.data('w') + '%'); }, 60);

    function runUpdate(req) {
      var $r = $b.find('#ingreActionResult'), $ctl = $b.find('.panel button, .panel input');
      $ctl.prop('disabled', true);
      $r.html('<div class="bubble is-pending"><span class="typing"><span class="typing-dots"><i></i><i></i><i></i></span><span class="typing-text">재료 상태를 바꾸고 있어요</span></span></div>');
      App.busy(true);
      API.ingre.update(it.id, req)
        .then(function (res) {
          // 수정은 승인 대기(pending)로 멈춘다 → 승인/거절 버튼을 보여주고, 끝나면 최신 데이터를 다시 불러온다
          var waiting = (res.pendingTools || []).length > 0;
          if (waiting) App.busy(false);
          return App.settleApproval($r, res, function (step) {
            var fallback = step.pendingTools.length ? '변경 내용을 확인해 주세요.' : step.decision === 'reject' ? '변경을 취소했어요.' : '처리가 끝났어요.';
            $r.html('<div class="bubble">' + App.formatText(step.text || fallback) + '</div>');
            App.typeIn($r.find('.bubble')[0]);
          }).then(function (final) { if (waiting) App.busy(true); return final; });
        })
        .then(function (final) {
          if (final.decision === 'reject') return;
          return fetchOne(it.id).then(function (fresh) {
            if (fresh.status !== it.status || String(fresh.amount) !== String(it.amount)) { newIds.push(it.id); App.toast(fresh.name + ' 정보가 바뀌었어요', 'success'); }
            render(); it = fresh;
            // 상세 화면의 상단(상태·보유량·소비기한 게이지)도 새 데이터로 바꾼다. 요청 결과 영역은 그대로 둔다
            var $fresh = $('<div>').html(detailHtml(fresh));
            ['.id-hero', '.detail-grid', '.expiry'].forEach(function (sel) { $b.find(sel).first().replaceWith($fresh.find(sel).first()); });
            App.hydrate($b);
            var $f = $b.find('.expiry-fill'); setTimeout(function () { $f.css('width', $f.data('w') + '%'); }, 30);
          });
        })
        .catch(function (err) { $r.html('<div class="bubble is-error"><p>' + App.esc(err.message) + '</p></div>'); })
        .then(function () { App.busy(false); $ctl.prop('disabled', false); });
    }
    $b.find('[data-req]').on('click', function () { runUpdate($(this).data('req')); });
    $b.find('#ingreUpdateForm').on('submit', function (e) { e.preventDefault(); var v = $.trim($(this).find('input').val()); if (v) runUpdate(v); });
    $b.find('[data-delete]').on('click', function () {
      App.confirm({ icon: 'trash', title: '\'' + it.name + '\'을(를) 삭제할까요?', desc: '삭제한 재료는 되돌릴 수 없어요. 다 먹었거나 버린 재료라면 상태 바꾸기를 이용해 주세요.', ok: '삭제', danger: true })
        .then(function (ok) {
          if (ok === false) return showDetail(it); // '취소' → 상세로 돌아가기
          if (!ok) return;                              // 창을 닫았으면 그대로 닫기
          App.busy(true);
          return App.removeConfirmed('ingre', it.id)
            .then(function () {
              App.toast('\'' + it.name + '\'을(를) 삭제했어요', 'success'); delete items[it.id]; App.Store.remove('ingre', it.id); render();
            })
            .catch(function (err) { App.toast(err.message, 'error'); })
            .then(function () { App.busy(false); });
        });
    });
  }

  function open(id) {
    App.busy(true);
    return API.ingre.get(id)
      .then(function (r) { items[id] = r.data; App.Store.add('ingre', id); render(); showDetail(r.data); })
      .catch(function (err) {
        if (err.kind === 'notfound') { App.Store.remove('ingre', id); delete items[id]; render(); App.toast('이미 삭제된 재료예요', 'error'); }
        else App.toast(err.message, 'error');
      })
      .then(function () { App.busy(false); });
  }

  function setStatusFilter(st) { filter.status = st; render(); }

  $(function () {
    var st = App.param('status');
    if (st && /^(all|urgent|expired|done)$/.test(st)) filter.status = st;
    try { viewMode = localStorage.getItem('fridge.viewMode') === 'list' ? 'list' : 'grid'; } catch (e) {}
    $('#ingreViewSeg [data-view-mode]').each(function () { $(this).toggleClass('is-active', $(this).data('view-mode') === viewMode).attr('aria-pressed', String($(this).data('view-mode') === viewMode)); });

    $('#ingreTypeChips').on('click', '.chip', function () { filter.type = $(this).data('type'); render(); });
    $('#ingreSortDd').on('dd:change', function (e, v) { sortMode = v; render(); });
    $('#ingreStatusSeg').on('click', '[data-status]', function () { setStatusFilter($(this).data('status')); });
    $('#ingreViewSeg').on('click', '[data-view-mode]', function () {
      viewMode = $(this).data('view-mode');
      try { localStorage.setItem('fridge.viewMode', viewMode); } catch (e) {}
      $(this).addClass('is-active').attr('aria-pressed', 'true').siblings().removeClass('is-active').attr('aria-pressed', 'false');
      render();
    });
    $('#ingreFilterInput').on('input', function () { filter.q = $.trim(this.value); render(); });
    $('#ingreSyncBtn').on('click', sync);
    $('#ingreAddForm').on('submit', function (e) { e.preventDefault(); var v = $.trim($('#ingreAddInput').val()); if (v) create(v); else $('#ingreAddInput').trigger('focus'); });
    $(document)
      .on('click', '.ingre-card[data-id]', function () { open(Number($(this).data('id'))); })
      .on('click', '[data-sync]', sync)
      .on('click', '[data-add-hint]', function () { $('#ingreAddInput').val($(this).data('add-hint')).trigger('focus'); })
      .on('click', '[data-focus-add]', function () {
        var el = document.getElementById('ingreAdd');
        if (!el) return App.Chat.prefill('');
        el.scrollIntoView({ behavior: App.reduced() ? 'auto' : 'smooth', block: 'center' });
        setTimeout(function () { $('#ingreAddInput').trigger('focus'); }, 350);
      })
      .on('click', '[data-status-jump]', function (e) {
        e.preventDefault(); setStatusFilter($(this).data('status-jump')); App.go('fridge');
      })
      .on('click', '[data-close-add]', function () { $('#ingreAddResult').prop('hidden', true).empty(); })
      .on('click', '[data-reset-filter]', function () {
        filter = { type: 'all', status: 'all', q: '' }; $('#ingreFilterInput').val(''); render();
      });
    booting = App.Store.ids('ingre').length > 0;
    render();
    reload();
  });

  App.Ingredient = { all: real, list: list, open: open, trackIds: trackIds, reload: reload, sync: sync, syncedAt: syncedAt, render: render, setStatusFilter: setStatusFilter };
})(jQuery, window.App, window.FridgeAPI);
