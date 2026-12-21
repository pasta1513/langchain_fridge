/* =========================================================
   recipe.js — 레시피 섹션 (백엔드 /recipe 라우터 그대로)
   ---------------------------------------------------------
   · 레시피 만들기 = POST /recipe (문장 그대로 → 에이전트가 보관 중 재료를 조회해 레시피를 구성·저장)
   · 레시피 불러오기 = GET /recipe/search 응답 속 id → GET /recipe/{id} 로 확인된 것만 표시
     (전체 목록 JSON API가 없어서 재료와 같은 방식을 쓴다)
   · 상세 = GET /recipe/{id}  → {id, name, ingredients:[{name, amount, unit}], steps:[{step_no, content}]}
   · 수정 = PUT /recipe/update/{id} (승인 대기 → 승인/수정/거절)
   · 삭제 = DELETE /recipe/delete/{id} (확인창 후 자동 승인)
   · 재료 보유 여부 = 레시피 재료 이름 ↔ 보관 중인 재료 이름 (DB 설계상 name으로 매칭)
   ========================================================= */
(function ($, App, API) {
  'use strict';

  var KIND = 'recipe';
  var items = {};
  var syncing = false, booting = false, adding = false, newIds = [];
  var SYNC_REQ = '저장된 레시피를 모두 id, 이름과 함께 빠짐없이 목록으로 알려줘';

  function list() { return App.Store.ids(KIND).map(function (id) { return items[id]; }).filter(Boolean); }
  function loading() { return (syncing || booting) && !list().length; }

  /* ---------- 냉장고 재료와 비교 ---------- */
  function storedNames() {
    return (App.Ingredient ? App.Ingredient.all() : []).filter(function (it) { return it.status === 'stored'; }).map(function (it) { return it.name; });
  }
  function has(name, names) {
    return names.some(function (n) { return n === name || n.indexOf(name) > -1 || name.indexOf(n) > -1; });
  }
  function amountText(i) {
    var a = App.fmtAmount(i.amount);
    return a != null ? a + (i.unit || '') : (i.unit || '적당량');
  }

  /* ---------- 목록 ---------- */
  function cardHtml(rc, i, names) {
    var ings = rc.ingredients || [], steps = rc.steps || [];
    var have = ings.filter(function (g) { return has(g.name, names); }).length;
    var all = ings.length && have === ings.length;
    return '<button class="rc-card' + (newIds.indexOf(rc.id) > -1 ? ' is-new' : '') + '" style="--i:' + Math.min(i, 16) + '" data-open-recipe="' + rc.id + '">' +
      '<span class="rc-top"><span class="rc-ic">' + App.icon('pot') + '</span>' +
        '<span class="rc-have' + (all ? ' is-all' : '') + '">' + (ings.length ? '재료 ' + have + '/' + ings.length + ' 보유' : '재료 정보 없음') + '</span></span>' +
      '<span class="rc-name">' + App.esc(rc.name) + '</span>' +
      '<span class="rc-ings">' + ings.slice(0, 6).map(function (g) {
        return '<i class="' + (has(g.name, names) ? 'is-have' : '') + '">' + App.esc(g.name) + '</i>';
      }).join('') + (ings.length > 6 ? '<i class="is-more">+' + (ings.length - 6) + '</i>' : '') + '</span>' +
      '<span class="rc-meta">' + App.icon('list') + steps.length + '단계</span></button>';
  }

  function render() {
    var $grid = $('#recipeGrid');
    if (!$grid.length) return;
    var all = list(), names = storedNames();
    $('#recipeHeadNote').html(all.length ? '레시피 <b class="num">' + all.length + '</b>개' : (loading() ? '레시피를 불러오는 중이에요' : ''));
    if (loading()) {
      $grid.html(new Array(4).join('<div class="rc-card skeleton"></div>'));
      return;
    }
    if (!all.length) {
      $grid.html('<div class="empty-state is-compact"><div class="es-copy"><span class="es-ic">' + App.icon('pot') + '</span><h3>아직 레시피가 없어요</h3>' +
        '<p>위 입력창에 만들고 싶은 요리를 적거나, 저장해 둔 레시피를 불러와 보세요.</p>' +
        '<div class="row"><button class="btn btn-line sm" data-recipe-sync>' + App.icon('refresh') + '레시피 불러오기</button></div></div></div>');
      return;
    }
    $grid.html(all.map(function (rc, i) { return cardHtml(rc, i, names); }).join(''));
    newIds = [];
  }

  /* ---------- 데이터 ---------- */
  function fetchOne(id) { return API.recipe.get(id).then(function (r) { items[id] = r.data; return r.data; }); }

  function trackIds(ids) {
    var found = [], added = 0;
    return Promise.all(ids.map(function (id) {
      return fetchOne(id).then(function (rc) { found.push(rc); if (App.Store.add(KIND, id)) { added++; newIds.push(id); } })
        .catch(function (err) { if (err.kind === 'notfound') App.Store.remove(KIND, id); });
    })).then(function () { render(); return { items: found, added: added }; });
  }

  function reload() {
    return Promise.all(App.Store.ids(KIND).map(function (id) {
      return fetchOne(id).catch(function (err) { if (err.kind === 'notfound') { delete items[id]; App.Store.remove(KIND, id); } });
    })).then(function () { booting = false; render(); });
  }

  function sync() {
    if (syncing) return Promise.resolve();
    syncing = true;
    var $btn = $('[data-recipe-sync]').prop('disabled', true).addClass('is-loading');
    render(); App.busy(true);
    return API.recipe.search(SYNC_REQ)
      .then(function (res) {
        var ids = App.extractIds(res.text);
        if (!ids.length) { App.toast(/없/.test(res.text) ? '저장된 레시피가 없어요' : '불러올 레시피를 찾지 못했어요'); return; }
        return trackIds(ids).then(function (r) { App.toast(r.added ? '레시피 ' + r.added + '개를 불러왔어요' : '레시피가 최신 상태예요', 'success'); });
      })
      .catch(function (err) { App.toast(err.message, 'error'); })
      .then(function () { syncing = false; App.busy(false); $('[data-recipe-sync]').prop('disabled', false).removeClass('is-loading'); render(); });
  }

  /* ---------- 만들기 : POST /recipe ---------- */
  function create(text) {
    if (adding) return;
    adding = true;
    var $box = $('#recipeAddResult').prop('hidden', false), $form = $('#recipeAddForm').addClass('is-sending');
    $form.find('button, input').prop('disabled', true);
    $box.html('<div class="ar-head">' + App.bot('thinking') + '<span>레시피를 만들고 있어요</span></div><div class="bubble is-pending"><span class="typing"><span class="typing-dots"><i></i><i></i><i></i></span><span class="typing-text">냉장고 재료를 확인하고 조리 순서를 정리하는 중이에요</span></span></div>');
    App.busy(true);
    API.recipe.create(text)
      .then(function (res) {
        $box.html('<div class="ar-head">' + App.bot('happy') + '<span>레시피 · ' + (res.elapsed / 1000).toFixed(1) + '초</span><button type="button" class="icon-btn" data-close-recipe-add aria-label="닫기">' + App.icon('x') + '</button></div>' +
          '<div class="bubble">' + App.formatText(res.text || '처리가 끝났어요.') + '</div>');
        App.typeIn($box.find('.bubble')[0]);
        $('#recipeAddInput').val('');
        var ids = App.extractIds(res.text);
        return (ids.length ? trackIds(ids) : Promise.resolve({ added: 0 })).then(function (r) {
          if (r.added) App.toast('레시피 ' + r.added + '개를 저장했어요', 'success');
        });
      })
      .catch(function (err) {
        $box.html('<div class="ar-head">' + App.bot('sad') + '<span>레시피</span><button type="button" class="icon-btn" data-close-recipe-add aria-label="닫기">' + App.icon('x') + '</button></div>' +
          '<div class="bubble is-error"><p class="err-title">레시피를 만들지 못했어요</p><p>' + App.esc(err.message) + '</p></div>');
      })
      .then(function () { adding = false; App.busy(false); $form.removeClass('is-sending').find('button, input').prop('disabled', false); });
  }

  /* ---------- 상세 ---------- */
  function bodyHtml(rc) {
    var names = storedNames(), ings = rc.ingredients || [];
    var steps = (rc.steps || []).slice().sort(function (a, b) { return a.step_no - b.step_no; });
    var have = ings.filter(function (g) { return has(g.name, names); }).length;
    return '<div class="rd-head"><span class="rc-ic">' + App.icon('pot') + '</span><div><p class="eyebrow">Recipe</p><h3>' + App.esc(rc.name) + '</h3>' +
        '<p class="rd-sub">재료 ' + ings.length + '가지 · ' + steps.length + '단계 · 냉장고에 ' + have + '가지 있어요</p></div></div>' +
      '<div class="rd-body"><section class="rd-ings"><p class="section-title">재료</p><ul>' + ings.map(function (g) {
          var h = has(g.name, names);
          return '<li class="' + (h ? 'is-have' : '') + '"><span class="rd-dot"></span><b>' + App.esc(g.name) + '</b><span class="rd-amt num">' + App.esc(amountText(g)) + '</span>' +
            '<span class="rd-tag">' + (h ? '보유' : '없음') + '</span></li>';
        }).join('') + '</ul></section>' +
        '<section class="rd-steps"><p class="section-title">조리 순서</p><ol>' + steps.map(function (st) {
          return '<li><span class="rd-no num">' + st.step_no + '</span><p>' + App.esc(st.content) + '</p></li>';
        }).join('') + '</ol></section></div>';
  }

  function detailHtml(rc) {
    return '<div class="rd" data-recipe-detail>' + bodyHtml(rc) +
      '<div class="rd-actions"><div class="panel"><p class="section-title">레시피 고치기</p>' +
        '<form class="inline-form" id="recipeUpdateForm"><input type="text" placeholder="예) 양파를 2개로 바꾸고 마지막에 참기름 넣는 단계 추가해줘" aria-label="레시피 수정 요청"><button class="btn btn-primary sm" type="submit">요청</button></form>' +
        '<div class="action-result" id="recipeActionResult"></div>' +
        '<div class="danger-row"><span>필요 없는 레시피라면 삭제할 수 있어요.</span><button class="btn btn-danger-ghost sm" data-delete-recipe>' + App.icon('trash') + '삭제</button></div></div></div></div>';
  }

  function showDetail(rc) {
    var $b = App.openModal(detailHtml(rc), { flush: true });

    function runUpdate(req) {
      var $r = $b.find('#recipeActionResult'), $ctl = $b.find('.panel button, .panel input');
      $ctl.prop('disabled', true);
      $r.html('<div class="bubble is-pending"><span class="typing"><span class="typing-dots"><i></i><i></i><i></i></span><span class="typing-text">레시피를 고치고 있어요</span></span></div>');
      App.busy(true);
      API.recipe.update(rc.id, req)
        .then(function (res) {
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
          return fetchOne(rc.id).then(function (fresh) {
            rc = fresh; newIds.push(rc.id); render();
            $b.find('.rd-head, .rd-body').remove();
            $b.find('[data-recipe-detail]').prepend(bodyHtml(fresh));
            App.hydrate($b);
          });
        })
        .catch(function (err) { $r.html('<div class="bubble is-error"><p>' + App.esc(err.message) + '</p></div>'); })
        .then(function () { App.busy(false); $ctl.prop('disabled', false); });
    }
    $b.find('#recipeUpdateForm').on('submit', function (e) { e.preventDefault(); var v = $.trim($(this).find('input').val()); if (v) runUpdate(v); });
    $b.find('[data-delete-recipe]').on('click', function () {
      App.confirm({ icon: 'trash', title: '\'' + rc.name + '\' 레시피를 삭제할까요?', desc: '삭제한 레시피는 되돌릴 수 없어요.', ok: '삭제', danger: true })
        .then(function (ok) {
          if (ok === false) return showDetail(rc);
          if (!ok) return;
          App.busy(true);
          return App.removeConfirmed('recipe', rc.id)
            .then(function () { App.toast('\'' + rc.name + '\' 레시피를 삭제했어요', 'success'); delete items[rc.id]; App.Store.remove(KIND, rc.id); render(); })
            .catch(function (err) { App.toast(err.message, 'error'); })
            .then(function () { App.busy(false); });
        });
    });
  }

  function open(id) {
    App.busy(true);
    return API.recipe.get(id)
      .then(function (r) { items[id] = r.data; App.Store.add(KIND, id); render(); showDetail(r.data); })
      .catch(function (err) {
        if (err.kind === 'notfound') { App.Store.remove(KIND, id); delete items[id]; render(); App.toast('이미 삭제된 레시피예요', 'error'); }
        else App.toast(err.message, 'error');
      })
      .then(function () { App.busy(false); });
  }

  $(function () {
    $(document)
      .on('click', '[data-open-recipe]', function () { open(Number($(this).data('open-recipe'))); })
      .on('click', '[data-recipe-sync]', sync)
      .on('click', '[data-recipe-hint]', function () { $('#recipeAddInput').val($(this).data('recipe-hint')).trigger('focus'); })
      .on('click', '[data-close-recipe-add]', function () { $('#recipeAddResult').prop('hidden', true).empty(); })
      .on('fridge:changed', function () { render(); });   // 냉장고 재료가 바뀌면 '보유' 표시를 다시 계산
    $('#recipeAddForm').on('submit', function (e) { e.preventDefault(); var v = $.trim($('#recipeAddInput').val()); if (v) create(v); else $('#recipeAddInput').trigger('focus'); });
    booting = App.Store.ids(KIND).length > 0;
    render();
    reload();
  });

  App.Recipe = { list: list, open: open, trackIds: trackIds, reload: reload, sync: sync };
})(jQuery, window.App, window.FridgeAPI);
