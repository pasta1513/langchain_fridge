/* =========================================================
   chat.js — 홈의 AI 비서(Concierge) 채팅
   ---------------------------------------------------------
   백엔드의 생성·검색 API는 모두 같은 에이전트(agent_service.run_agent)에 문장을 그대로 넘긴다.
   에이전트가 도구(등록·조회·수정·삭제, 레시피 생성 등)를 직접 고르므로, 채팅은 문장을 막지 않고 모두 보낸다.
   · 레시피 문장 → 조회는 GET /recipe/search, 그 외는 POST /recipe
   · 그 밖의 문장 → 조회는 GET /ingre/search, 그 외(등록·다 먹음·버림·삭제 등)는 POST /ingre
   · 수정·삭제는 백엔드가 승인 대기(pending)로 멈추므로 승인/수정/거절 버튼으로 이어서 처리한다.
   사용자는 ID를 알 필요가 없다. ID는 응답 속 항목을 상세 API로 확인할 때 내부에서만 쓴다.
   채팅창이 없는 페이지에서 요청하면 홈으로 이동해 이어서 처리한다 (sessionStorage 전달).
   ========================================================= */
(function ($, App, API) {
  'use strict';

  var STATUS_TEXT = {
    'ingre.create': ['요청을 처리하고 있어요', '재료 정보를 정리하고 있어요', '냉장고를 정리하는 중이에요'],
    'ingre.search': ['냉장고를 살펴보고 있어요', '냉장고 속 재료를 확인하고 있어요'],
    'recipe.create': ['냉장고 재료를 확인하고 있어요', '레시피를 구성하고 있어요', '조리 순서를 정리하는 중이에요'],
    'recipe.search': ['저장된 레시피를 찾고 있어요', '레시피를 확인하고 있어요']
  };
  var LABEL = { 'ingre.create': '재료 관리', 'ingre.search': '재료 조회', 'recipe.create': '레시피', 'recipe.search': '레시피 조회' };
  var IDLE_STATE = '산 재료를 말로 알려주세요';
  var HANDOFF = 'fridge.chatHandoff';

  // 어느 API로 보낼지만 고른다 (모두 같은 에이전트로 가므로 거절하는 문장은 없다)
  function classify(text) {
    var s = text.replace(/\s+/g, ' ');
    var domain = /레시피|요리|해\s*먹|만들어\s*먹|메뉴|반찬|조리법|만드는\s*법/.test(s) ? 'recipe' : 'ingre';
    var isAction = /샀|사\s*왔|구매|구입|넣었|넣어|추가|등록|받았|생겼|들어왔|채워|먹었|다\s*먹|버렸|버림|상했|수정|변경|바꿔|바꾸|고쳐|줄었|썼어|사용했|소진|삭제|지워|지우|없애|만들어|추천|짜\s*줘|저장/.test(s);
    var isSearch = /보여|알려|조회|검색|찾아|찾기|뭐\s*있|뭐가\s*있|있어|있나|목록|리스트|확인|어떤|임박|며칠|얼마나|남은|저장된|\?/.test(s);
    return domain + '.' + (isSearch && !isAction ? 'search' : 'create');
  }

  function callApi(key, text) {
    var k = key.split('.');
    return API[k[0]][k[1]](text);
  }

  var $scroll, $msgs, $input, $send, $hero, $composer, $headBot;
  var sending = false, ready = false;

  function stickBottom() { var el = $scroll[0]; el.scrollTop = el.scrollHeight; }
  function scrollBottom() { var el = $scroll[0]; requestAnimationFrame(function () { el.scrollTo({ top: el.scrollHeight, behavior: App.reduced() ? 'auto' : 'smooth' }); }); }
  function setHead(mood, text, ms) {
    $headBot.find('.bot').attr('data-mood', mood);
    $('#chatState').text(text || IDLE_STATE).toggleClass('is-busy', mood === 'thinking');
    $('#concierge').toggleClass('is-thinking', mood === 'thinking');
    if (ms) setTimeout(function () { if (!sending) setHead('idle'); }, ms);
  }

  function addUser(text) {
    var $m = $('<div class="msg msg-user"><div class="msg-col"><div class="bubble"></div></div></div>');
    $m.find('.bubble').text(text);
    $msgs.append($m); scrollBottom();
  }
  function addAi(html, mood) {
    var $m = $('<div class="msg msg-ai"><div class="avatar">' + App.bot(mood || 'idle') + '</div><div class="msg-col">' + html + '</div></div>');
    $msgs.append($m); App.hydrate($m); scrollBottom();
    return $m;
  }
  function setMood($m, mood, ms) {
    var $b = $m.find('.avatar .bot').attr('data-mood', mood);
    if (ms) setTimeout(function () { $b.attr('data-mood', 'idle'); }, ms);
  }

  function addTyping(key) {
    var lines = STATUS_TEXT[key] || STATUS_TEXT['ingre.search'];
    var $m = addAi('<div class="bubble is-pending"><span class="typing"><span class="typing-dots"><i></i><i></i><i></i></span>' +
      '<span class="typing-text">' + lines[0] + '</span><span class="typing-time num"></span></span></div>', 'thinking');
    setHead('thinking', lines[0]);
    var i = 0, sec = 0;
    var t1 = setInterval(function () {
      i = (i + 1) % lines.length;
      var $t = $m.find('.typing-text').addClass('is-swap');
      setTimeout(function () { $t.text(lines[i]).removeClass('is-swap'); }, 180);
      setHead('thinking', lines[i]);
    }, 2600);
    var t2 = setInterval(function () { sec++; if (sec >= 3) $m.find('.typing-time').text(sec + '초'); }, 1000);
    return { $el: $m, done: function () { clearInterval(t1); clearInterval(t2); } };
  }

  function metaHtml(key, elapsed) {
    return '<div class="msg-meta"><span>' + LABEL[key] + '</span>' + (elapsed != null ? '<span class="sep"></span><span class="num">' + (elapsed / 1000).toFixed(1) + '초</span>' : '') + '</div>';
  }

  function relatedIngreHtml(list) {
    if (!list.length) return '';
    return '<div class="related"><div class="related-head">관련 재료</div>' + list.slice(0, 5).map(function (it) {
      var c = App.CATEGORY[it.type] || App.CATEGORY.etc, d = App.ddayInfo(it.expiry_date, it.status);
      return '<button class="related-row" data-open-ingre="' + it.id + '">' + App.thumb(it.name, it.type) +
        '<span class="rr-text"><span class="name">' + App.esc(it.name) + '</span><span class="sub">' + c.label + ' · ' + App.fmtDate(it.expiry_date, true) + '까지</span></span>' +
        '<span class="badge ' + d.level + '">' + App.esc(d.label) + '</span></button>';
    }).join('') + (list.length > 5 ? '<a class="related-row more" href="#fridge">외 ' + (list.length - 5) + '개 더 보기</a>' : '') + '</div>';
  }

  function relatedRecipeHtml(list) {
    if (!list.length) return '';
    return '<div class="related"><div class="related-head">관련 레시피</div>' + list.slice(0, 5).map(function (rc) {
      return '<button class="related-row" data-open-recipe="' + rc.id + '"><span class="thumb rc-thumb">' + App.icon('pot') + '</span>' +
        '<span class="rr-text"><span class="name">' + App.esc(rc.name) + '</span><span class="sub">재료 ' + (rc.ingredients || []).length + '가지 · ' + (rc.steps || []).length + '단계</span></span></button>';
    }).join('') + (list.length > 5 ? '<a class="related-row more" href="#recipe">외 ' + (list.length - 5) + '개 더 보기</a>' : '') + '</div>';
  }

  /* 백엔드 에이전트가 승인 대기(HumanInTheLoop)로 멈춘 경우 — 승인/거절 버튼을 띄우고 /agent/resume 으로 이어서 처리한다 */
  function followApproval(typing, key, $col, tools) {
    App.askApproval($col, tools, $col.find('.msg-meta')).then(function (res) {
      var next = res.pendingTools || [];
      var msg = res.text || (res.decision === 'reject' ? '요청한 작업을 취소했어요.' : '처리가 끝났어요.');
      $('<div class="bubble">' + App.formatText(msg) + '</div>').insertBefore($col.find('.msg-meta'));
      if (next.length) return followApproval(typing, key, $col, next);
      setMood(typing.$el, 'happy', 2500);
      setHead('happy', res.decision === 'reject' ? '취소했어요' : '완료했어요', 2500);
      App.Ingredient.reload();
      if (App.Recipe) App.Recipe.reload();
      scrollBottom();
    });
    scrollBottom();
  }

  function renderResult(typing, key, res) {
    typing.done();
    var op = key.split('.')[1], text = res.text, pending = res.pendingTools || [];
    var html = (text || !pending.length) ? '<div class="bubble">' + (text ? App.formatText(text) : '<p>처리가 끝났어요.</p>') + '</div>' : '';
    html += metaHtml(key, res.elapsed);
    var $col = typing.$el.find('.msg-col').html(html);
    if (pending.length) followApproval(typing, key, $col, pending);
    setMood(typing.$el, pending.length ? 'thinking' : 'happy', pending.length ? 0 : 2500);
    setHead(pending.length ? 'idle' : 'happy', pending.length ? '승인을 기다리고 있어요' : '완료했어요', 2500);
    var typed = App.typeIn($col.find('.bubble')[0], stickBottom);
    scrollBottom();

    // 응답 속 id는 요청한 쪽(재료/레시피)의 상세 API로 확인한다
    var isRecipe = key.indexOf('recipe.') === 0, Domain = isRecipe ? App.Recipe : App.Ingredient;
    var ids = App.extractIds(text);
    var tracked = ids.length && Domain ? Domain.trackIds(ids) : Promise.resolve({ items: [] });
    Promise.all([typed, tracked]).then(function (all) {
      var r = all[1];
      if (r.items.length) { $col.find('.msg-meta').before(isRecipe ? relatedRecipeHtml(r.items) : relatedIngreHtml(r.items)); scrollBottom(); }
      if (op !== 'search') { App.Ingredient.reload(); if (App.Recipe) App.Recipe.reload(); }
      if (r.added) App.toast(isRecipe ? '레시피 ' + r.added + '개를 저장했어요' : '냉장고에 재료 ' + r.added + '개가 들어갔어요', 'success');
    });
  }

  function renderError(typing, key, err, retry) {
    typing.done();
    var $col = typing.$el.find('.msg-col').html('<div class="bubble is-error"><p class="err-title">요청을 처리하지 못했어요</p><p>' + App.esc((err && err.message) || '알 수 없는 오류가 발생했어요.') + '</p></div>' +
      '<div class="msg-actions"><button class="btn btn-line sm" data-retry>' + App.icon('refresh') + '다시 시도</button></div>');
    $col.find('[data-retry]').on('click', function () { if (sending) return; $(this).parent().remove(); retry(); });
    setMood(typing.$el, 'sad', 2500);
    setHead('sad', '문제가 생겼어요', 2500);
    scrollBottom();
  }

  function updateSendState() { $send.prop('disabled', sending || !$.trim($input.val())); }
  function setSending(on) { sending = on; updateSendState(); $composer.toggleClass('is-sending', on); App.busy(on); }

  function run(key, text) {
    var typing = addTyping(key);
    typing.request = text;
    setSending(true);
    return callApi(key, text)
      .then(function (res) { renderResult(typing, key, res); })
      .catch(function (err) { renderError(typing, key, err, function () { run(key, text); }); })
      .then(function () { setSending(false); });
  }

  function send(text) {
    text = $.trim(text || $input.val());
    if (!text || sending) return;
    $hero.prop('hidden', true);
    addUser(text);
    $input.val(''); autoResize(); updateSendState();
    run(classify(text), text);
  }

  function autoResize() { var el = $input[0]; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 160) + 'px'; }
  function resetChat() {
    if (sending) return App.toast('응답을 기다리는 중이에요');
    $msgs.empty(); $hero.prop('hidden', false); setHead('idle'); $input.trigger('focus');
  }
  /* ---------- 플로팅 채팅창 (FAB) ----------
     같은 채팅 DOM(#chatBox)을 홈 섹션(#chatSlot)과 플로팅 창(#chatDock) 사이에서 옮긴다.
     → 대화 내용·입력 중인 글·이벤트가 그대로 유지된다.
     FAB은 홈의 채팅창이 화면에서 벗어났을 때(또는 플로팅 창이 열려 있을 때)만 보인다. */
  var docked = false, slotVisible = true;
  function updateFab() {
    $('#chatFab').toggleClass('is-shown', docked || !slotVisible).toggleClass('is-open', docked)
      .attr('aria-expanded', String(docked)).attr('aria-label', docked ? 'AI 비서 채팅 닫기' : 'AI 비서 채팅 열기');
  }
  function setDocked(on) {
    if (on === docked) return;
    docked = on;
    var $box = $('#chatBox');
    if (on) {
      $box.appendTo('#chatDock');
      $('#chatDock').prop('hidden', false);
      requestAnimationFrame(function () { $('#chatDock').addClass('is-open'); });
    } else {
      $('#chatDock').removeClass('is-open').prop('hidden', true);
      $box.appendTo('#chatSlot');
    }
    $('#chatSlot').toggleClass('is-docked', on);
    $('body').toggleClass('chat-docked', on);
    stickBottom(); updateFab();
    if (on) setTimeout(function () { $input.trigger('focus'); }, 60);
  }
  function bindDock() {
    var slot = document.getElementById('chatSlot');
    if (slot && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { slotVisible = es[0].isIntersecting; updateFab(); }, { threshold: 0.25 }).observe(slot);
    }
    $('#chatFab').on('click', function () { setDocked(!docked); });
    $(document).on('click', '[data-chat-undock]', function () {
      var wasDocked = docked; setDocked(false);
      if (wasDocked && $(this).closest('#chatSlot').length) $input.trigger('focus');
    }).on('keydown', function (e) {
      if (e.key === 'Escape' && docked && !$('#modal').hasClass('is-open') && $('#palette').prop('hidden')) setDocked(false);
    });
    updateFab();
  }
  function focusChat() {
    if (docked || slotVisible) return;   // 이미 채팅창이 보이면 그대로
    setDocked(true);                     // 다른 섹션을 보고 있으면 스크롤 대신 플로팅 창으로 연다
  }

  /* 다른 페이지에서 넘어온 요청 이어서 처리 */
  function consumeHandoff() {
    var h = null;
    try { h = JSON.parse(sessionStorage.getItem(HANDOFF) || 'null'); sessionStorage.removeItem(HANDOFF); } catch (e) {}
    if (!h) return;
    setTimeout(function () {
      focusChat();
      if (h.mode === 'send' && h.text) send(h.text);
      else { $input.val(h.text || '').trigger('focus'); autoResize(); updateSendState(); }
    }, 450);
  }
  function handoff(mode, text) {
    try { sessionStorage.setItem(HANDOFF, JSON.stringify({ mode: mode, text: text || '' })); } catch (e) {}
    App.go('home', '#concierge');
  }

  $(function () {
    $(document)
      .on('click', '[data-open-ingre]', function () { App.Ingredient.open(Number($(this).data('open-ingre'))); })
      .on('click', '[data-chat-prefill]', function (e) { e.preventDefault(); App.Chat.prefill($(this).data('chat-prefill')); })
      .on('click', '[data-chat-send]', function (e) { e.preventDefault(); App.Chat.send($(this).data('chat-send')); });

    $composer = $('#composer');
    if (!$composer.length) return;   // 채팅은 홈에만 있다
    ready = true;
    $scroll = $('#chatScroll'); $msgs = $('#messages'); $input = $('#chatInput'); $send = $('#sendBtn');
    $hero = $('#chatHero'); $headBot = $('#headBot').html(App.bot('idle'));

    $composer.on('submit', function (e) { e.preventDefault(); send(); });
    $input.on('input', function () { autoResize(); updateSendState(); });
    $input.on('keydown', function (e) {
      var composing = e.originalEvent && (e.originalEvent.isComposing || e.keyCode === 229);
      if (e.key === 'Enter' && !e.shiftKey && !composing) { e.preventDefault(); send(); }
    });
    $input.on('focus', function () { $composer.addClass('is-focused'); }).on('blur', function () { $composer.removeClass('is-focused'); });
    $('.suggest').on('click', function () { if (!sending) send($(this).data('prompt')); });
    $('#newChatBtn').on('click', resetChat);
    bindDock();
    consumeHandoff();
  });

  App.Chat = {
    prefill: function (text) {
      if (!ready) return handoff('prefill', text);
      focusChat();
      // 빈 값이면 입력 중인 글은 건드리지 않고 채팅창만 연다
      setTimeout(function () { if (text) $input.val(text); if (!docked) { var cg = document.getElementById('concierge'); if (cg) cg.scrollIntoView({ behavior: App.reduced() ? 'auto' : 'smooth', block: 'start' }); } $input[0].focus({ preventScroll: true }); autoResize(); updateSendState(); }, 300);
    },
    send: function (text) {
      if (!ready) return handoff('send', text);
      focusChat();
      send(text);
    }
  };
})(jQuery, window.App, window.FridgeAPI);
