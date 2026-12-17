/* MonoPulse — 공통 스크립트 */
(function () {
  const header = document.querySelector('.header');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 언어 전환 (KO / EN)
  // 번역은 각 HTML 요소에 직접 적습니다.
  //   data-en="..."            → 영어일 때 요소 안의 내용을 이 값으로 바꿈 (<br>, <strong> 사용 가능)
  //   data-en-alt / -title / -aria-label / -content / -placeholder → 해당 속성을 영어로 바꿈
  // 선택한 언어는 브라우저에 저장되어 다른 페이지로 이동해도 유지됩니다. 주소 끝에 ?lang=en 을 붙여도 영어로 열립니다.
  const ATTRS = ['alt', 'title', 'aria-label', 'content', 'placeholder'];
  const koText = new WeakMap(), koAttr = new WeakMap();
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const setLang = (lang) => {
    const en = lang === 'en';
    document.documentElement.lang = en ? 'en' : 'ko';
    document.querySelectorAll('[data-en]').forEach((el) => {
      if (!koText.has(el)) koText.set(el, el.innerHTML);
      el.innerHTML = en ? el.dataset.en : koText.get(el);
    });
    ATTRS.forEach((a) => {
      document.querySelectorAll(`[data-en-${a}]`).forEach((el) => {
        if (!koAttr.has(el)) koAttr.set(el, {});
        const saved = koAttr.get(el);
        if (!(a in saved)) saved[a] = el.getAttribute(a);
        el.setAttribute(a, en ? el.getAttribute(`data-en-${a}`) : saved[a]);
      });
    });
    document.querySelectorAll('.lang-switch button').forEach((b) => {
      const on = b.dataset.lang === (en ? 'en' : 'ko');
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on);
    });
    store.set('lang', en ? 'en' : 'ko');
  };
  const nav = header && header.querySelector('nav');
  if (nav) {
    const sw = document.createElement('div');
    sw.className = 'lang-switch';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', 'Language');
    sw.innerHTML = '<button type="button" data-lang="ko" lang="ko">KO</button><span aria-hidden="true">/</span><button type="button" data-lang="en" lang="en">EN</button>';
    nav.after(sw);
    sw.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) setLang(b.dataset.lang);
    });
  }
  const urlLang = new URLSearchParams(location.search).get('lang');
  setLang(urlLang === 'en' || urlLang === 'ko' ? urlLang : store.get('lang') || 'ko');

  // 헤더: 스크롤하면 흰 배경으로 전환
  const onScroll = () => {
    const y = window.scrollY;
    header && header.classList.toggle('is-solid', y > 40);
    const top = document.querySelector('.to-top');
    top && top.classList.toggle('show', y > 600);
    if (!reduce) {
      document.querySelectorAll('.band-bg').forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        el.style.transform = `translate3d(0, ${(r.top + r.height / 2 - innerHeight / 2) * -0.18}px, 0)`;
      });
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 모바일 메뉴
  const toggle = document.querySelector('.nav-toggle');
  toggle && toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.gnb a').forEach((a) =>
    a.addEventListener('click', () => document.body.classList.remove('nav-open'))
  );

  // 스크롤 등장 애니메이션 + 숫자 카운트
  const countUp = (el) => {
    const end = parseFloat(el.dataset.count);
    const dec = (el.dataset.count.split('.')[1] || '').length;
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const v = end * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('[data-count]').forEach((n) => (reduce ? null : countUp(n)));
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  // 맨 위로
  const top = document.querySelector('.to-top');
  top && top.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  // Application Notes 필터
  const filter = document.querySelector('.an-filter');
  if (filter) {
    filter.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      filter.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      const f = b.dataset.filter;
      document.querySelectorAll('.an-item').forEach((it) => {
        it.style.display = f === 'all' || it.dataset.type === f ? '' : 'none';
      });
    });
  }

  // 문의 양식: FormSubmit(https://formsubmit.co)으로 아래 주소에 메일 전송
  //   받는 주소를 바꾸면 그 주소로 처음 온 활성화 메일의 버튼을 한 번 눌러야 함
  const FORM_TO = 'ysbae@monopulse.co.kr';
  const form = document.querySelector('#contactForm');
  if (form) {
    const TYPES = { quote: '제품 견적', tech: '기술 문의', demo: '데모 요청', etc: '기타' };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (form.querySelector('[name=_honey]').value) return;   // 스팸 봇
      const btn = form.querySelector('button[type=submit]');
      const en = document.documentElement.lang === 'en';
      const v = (n) => (form.elements[n] && form.elements[n].value || '').trim();
      const type = TYPES[v('type')] || v('type');
      const data = {
        '문의 유형': type, '이름': v('name'), '소속': v('organization'),
        '이메일': v('email'), '전화번호': v('phone'), '관심 제품': v('product'),
        '제목': v('subject'), '내용': v('message'),
        email: v('email'),
        _subject: `[홈페이지 문의/${type}] ${v('subject')}`,
        _template: 'table'
      };
      btn.disabled = true;
      try {
        const res = await fetch('https://formsubmit.co/ajax/' + FORM_TO, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || String(out.success) === 'false') throw new Error(out.message || res.status);
        form.closest('.form').classList.add('sent');
      } catch (err) {
        alert(en
          ? 'Sorry, your inquiry could not be sent. Please email us at ' + FORM_TO + '.'
          : '문의 전송에 실패했습니다. ' + FORM_TO + ' 로 메일 주시면 확인하겠습니다.');
      } finally {
        btn.disabled = false;
      }
    });
  }
})();
