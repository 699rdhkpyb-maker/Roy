/* 兜兜仙山 · 精益求精：晨光/月色主题、趣味签文、摸鱼进度、心愿树洞回音 */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- 4. 晨光 / 月色主题切换 ---------- */
  function initTheme() {
    if (LS.get('douxiu_theme_night', false)) document.body.classList.add('theme-night');
    const quick = $('.hub-quick');
    if (!quick || quick.dataset.themeBtn) return;
    quick.dataset.themeBtn = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hub-quick-btn theme-btn';
    function label() { btn.textContent = document.body.classList.contains('theme-night') ? '☀ 切回晨光' : '☾ 换成月色'; }
    label();
    btn.addEventListener('click', () => {
      const night = document.body.classList.toggle('theme-night');
      LS.set('douxiu_theme_night', night);
      label();
      toast(night ? '月色上山了，山风也小声了些' : '天亮啦，仙山换回晨光');
    });
    quick.appendChild(btn);
  }
  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 3200);
  }

  /* ---------- 8. 求签：白话解读 + 趣味标签 ---------- */
  const FUN_TAGS = ['今日好运浓度 87%', '摸鱼指数满格', '宜发呆，忌加班', '山风认为你可以', '灵童看了都说稳', '适合给朋友发一句加油'];
  const PLAIN = [
    '翻译成人话：别急，好事正在排队，你先喝口水。',
    '翻译成人话：运气够用，剩下的交给你自己那点小勇敢。',
    '翻译成人话：今天不用赢很大，稳稳的就很不错。',
    '翻译成人话：烦恼先放这儿，出去的时候记得空手回来。',
    '翻译成人话：你想的那件事，可以慢慢来，山不等人但也不催人。'
  ];
  function initFortuneFun() {
    const box = $('#fortuneOverlay');
    if (!box || box.dataset.fun) return;
    box.dataset.fun = '1';
    let wasHidden = true;
    const render = () => {
      if (box.hidden) { wasHidden = true; return; }
      if (!wasHidden) return;
      wasHidden = false;
      const meaning = $('#fortuneMeaning');
      if (!meaning || meaning.parentNode.querySelector('.fortune-fun')) return;
      const wrap = document.createElement('div');
      wrap.className = 'fortune-fun';
      const tag = FUN_TAGS[Math.floor(Math.random() * FUN_TAGS.length)];
      const plain = PLAIN[Math.floor(Math.random() * PLAIN.length)];
      wrap.innerHTML = '<span class="fortune-fun-tag">' + tag + '</span><p class="fortune-fun-plain">' + plain + '</p>';
      meaning.parentNode.insertBefore(wrap, meaning.nextSibling);
    };
    new MutationObserver(render).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(render, 300);
  }

  /* ---------- 9. 静坐：摸鱼进度条 + 呼吸提示 ---------- */
  function initMedProgress() {
    const body = document.querySelector('.timer-body');
    const disp = $('#timerDisplay');
    if (!body || !disp || body.dataset.med) return;
    body.dataset.med = '1';
    const bar = document.createElement('div');
    bar.className = 'med-progress';
    bar.innerHTML = '<i></i>';
    const fill = bar.querySelector('i');
    const hint = document.createElement('p');
    hint.className = 'med-fun-hint';
    hint.textContent = '山中摸鱼进度 · 0% 达标';
    body.appendChild(bar);
    body.appendChild(hint);
    let total = 300;
    const active = $('#timerOptions .active');
    if (active && active.dataset.min) total = parseInt(active.dataset.min, 10) * 60;
    let done = false;
    const update = () => {
      const text = (disp.textContent || '').trim();
      const m = /^(\d{1,2}):(\d{2})$/.exec(text);
      let pct = 0;
      if (m) {
        const left = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
        pct = Math.max(0, Math.min(100, Math.round((1 - left / total) * 100)));
        if (pct >= 100 && !done) { done = true; toast('摸鱼达标！山中认证你今天松弛感拉满'); }
      }
      fill.style.width = pct + '%';
      hint.textContent = pct >= 100 ? '今日已放松达标，可安心收工' : '山中摸鱼进度 · ' + pct + '% 达标';
    };
    new MutationObserver(update).observe(disp, { childList: true, characterData: true, subtree: true });
    const obs = new MutationObserver(() => {
      const active2 = $('#timerOptions .active');
      if (active2 && active2.dataset.min) { total = parseInt(active2.dataset.min, 10) * 60; done = false; update(); }
    });
    const opts = $('#timerOptions');
    if (opts) obs.observe(opts, { attributes: true, subtree: true, attributeFilter: ['class'] });
    update();
  }

  /* ---------- 10. 心愿树洞回音 ---------- */
  const ECHOES = [
    '山风回音：这条心愿我收下了，先替你存着，别急。',
    '小灵童探头：收到！已经放进心愿篮，附赠一枚今日好心情。',
    '树洞说：写下来的心愿就成真了一半，另一半交给你慢慢走。',
    '香炉冒了个泡：心愿已上墙，烦恼请出门左转丢进云海。'
  ];
  function initWishEcho() {
    const card = $('#wishCard');
    if (!card || card.dataset.echo) return;
    card.dataset.echo = '1';
    const box = document.createElement('div');
    box.className = 'echo-list';
    box.innerHTML = '<button type="button" class="echo-chip" data-echo="0">求句安慰</button>'
      + '<button type="button" class="echo-chip" data-echo="1">求句夸奖</button>'
      + '<button type="button" class="echo-chip" data-echo="2">来点段子</button>';
    const form = card.querySelector('.wish-form');
    if (!form) return;
    form.insertBefore(box, form.querySelector('button'));
    card.addEventListener('click', (e) => {
      const chip = e.target.closest('.echo-chip');
      if (!chip) return;
      e.preventDefault(); e.stopPropagation();
      const old = card.querySelector('.wish-echo');
      if (old) old.remove();
      const p = document.createElement('p');
      p.className = 'wish-echo';
      const n = parseInt(chip.dataset.echo, 10);
      const text = n === 1
        ? '小灵童竖大拇指：能把心愿写出来的人，已经比大多数人勇敢了。'
        : n === 2
          ? '香炉冷笑话：为什么心愿墙不生气？因为它把什么都往心里放。'
          : ECHOES[Math.floor(Math.random() * ECHOES.length)];
      p.textContent = text;
      box.parentNode.insertBefore(p, box.nextSibling);
    });
    const list = $('#wishList');
    if (list) list.addEventListener('click', (e) => {
      if (!e.target.closest('.wish-heart')) return;
      setTimeout(() => toast(ECHOES[Math.floor(Math.random() * ECHOES.length)]), 30);
    }, true);
  }

  /* ---------- 启动 ---------- */
  const boot = () => { initTheme(); initFortuneFun(); initMedProgress(); initWishEcho(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
