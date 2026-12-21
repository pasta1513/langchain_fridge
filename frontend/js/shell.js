/* =========================================================
   shell.js — 서비스 공통 장치
   통합 검색(/ · ⌘K), 메뉴, 이용 가이드, 서버 연결 끊김 배너
   ※ 화면에서 이미 불러온 데이터만 사용한다 (새 API 호출 없음)
   ========================================================= */
(function ($, App) {
  'use strict';

  /* ---------------- 팝오버 공통 ---------------- */
  function closePops() {
    $('.popover').prop('hidden', true);
    $('.hd-btn').attr('aria-expanded', 'false').removeClass('is-open');
  }
  function togglePop($btn, $pop) {
    var open = $pop.prop('hidden');
    closePops();
    $pop.prop('hidden', !open);
    $btn.attr('aria-expanded', String(open)).toggleClass('is-open', open);
    return open;
  }

  /* ---------------- 통합 검색 ---------------- */
  var actions = [], sel = 0;
  function ic(name) { return '<span class="pl-svg">' + App.icon(name) + '</span>'; }
  var SHORTCUTS = [
    { label: '재료 등록하기', sub: '냉장고 비서에게 산 재료 알려주기', icon: ic('cart'), kw: '등록 추가 샀어 구매', run: function () { $('[data-focus-add]').first().trigger('click'); } },
    { label: '냉장고 불러오기', sub: '저장된 재료 다시 확인', icon: ic('refresh'), kw: '불러오기 동기화 새로고침', run: function () { App.Ingredient.sync(); } },
    { label: '홈', sub: 'AI 비서와 오늘의 냉장고', icon: ic('home'), kw: '홈 메인 대시보드 채팅', run: function () { App.go('home'); } },
    { label: '내 냉장고', sub: '보관 중인 재료 전체 보기', icon: ic('fridge'), kw: '냉장고 재료 목록', run: function () { App.go('fridge'); } },
    { label: '레시피', sub: '냉장고 재료로 레시피 만들기', icon: ic('pot'), kw: '레시피 요리 메뉴 만들기', run: function () { App.go('recipe'); } },
    { label: '레시피 불러오기', sub: '저장된 레시피 다시 확인', icon: ic('refresh'), kw: '레시피 불러오기 동기화', run: function () { App.Recipe.sync(); } },
    { label: '이용 가이드', sub: '처음 사용하는 방법 보기', icon: ic('help'), kw: '가이드 도움말 사용법', run: function () { openGuide(0); } }
  ];
  function paletteRender() {
    var q = $.trim($('#paletteInput').val());
    actions = [];
    var groups = [];
    var ingre = (App.Ingredient.list() || []).filter(function (it) { return !q || it.name.indexOf(q) > -1 || (App.CATEGORY[it.type] || App.CATEGORY.etc).label.indexOf(q) > -1; }).slice(0, q ? 6 : 4);
    var shortcuts = SHORTCUTS.filter(function (s) { return !q || s.label.indexOf(q) > -1 || s.kw.indexOf(q) > -1; });

    if (q) groups.push({ title: '냉장고 비서', items: [{ icon: ic('chat'), label: '“' + q + '” 물어보기', sub: '냉장고 비서에게 바로 요청해요', run: function () { App.Chat.send(q); } }] });
    if (ingre.length) groups.push({ title: '재료', items: ingre.map(function (it) {
      var d = App.ddayInfo(it.expiry_date, it.status);
      return { icon: App.thumb(it.name, it.type), label: it.name, sub: (App.CATEGORY[it.type] || App.CATEGORY.etc).label + ' · ' + App.fmtDate(it.expiry_date, true) + '까지', badge: '<span class="badge ' + d.level + '">' + App.esc(d.label) + '</span>', run: function () { App.Ingredient.open(it.id); } };
    }) });
    var recipes = (App.Recipe ? App.Recipe.list() : []).filter(function (rc) { return !q || rc.name.indexOf(q) > -1 || (rc.ingredients || []).some(function (g) { return g.name.indexOf(q) > -1; }); }).slice(0, q ? 4 : 2);
    if (recipes.length) groups.push({ title: '레시피', items: recipes.map(function (rc) {
      return { icon: ic('pot'), label: rc.name, sub: '재료 ' + (rc.ingredients || []).length + '가지 · ' + (rc.steps || []).length + '단계', run: function () { App.Recipe.open(rc.id); } };
    }) });
    if (shortcuts.length) groups.push({ title: '바로가기', items: shortcuts });

    var html = '', i = 0;
    groups.forEach(function (g) {
      html += '<div class="pl-group">' + g.title + '</div>';
      g.items.forEach(function (it) {
        actions.push(it);
        html += '<button class="pl-item" data-idx="' + i + '" style="--i:' + i + '"><span class="pl-ic">' + it.icon + '</span><span class="pl-text"><strong>' + App.esc(it.label) + '</strong><small>' + App.esc(it.sub || '') + '</small></span>' + (it.badge || '') + '</button>';
        i++;
      });
    });
    if (!actions.length) html = '<div class="pop-empty">“' + App.esc(q) + '”에 맞는 결과가 없어요</div>';
    $('#paletteList').html(html);
    sel = Math.min(sel, Math.max(0, actions.length - 1));
    highlight();
  }
  function highlight() {
    var $items = $('#paletteList .pl-item').removeClass('is-sel');
    var $s = $items.eq(sel).addClass('is-sel');
    if ($s[0]) $s[0].scrollIntoView({ block: 'nearest' });
  }
  function openPalette() {
    closePops();
    $('#palette').prop('hidden', false);
    $('body').addClass('no-scroll');
    $('#paletteInput').val('');
    sel = 0; paletteRender();
    setTimeout(function () { $('#paletteInput').trigger('focus'); }, 20);
  }
  function closePalette() { $('#palette').prop('hidden', true); if (!$('#modal').hasClass('is-open')) $('body').removeClass('no-scroll'); }
  function runAction(i) { var a = actions[i]; if (!a) return; closePalette(); setTimeout(a.run, 60); }

  /* ---------------- 이용 가이드 ---------------- */
  var GUIDE = [
    { photo: 'board', kicker: 'Step 01', title: '말로 알려주세요', text: '“어제 양파 2개랑 두부 샀어”처럼 말하면 분류, 구매일, 소비기한을 정리해서 저장해요.' },
    { photo: 'market', kicker: 'Step 02', title: '급한 재료부터 챙겨요', text: '홈과 내 냉장고에서 소비기한이 가까운 재료와 지난 재료를 바로 확인할 수 있어요.' },
    { photo: 'produce', kicker: 'Step 03', title: '정리하고, 요리해요', text: '“양파 다 먹었어”처럼 말하거나 재료 카드에서 상태를 바꿔요. 수정·삭제는 승인해야 반영돼요. 남은 재료로 레시피도 만들어 드려요.' }
  ];
  function openGuide(step) {
    closePops();
    var g = GUIDE[step], last = step === GUIDE.length - 1;
    var $b = App.openModal('<div class="guide">' +
      '<figure class="guide-art" data-photo="' + g.photo + '" data-w="900"></figure>' +
      '<div class="guide-copy"><p class="eyebrow">' + g.kicker + ' / 0' + GUIDE.length + '</p><h3>' + g.title + '</h3><p class="guide-text">' + g.text + '</p>' +
      '<div class="guide-dots">' + GUIDE.map(function (_, i) { return '<span' + (i === step ? ' class="on"' : '') + '></span>'; }).join('') + '</div>' +
      '<div class="guide-actions">' + (step ? '<button class="btn btn-line" data-g="prev">이전</button>' : '<button class="btn btn-ghost" data-g="skip">건너뛰기</button>') +
      '<button class="btn btn-primary" data-g="next">' + (last ? '시작하기' : '다음') + App.icon('arrow') + '</button></div></div></div>', { flush: true });
    $b.find('[data-g]').on('click', function () {
      var a = $(this).data('g');
      if (a === 'prev') return openGuide(step - 1);
      if (a === 'next' && !last) return openGuide(step + 1);
      try { localStorage.setItem('fridge.onboarded', '1'); } catch (e) {}
      App.closeModal();
      if (a === 'next' && $('#chatInput').length) $('#chatInput').trigger('focus');
    });
  }

  /* ---------------- 초기화 ---------------- */
  $(function () {
    $('#menuBtn').on('click', function () { togglePop($(this), $('#menuPop')); });
    // 바깥을 누르면 닫는다. (팝오버에서 stopPropagation을 하면 안쪽 [data-menu] 위임 클릭까지 막히므로 쓰지 않는다)
    $(document).on('pointerdown', function (e) { if (!$(e.target).closest('.pop-wrap').length) closePops(); });
    $(document).on('click', '[data-menu]', function () {
      var m = $(this).data('menu'); closePops();
      if (m === 'search') openPalette(); else if (m === 'guide') openGuide(0);
    });

    $('#openSearch').on('click', openPalette);
    $('#palette').on('click', '[data-pclose]', closePalette);
    $('#paletteInput').on('input', function () { sel = 0; paletteRender(); }).on('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, actions.length - 1); highlight(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); highlight(); }
      else if (e.key === 'Enter') { e.preventDefault(); runAction(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    });
    $('#paletteList').on('click', '.pl-item', function () { runAction(Number($(this).data('idx'))); })
      .on('mousemove', '.pl-item', function () { var i = Number($(this).data('idx')); if (i !== sel) { sel = i; highlight(); } });

    $(document).on('keydown', function (e) {
      var typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (!$('#palette').prop('hidden')) return closePalette();
        if ($('#modal').hasClass('is-open')) App.closeModal(); // 검색창(z 90)이 모달(z 100) 뒤에 열리지 않도록
        openPalette(); return;
      }
      if (e.key === '/' && !typing && $('#palette').prop('hidden') && !$('#modal').hasClass('is-open')) { e.preventDefault(); openPalette(); }
      if (e.key === 'Escape') closePops();
    });

    $(document).on('server:status', function (e, state) { $('#sysBanner').prop('hidden', state !== 'offline'); });
    $('#sysRetry').on('click', function () { $(this).text('확인 중...'); App.checkServer(); var $t = $(this); setTimeout(function () { $t.text('다시 연결'); }, 1500); });

    if (!localStorage.getItem('fridge.onboarded')) setTimeout(function () { openGuide(0); }, 700);
  });
})(jQuery, window.App);
