(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 다른 페이지에서 #앵커로 들어온 경우 : 이미지·공통 헤더가 다 그려진 뒤 대상 위치로 이동 (scroll-margin-top 으로 헤더 높이만큼 띄움) */
  function scrollToOnLoad(target) {
    function go() {
      target.scrollIntoView({ behavior: "auto", block: "start" });
    }

    if (document.readyState === "complete") {
      go();
    } else {
      window.addEventListener("load", go, { once: true });
    }
  }

  /* sub.js 위치(js/) 기준 프로젝트 루트 → 페이지 깊이와 상관없이 이미지 경로 계산 */
  const ROOT_URL = document.currentScript
    ? new URL("../", document.currentScript.src)
    : new URL("../../", window.location.href);


  /* =========================================================
     회사개요 : 인증 로고 무한 흐름
     - 화면 너비보다 길어지도록 로고 묶음을 반복한 뒤, 그 전체를 한 번 더 복제해
       -50% 이동 시 끊김 없이 반복 (넓은 모니터에서도 빈 구간 없음)
     - 반복한 묶음 수만큼 재생 시간을 늘려 흐르는 속도는 그대로 유지
  ========================================================= */

  function initCertMarquee() {
    const track = document.querySelector(".ov-cert__track");

    if (!track || reduceMotion) {
      return;
    }

    const items = Array.from(track.children);
    const setWidth = track.scrollWidth;
    const repeat = Math.max(1, Math.ceil(Math.max(window.innerWidth, window.screen.width) / setWidth));

    function appendClones() {
      items.forEach(function (item) {
        const clone = item.cloneNode(true);

        clone.setAttribute("aria-hidden", "true");
        clone.querySelectorAll("img").forEach(function (img) {
          img.alt = "";
        });
        track.appendChild(clone);
      });
    }

    for (let i = 0; i < repeat * 2 - 1; i++) {
      appendClones();
    }

    track.style.animationDuration = 40 * repeat + "s";
  }


  /* =========================================================
     회사개요 : 기업 정체성
     - 스테이지를 스크롤하는 동안 화면(sticky)이 고정된 채
       1. 사진 4장이 아래에서 순서대로 제자리로 모임
       2. 슬로건이 왼쪽부터 채워짐
     - 소개 문구(체크 목록)는 애니메이션 없이 스테이지 아래에 고정
     - 시작 : 섹션 상단이 화면 85% 지점에 닿을 때부터 → 페이지 진입 시 첫 사진만 살짝 올라온 상태
  ========================================================= */

  function initIdentity() {
    const section = document.querySelector(".ov-identity");

    if (!section) {
      return;
    }

    if (reduceMotion || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      section.classList.add("is-static");
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const q = gsap.utils.selector(section);
    const stage = q(".ov-identity__stage")[0];
    const wrap = q(".ov-identity__wrap")[0];
    const from = { y: "80vh", opacity: 0 };
    const to = { y: 0, opacity: 1, duration: 1.2 };

    /* 종료 : 고정이 풀리는 지점 (스테이지 하단 = 고정 화면 하단) */
    function endScroll() {
      const stageTop = stage.getBoundingClientRect().top + window.scrollY;
      const stickyTop = parseFloat(getComputedStyle(wrap).top) || 0;

      return stageTop + stage.offsetHeight - stickyTop - wrap.offsetHeight;
    }

    gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: "top 85%",
        end: endScroll,
        scrub: .5,
        invalidateOnRefresh: true
      }
    })
      .fromTo(q(".ov-identity__photo--01"), from, to)
      .fromTo(q(".ov-identity__photo--03"), from, to, ">-0.6")
      .fromTo(q(".ov-identity__photo--02"), from, to, ">-0.8")
      .fromTo(q(".ov-identity__photo--04"), from, to, ">-1")
      .fromTo(q(".ov-identity__en"), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .6 }, .6)
      .fromTo(q(".ov-identity__fill"), { backgroundPositionX: "100%" }, { backgroundPositionX: "0%", duration: 2 }, .6)
      .to({}, { duration: .4 });

    /* 헤더·푸터 include 로 문서 높이가 바뀌면 트리거 위치 재계산 */
    if (window.ResizeObserver) {
      let timer;

      new ResizeObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          ScrollTrigger.refresh();
        }, 100);
      }).observe(document.body);
    }
  }


  /* =========================================================
     비전 : 미션 카드
     - 스크롤하는 만큼 카드가 아래에서 하나씩 스르륵 떠오름 (위로 스크롤 시 되감김)
  ========================================================= */

  function initMission() {
    const items = document.querySelectorAll(".mission__item");

    if (!items.length || reduceMotion || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    /* PC·태블릿 : 가로 3열 → 미션 영역 전체 스크롤 구간에서 차례로 */
    mm.add("(min-width: 769px)", function () {
      gsap.fromTo(items, { y: 100, opacity: 0 }, {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: "sine.out",
        stagger: .6,
        scrollTrigger: {
          trigger: ".mission",
          start: "top 100%",
          end: "bottom 45%",
          scrub: 2
        }
      });
    });

    /* 모바일 : 세로로 쌓이므로 카드마다 자기 위치에서 떠오름 */
    mm.add("(max-width: 768px)", function () {
      items.forEach(function (item) {
        gsap.fromTo(item, { y: 60, opacity: 0 }, {
          y: 0,
          opacity: 1,
          ease: "sine.out",
          scrollTrigger: {
            trigger: item,
            start: "top 100%",
            end: "top 55%",
            scrub: 2
          }
        });
      });
    });
  }


  /* =========================================================
     FAQ : 아코디언 (하나만 펼침)
  ========================================================= */

  function initAccordion() {
    document.querySelectorAll("[data-accordion]").forEach(function (list) {
      const items = list.querySelectorAll(".faq__item");

      /* 답변 : 높이·안쪽 여백·위 간격을 0 ↔ 원래 값으로 0.5초 슬라이드 (열기·닫기 모두) */
      function slide(panel, open) {
        if (panel.slideAnim) {
          panel.slideAnim.cancel();
        }

        if (open) {
          panel.hidden = false;
        }

        if (reduceMotion || !panel.animate) {
          panel.hidden = !open;
          return;
        }

        const style = getComputedStyle(panel);
        const full = {
          height: panel.offsetHeight + "px",
          paddingTop: style.paddingTop,
          paddingBottom: style.paddingBottom,
          marginTop: style.marginTop
        };
        const zero = { height: "0px", paddingTop: "0px", paddingBottom: "0px", marginTop: "0px" };

        panel.style.overflow = "hidden";
        panel.slideAnim = panel.animate(open ? [zero, full] : [full, zero], {
          duration: 500,
          easing: "ease-in-out"
        });
        panel.slideAnim.onfinish = function () {
          panel.style.overflow = "";
          panel.hidden = !open;
          panel.slideAnim = null;
        };
      }

      function setOpen(item, open) {
        const button = item.querySelector(".faq__q");
        const panel = document.getElementById(button.getAttribute("aria-controls"));

        if (item.classList.contains("is-open") === open) {
          return;
        }

        item.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
        slide(panel, open);
      }

      items.forEach(function (item) {
        item.querySelector(".faq__q").addEventListener("click", function () {
          const willOpen = !item.classList.contains("is-open");

          items.forEach(function (other) {
            setOpen(other, other === item && willOpen);
          });
        });
      });
    });
  }


  /* =========================================================
     FAQ : 섹션 등장
     - 섹션 상단이 화면 위에서 700px 지점(화면이 더 작으면 화면 하단)에 닿으면 .is-on
     - 다시 그 위로 올라가면 해제 → 내려올 때마다 재생
  ========================================================= */

  /* =========================================================
     원료 상세 : 기술 자료 아코디언 ([data-spec-acc])
     - 제목 줄 버튼으로 열고 닫음, 규격 표는 높이를 0 ↔ 원래 높이로 0.45초 슬라이드
  ========================================================= */

  function initSpecAccordion() {
    document.querySelectorAll("[data-spec-acc]").forEach(function (item) {
      const toggle = item.querySelector(".pd-spec__toggle");
      const body = item.querySelector(".pd-spec__body");

      if (!toggle || !body) {
        return;
      }

      /* 제목 줄 어디를 눌러도(화살표 아이콘 포함) 열고 닫힘 — PDF 다운로드 링크는 제외 */
      item.querySelector(".pd-spec__head").addEventListener("click", function (event) {
        if (event.target.closest("a, .pd-spec__toggle")) {
          return;
        }

        toggle.click();
      });

      toggle.addEventListener("click", function () {
        const open = !item.classList.contains("is-open");

        if (body.slideAnim) {
          body.slideAnim.cancel();
        }

        item.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));

        if (open) {
          body.hidden = false;
        }

        if (reduceMotion || !body.animate) {
          body.hidden = !open;
          return;
        }

        const style = getComputedStyle(body);
        const full = { height: body.offsetHeight + "px", paddingTop: style.paddingTop, opacity: 1 };
        const zero = { height: "0px", paddingTop: "0px", opacity: 0 };

        body.style.overflow = "hidden";
        body.slideAnim = body.animate(open ? [zero, full] : [full, zero], {
          duration: 450,
          easing: "ease-in-out"
        });
        body.slideAnim.onfinish = function () {
          body.style.overflow = "";
          body.hidden = !open;
          body.slideAnim = null;
        };
      });
    });
  }


  function initFaqMotion() {
    const section = document.querySelector(".faq");

    if (!section || reduceMotion) {
      return;
    }

    document.documentElement.classList.add("js-faq-motion");

    function update() {
      const start = Math.min(700, window.innerHeight);

      section.classList.toggle("is-on", section.getBoundingClientRect().top < start);
    }

    /* 첫 화면에서도 처음 위치 → 떠오르는 동작이 보이도록 한 프레임 뒤 판단 */
    requestAnimationFrame(function () {
      requestAnimationFrame(update);
    });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }


  /* =========================================================
     프로모션 · 특허·인증·수상 : 썸네일을 불러오지 못하면 대체 이미지
     - 썸네일 없는 게시물과 같은 모양 ({카드}__img--empty + 로고)
  ========================================================= */

  function initPromoFallback() {
    /* 로고도 두 가지 버전 : <picture> 의 source 는 WebP, img 는 PNG */
    const logoWebp = new URL("img/common/logo.webp", ROOT_URL).href;
    const logoPng = new URL("img/common/logo.png", ROOT_URL).href;

    function toEmpty(img) {
      const picture = img.parentElement.tagName === "PICTURE" ? img.parentElement : null;
      const box = picture ? picture.parentElement : img.parentElement;
      const block = box.classList[0].replace(/__img$/, "");

      box.classList.add(block + "__img--empty");
      img.classList.add(block + "__logo");

      if (picture) {
        picture.querySelectorAll("source").forEach(function (source) {
          source.srcset = logoWebp;
        });
      }

      img.src = logoPng;
    }

    document.querySelectorAll(
      ".promo-card__img:not(.promo-card__img--empty) img, .award-card__img:not(.award-card__img--empty) img"
    ).forEach(function (img) {
      if (!img.getAttribute("src")) {
        toEmpty(img);
        return;
      }

      /* defer 실행 전에 이미 실패한 경우 (complete + 크기 0) 도 처리 */
      if (img.complete && !img.naturalWidth) {
        toEmpty(img);
        return;
      }

      img.addEventListener("error", function () {
        toEmpty(img);
      }, { once: true });
    });
  }


  /* =========================================================
     연혁 : 스크롤에 따라 제목 글자 채우기
     - 줄 단위로 순서대로 채워짐 (--fill : 0% ~ 100%)
  ========================================================= */

  function initFillText() {
    const title = document.querySelector("[data-fill-text]");

    if (!title) {
      return;
    }

    const lines = Array.from(title.children);

    if (reduceMotion) {
      return;
    }

    function update() {
      const rect = title.getBoundingClientRect();
      const vh = window.innerHeight;

      /* 제목이 화면 하단 90% 지점 → 40% 지점까지 이동하는 동안 0 → 1 */
      const start = vh * .9;
      const end = vh * .4;
      const progress = Math.min(Math.max((start - rect.top) / (start - end), 0), 1);
      const total = progress * lines.length;

      lines.forEach(function (line, index) {
        const fill = Math.min(Math.max(total - index, 0), 1) * 100;

        line.style.setProperty("--fill", fill.toFixed(1) + "%");
      });
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }


  /* =========================================================
     연혁 : 스크롤 위치의 항목에 타임라인 점(.is-active) 표시
     - 화면 가운데 기준선을 지난 마지막 항목이 현재 항목 (아직 안 지났으면 첫 항목)
  ========================================================= */

  function initHistoryTimeline() {
    const list = document.querySelector(".history__list");

    if (!list) {
      return;
    }

    const items = Array.from(list.querySelectorAll(".history__timeline li"));
    let current = null;
    let ticking = false;

    if (!items.length) {
      return;
    }

    function update() {
      const line = window.innerHeight * .5;
      let active = items[0];

      items.forEach(function (item) {
        if (item.getBoundingClientRect().top <= line) {
          active = item;
        }
      });

      if (active !== current) {
        if (current) {
          current.classList.remove("is-active");
        }

        active.classList.add("is-active");
        current = active;
      }

      ticking = false;
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    list.classList.add("is-tracking");
    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
  }


  /* =========================================================
     오시는 길 : 공장 탭 (role="tab")
     - 클릭 / 좌우 방향키 / Home·End
  ========================================================= */

  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
      const tabs = Array.from(wrap.querySelectorAll('[role="tab"]'));

      function select(tab, focus) {
        tabs.forEach(function (item) {
          const selected = item === tab;
          const panel = document.getElementById(item.getAttribute("aria-controls"));

          item.classList.toggle("is-active", selected);
          item.setAttribute("aria-selected", String(selected));
          item.tabIndex = selected ? 0 : -1;

          if (panel) {
            panel.hidden = !selected;
          }
        });

        if (focus) {
          tab.focus();
        }
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () {
          select(tab, false);
        });

        tab.addEventListener("keydown", function (event) {
          let next = null;

          if (event.key === "ArrowRight") {
            next = tabs[(index + 1) % tabs.length];
          } else if (event.key === "ArrowLeft") {
            next = tabs[(index - 1 + tabs.length) % tabs.length];
          } else if (event.key === "Home") {
            next = tabs[0];
          } else if (event.key === "End") {
            next = tabs[tabs.length - 1];
          }

          if (next) {
            event.preventDefault();
            select(next, true);
          }
        });
      });

      /* 주소 ?tab=patent|cert|award 로 들어오면 해당 탭만 활성화 (메인 '특허·인증·수상' 카드)
         - #앵커를 쓰면 브라우저가 탭 위치로 내려가므로 쿼리로 받고, 페이지는 상단부터 보여 줌 */
      const tabKey = new URLSearchParams(window.location.search).get("tab");
      const queryTab = tabKey && tabs.find(function (tab) {
        return tab.id === "tab-" + tabKey;
      });

      if (queryTab) {
        select(queryTab, false);
      }
    });
  }


  /* =========================================================
     특허·인증·수상 : 목록 페이지 나누기 ([data-paged] 안 카드를 data-page-size 개씩)
  ========================================================= */

  function initPaged() {
    document.querySelectorAll("[data-paged]").forEach(function (wrap) {
      const cards = Array.from(wrap.querySelectorAll(".award-card"));
      const pager = wrap.querySelector("[data-pagination]");
      const pageSize = Number(wrap.dataset.pageSize) || cards.length;
      const total = Math.max(1, Math.ceil(cards.length / pageSize));

      if (!pager) {
        return;
      }

      function showPage(page) {
        const current = Math.min(Math.max(1, page), total);

        cards.forEach(function (card, index) {
          card.hidden = index < (current - 1) * pageSize || index >= current * pageSize;
        });

        pager.hidden = total < 2;
        pager.querySelector(".pagination__list").innerHTML = Array.from({ length: total }, function (_, index) {
          const number = index + 1;

          return number === current
            ? '<li><a href="#" class="is-active" aria-current="page" data-page="' + number + '">' + number + "</a></li>"
            : '<li><a href="#" data-page="' + number + '">' + number + "</a></li>";
        }).join("");
        pager.querySelector("[data-page-prev]").dataset.page = String(current - 1);
        pager.querySelector("[data-page-next]").dataset.page = String(current + 1);
      }

      pager.addEventListener("click", function (event) {
        const link = event.target.closest("[data-page]");

        if (!link) {
          return;
        }

        event.preventDefault();
        showPage(Number(link.dataset.page));
        wrap.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      });

      showPage(1);
    });
  }


  /* =========================================================
     원료소개 : 효능별 필터
  ========================================================= */

  function initFilter() {
    const wrap = document.querySelector("[data-filter]");

    if (!wrap) {
      return;
    }

    const buttons = wrap.querySelectorAll("[data-filter-btn]");
    const cards = Array.from(wrap.querySelectorAll("[data-cat]"));
    const list = cards.length ? cards[0].parentElement : null;
    const empty = wrap.querySelector(".ingredient-empty");
    const pager = wrap.querySelector("[data-pagination]");
    const pageSize = Number(wrap.dataset.pageSize) || cards.length;
    const searchForm = wrap.querySelector("[data-search]");
    const searchInput = wrap.querySelector("[data-search-input]");
    const emptyText = empty ? empty.textContent : "";
    let matched = cards;
    let currentCat = "all";
    let currentButton = null;
    let keyword = "";

    /* 검색어 비교용 : 대소문자·공백·하이픈 무시, 조합 중인 낱자(ㄱ, ㅏ 등)는 끝에서 제외 */
    function normalize(text) {
      return String(text || "")
        .normalize("NFC")
        .toLowerCase()
        .replace(/[\s\-_·.]+/g, "")
        .replace(/[ㄱ-ㆎ]+$/, "");
    }

    cards.forEach(function (card) {
      const name = card.querySelector(".ingredient-card__name");

      card.dataset.searchText = normalize((name ? name.textContent : "") + " " + card.dataset.cat + " " + (card.dataset.keywords || ""));
    });

    /* 현재 분류·페이지를 주소(?cat=&page=)에 남기고, 상세 페이지의 '원료 목록으로'가 돌아올 주소로 저장 */
    function saveState(page) {
      const params = new URLSearchParams(window.location.search);

      if (currentCat === "all") {
        params.delete("cat");
      } else {
        params.set("cat", currentCat);
      }

      if (searchInput && searchInput.value.trim()) {
        params.set("q", searchInput.value.trim());
      } else {
        params.delete("q");
      }

      if (page > 1) {
        params.set("page", String(page));
      } else {
        params.delete("page");
      }

      const search = params.toString();

      history.replaceState(null, "", window.location.pathname + (search ? "?" + search : ""));

      try {
        sessionStorage.setItem(LIST_KEY + listFileName(window.location.pathname), window.location.href);
      } catch (error) {
        /* 저장 불가 환경은 무시 */
      }
    }

    /* 페이지 : 걸러진 카드 중 pageSize 개씩 노출, 1페이지뿐이면 페이지 탐색 숨김 */
    function showPage(page) {
      const total = Math.max(1, Math.ceil(matched.length / pageSize));
      const current = Math.min(Math.max(1, page), total);

      saveState(current);

      cards.forEach(function (card) {
        card.hidden = true;
      });
      matched.slice((current - 1) * pageSize, current * pageSize).forEach(function (card) {
        card.hidden = false;
      });

      if (!pager) {
        return;
      }

      pager.hidden = total < 2;
      pager.querySelector(".pagination__list").innerHTML = Array.from({ length: total }, function (_, index) {
        const number = index + 1;

        return number === current
          ? '<li><a href="#" class="is-active" aria-current="page" data-page="' + number + '">' + number + "</a></li>"
          : '<li><a href="#" data-page="' + number + '">' + number + "</a></li>";
      }).join("");
      pager.querySelector("[data-page-prev]").dataset.page = String(current - 1);
      pager.querySelector("[data-page-next]").dataset.page = String(current + 1);
    }

    function applyFilter(button, page) {
      const value = button.dataset.filterBtn;

      currentCat = value;
      currentButton = button;

      buttons.forEach(function (item) {
        const active = item === button;

        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      /* 분류별 노출 순서 : data-rank (없으면 마크업 순서), 전체는 마크업 순서 */
      matched = cards.filter(function (card) {
        return (value === "all" || card.dataset.cat === value)
          && (!keyword || card.dataset.searchText.indexOf(keyword) > -1);
      });

      if (value !== "all") {
        matched.sort(function (a, b) {
          return (Number(a.dataset.rank) || cards.indexOf(a) + 100) - (Number(b.dataset.rank) || cards.indexOf(b) + 100);
        });
      }

      matched.concat(cards.filter(function (card) {
        return matched.indexOf(card) < 0;
      })).forEach(function (card) {
        list.appendChild(card);
      });

      if (empty) {
        empty.hidden = matched.length > 0;
        empty.textContent = keyword
          ? (document.documentElement.lang.indexOf("en") === 0
            ? "No ingredients match ‘" + searchInput.value.trim() + "’."
            : "‘" + searchInput.value.trim() + "’에 맞는 원료가 없습니다.")
          : emptyText;
      }

      showPage(page || 1);
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        applyFilter(button);
      });
    });

    /* 원료명 검색 : 한 글자 입력(한글은 글자 완성)마다 바로 목록을 거름 · Enter 는 첫 번째 결과 상세로 이동 */
    function runSearch() {
      const next = normalize(searchInput.value);

      if (next === keyword) {
        return;
      }

      keyword = next;
      applyFilter(currentButton || buttons[0]);
    }

    if (searchInput) {
      searchInput.addEventListener("input", runSearch);
      searchInput.addEventListener("compositionend", runSearch);
    }

    if (searchForm) {
      searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        runSearch();

        const first = keyword && matched[0] && matched[0].querySelector(".ingredient-card__btn");

        if (first) {
          window.location.href = first.href;
        }
      });
    }

    /* 카드 어디를 눌러도 상세 페이지로 (Ctrl·Cmd·가운데 클릭은 새 탭) */
    function openCard(event) {
      const card = event.target.closest(".ingredient-card");
      const link = card && card.querySelector(".ingredient-card__btn");

      if (!link || event.target.closest("a")) {
        return;
      }

      if (event.type === "auxclick" && event.button !== 1) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1) {
        window.open(link.href, "_blank");
      } else {
        window.location.href = link.href;
      }
    }

    if (list) {
      list.addEventListener("click", openCard);
      list.addEventListener("auxclick", openCard);
    }

    if (pager) {
      pager.addEventListener("click", function (event) {
        const link = event.target.closest("[data-page]");

        if (!link) {
          return;
        }

        event.preventDefault();
        showPage(Number(link.dataset.page));
        wrap.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      });
    }

    /* 처음 분류 : 주소 ?cat=분류명 → 마크업의 .is-active → 전체 / 처음 페이지 : 주소 ?page=번호 */
    const params = new URLSearchParams(window.location.search);
    const query = params.get("cat");
    const initialPage = Number(params.get("page")) || 1;

    if (searchInput && params.get("q")) {
      searchInput.value = params.get("q");
      keyword = normalize(searchInput.value);
    }
    const initialButton = (query && Array.from(buttons).find(function (button) {
      return button.dataset.filterBtn === query;
    }))
      || wrap.querySelector("[data-filter-btn].is-active")
      || wrap.querySelector('[data-filter-btn="all"]');

    /* saveState 가 주소를 다시 쓰며 #앵커가 사라지므로 먼저 확인 (메인 '효능별 원료' 카드 → #pd-list) */
    const fromAnchor = wrap.id && window.location.hash === "#" + wrap.id;

    if (initialButton) {
      applyFilter(initialButton, initialPage);
    }

    if (fromAnchor) {
      scrollToOnLoad(wrap);
    }
  }


  /* =========================================================
     원료 상세 : '원료 목록으로' → 떠나기 전 목록(분류·페이지)으로 복귀
  ========================================================= */

  const LIST_KEY = "pd-list:";

  function listFileName(path) {
    return decodeURIComponent(path.split("?")[0].split("#")[0].split("/").pop() || "");
  }

  function initBackLink() {
    document.querySelectorAll(".pd-back").forEach(function (link) {
      const name = listFileName(link.getAttribute("href") || "");
      let saved = null;

      try {
        saved = sessionStorage.getItem(LIST_KEY + name);
      } catch (error) {
        saved = null;
      }

      if (saved && listFileName(new URL(saved).pathname) === name) {
        link.href = saved;
      }
    });
  }



  /* =========================================================
     원료소개 : 주요제품 가로 스와이퍼
  ========================================================= */

  function initFeatureSwiper() {
    const section = document.querySelector(".pd-feature");

    if (!section || typeof Swiper === "undefined") {
      return;
    }

    const current = section.querySelector("[data-current]");
    const total = section.querySelector("[data-total]");
    const slides = section.querySelectorAll(".swiper-slide");

    function pad(number) {
      return String(number).padStart(2, "0");
    }

    if (total) {
      total.textContent = pad(slides.length);
    }

    new Swiper(section.querySelector(".swiper"), {
      slidesPerView: "auto",
      spaceBetween: 24,
      speed: 500,
      watchOverflow: true,
      navigation: {
        prevEl: section.querySelector("[data-prev]"),
        nextEl: section.querySelector("[data-next]")
      },
      breakpoints: {
        0: { spaceBetween: 12 },
        769: { spaceBetween: 24 }
      },
      on: {
        slideChange: function (swiper) {
          if (current) {
            current.textContent = pad(swiper.activeIndex + 1);
          }
        }
      }
    });
  }


  /* =========================================================
     원료 상세 : 상세내용 바로가기
     - 스크롤 위치에 맞는 목차 강조 (is-active)
     - 태블릿·모바일 가로 목차는 강조된 항목이 보이도록 가로 스크롤
  ========================================================= */

  function initDetailToc() {
    const wrap = document.querySelector("[data-detail-toc]");

    if (!wrap) {
      return;
    }

    const list = wrap.querySelector(".pd-toc__list");
    const links = Array.from(list.querySelectorAll("a")).filter(function (link) {
      return document.querySelector(link.getAttribute("href"));
    });
    let current = null;

    function setActive(link) {
      if (link === current) {
        return;
      }

      current = link;
      list.querySelectorAll("a").forEach(function (item) {
        const active = item === link;

        item.classList.toggle("is-active", active);

        if (active) {
          item.setAttribute("aria-current", "true");
        } else {
          item.removeAttribute("aria-current");
        }
      });

      if (list.scrollWidth > list.clientWidth) {
        list.scrollTo({
          left: link.offsetLeft - list.offsetLeft,
          behavior: reduceMotion ? "auto" : "smooth"
        });
      }
    }

    function update() {
      /* 화면 상단 35% 지점을 지난 마지막 영역 */
      const line = window.innerHeight * .35;
      let active = links[0];

      links.forEach(function (link) {
        if (document.querySelector(link.getAttribute("href")).getBoundingClientRect().top <= line) {
          active = link;
        }
      });

      /* 페이지 끝까지 내리면 마지막 영역 */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        active = links[links.length - 1];
      }

      setActive(active);
    }

    links.forEach(function (link) {
      link.addEventListener("click", function (event) {
        const target = document.querySelector(link.getAttribute("href"));

        event.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        history.replaceState(null, "", link.getAttribute("href"));
      });
    });

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }


  /* =========================================================
     보유기술 : 스크롤 등장
     - [data-reveal] 요소가 화면에 들어오면 한 번만 아래에서 떠오름
     - 순서 지연은 style="--d: n" (sub.css)
     - data-reveal="steps" : 박스는 그대로 두고 안쪽 단계 애니메이션만,
       화면 위·아래 35% 를 뺀 영역에 들어왔을 때(실제로 보는 위치) 시작
       → 화면 밖으로 완전히 나가면 초기화되어, 위로 다시 올라올 때도 매번 재생
  ========================================================= */

  function initReveal() {
    const items = document.querySelectorAll("[data-reveal]");

    if (!items.length || reduceMotion || !("IntersectionObserver" in window)) {
      return;
    }

    document.documentElement.classList.add("js-reveal");

    function createObserver(rootMargin) {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: rootMargin });

      return observer;
    }

    const fadeObserver = createObserver("0px 0px -10% 0px");

    /* 단계 : 진입 시 재생 (해제하지 않고 계속 감시) */
    const stepObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
        }
      });
    }, { rootMargin: "-35% 0px -35% 0px" });

    /* 단계 : 화면 밖으로 완전히 나가면 초기화 */
    const stepResetObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          entry.target.classList.remove("is-revealed");
        }
      });
    });

    items.forEach(function (item) {
      if (item.dataset.reveal === "steps") {
        stepObserver.observe(item);
        stepResetObserver.observe(item);
      } else {
        fadeObserver.observe(item);
      }
    });
  }


  /* =========================================================
     서브 탭 : 가로 스크롤될 때 활성 탭이 잘리지 않도록 목록 안에서 가운데로 이동
     - 페이지 세로 위치는 건드리지 않도록 scrollLeft 만 조정
  ========================================================= */

  function initSubTab() {
    const lists = document.querySelectorAll(".sub-tab__list");

    function center() {
      lists.forEach(function (list) {
        const active = list.querySelector(".is-active");

        if (!active || list.scrollWidth <= list.clientWidth) {
          return;
        }

        const listRect = list.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();

        list.scrollLeft += activeRect.left - listRect.left - (list.clientWidth - activeRect.width) / 2;
      });
    }

    center();
    window.addEventListener("load", center);
  }


  /* =========================================================
     가로 탭 화살표 : 탭이 콘텐츠 너비보다 길면(영문 번역 등)
     - 목록은 콘텐츠 영역 안에서 잘리고 가로 스크롤
     - 더 있는 쪽에만 화살표 버튼 + 흰색 흐림(fade) 표시, 누르면 한 화면씩 이동
     - 넘치지 않으면 아무것도 표시하지 않음
  ========================================================= */
  function initScrollArrows() {
    const lists = document.querySelectorAll(".sub-tab__list, .chip-list, .m-tech__tabs, .pd-toc__list");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    lists.forEach(function (list) {
      const wrap = document.createElement("div");
      wrap.className = "hscroll hscroll--" + list.classList[0];
      list.parentNode.insertBefore(wrap, list);
      wrap.appendChild(list);

      function makeBtn(dir) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hscroll__btn hscroll__btn--" + dir;
        /* 키보드 · 스크린리더는 탭 자체로 이동하므로 화살표는 마우스 · 터치용 */
        btn.tabIndex = -1;
        btn.setAttribute("aria-hidden", "true");
        btn.innerHTML = '<span class="hscroll__ico"></span>';
        btn.addEventListener("click", function () {
          const step = Math.max(list.clientWidth * 0.7, 120);
          list.scrollBy({ left: dir === "prev" ? -step : step, behavior: reduceMotion ? "auto" : "smooth" });
        });
        wrap.appendChild(btn);
      }

      makeBtn("prev");
      makeBtn("next");

      /* 흐림 색 = 탭 뒤 배경색 (배경이 없거나 그라데이션이면 흰색) */
      for (let el = wrap.parentElement; el && el !== document.documentElement; el = el.parentElement) {
        const bg = getComputedStyle(el).backgroundColor;
        if (bg && bg !== "transparent" && !/rgba\(.*,\s*0\)$/.test(bg)) {
          wrap.style.setProperty("--hs-bg", bg);
          break;
        }
      }

      function update() {
        const max = list.scrollWidth - list.clientWidth;
        wrap.classList.toggle("can-prev", max > 1 && list.scrollLeft > 1);
        wrap.classList.toggle("can-next", max > 1 && list.scrollLeft < max - 1);
      }

      list.addEventListener("scroll", update, { passive: true });
      if ("ResizeObserver" in window) {
        new ResizeObserver(update).observe(list);
      }
      window.addEventListener("resize", update);
      window.addEventListener("load", update);
      update();
    });
  }


  /* ==========================================================
     원료 상세 : 적용 제품 예(.pd-ref) 커스텀 스크롤 막대
     모바일은 기본 스크롤바가 숨겨지므로 항상 보이는 막대를 붙임 · 드래그/클릭 이동
     ========================================================== */
  function initRefScrollbar() {
    document.querySelectorAll(".pd-ref").forEach(function (list) {
      var bar = document.createElement("div");
      bar.className = "pd-ref-bar";
      bar.setAttribute("aria-hidden", "true");
      var thumb = document.createElement("span");
      thumb.className = "pd-ref-bar__thumb";
      bar.appendChild(thumb);
      list.insertAdjacentElement("afterend", bar);

      function max() {
        return list.scrollWidth - list.clientWidth;
      }

      function update() {
        var m = max();
        bar.hidden = m <= 1;
        list.classList.toggle("is-scrollable", !bar.hidden);
        if (bar.hidden) return;
        var trackW = bar.clientWidth;
        var thumbW = Math.max(trackW * (list.clientWidth / list.scrollWidth), 40);
        thumb.style.width = thumbW + "px";
        thumb.style.transform = "translateX(" + (list.scrollLeft / m) * (trackW - thumbW) + "px)";
      }

      /* 막대 위치(x) → 스크롤 위치 */
      var grabOffset = 0;
      function scrollTo(clientX, smooth) {
        var rect = bar.getBoundingClientRect();
        var thumbW = thumb.offsetWidth;
        var ratio = (clientX - rect.left - grabOffset) / (rect.width - thumbW);
        ratio = Math.min(Math.max(ratio, 0), 1);
        list.style.scrollSnapType = "none";
        list.scrollTo({ left: ratio * max(), behavior: smooth ? "smooth" : "auto" });
      }

      bar.addEventListener("pointerdown", function (e) {
        var tRect = thumb.getBoundingClientRect();
        var onThumb = e.clientX >= tRect.left && e.clientX <= tRect.right;
        grabOffset = onThumb ? e.clientX - tRect.left : thumb.offsetWidth / 2;
        bar.classList.add("is-drag");
        bar.setPointerCapture(e.pointerId);
        scrollTo(e.clientX, !onThumb);
      });
      bar.addEventListener("pointermove", function (e) {
        if (bar.classList.contains("is-drag")) scrollTo(e.clientX, false);
      });
      function release() {
        bar.classList.remove("is-drag");
        list.style.scrollSnapType = "";
      }
      bar.addEventListener("pointerup", release);
      bar.addEventListener("pointercancel", release);

      /* 카드(이미지 포함)를 마우스로 잡고 좌우로 끌어 스크롤 · 터치는 기본 스크롤 사용 */
      var drag = null;
      list.addEventListener("dragstart", function (e) {
        e.preventDefault();
      });
      list.addEventListener("pointerdown", function (e) {
        if (e.pointerType !== "mouse" || e.button !== 0 || max() <= 1) return;
        drag = { x: e.clientX, left: list.scrollLeft, moved: false, id: e.pointerId };
      });
      list.addEventListener("pointermove", function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) > 4) {
          drag.moved = true;
          list.setPointerCapture(drag.id);
          list.classList.add("is-drag");
          list.style.scrollSnapType = "none";
        }
        if (drag.moved) list.scrollLeft = drag.left - dx;
      });
      function endDrag() {
        if (!drag) return;
        var moved = drag.moved;
        drag = null;
        list.classList.remove("is-drag");
        if (!moved) return;
        /* 놓은 위치에서 가장 가까운 카드로 부드럽게 맞춘 뒤 스냅 복구 */
        var pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
        var target = list.scrollLeft;
        var best = Infinity;
        var listLeft = list.getBoundingClientRect().left;
        Array.prototype.forEach.call(list.children, function (item) {
          var pos = list.scrollLeft + item.getBoundingClientRect().left - listLeft - pad;
          pos = Math.min(Math.max(pos, 0), max());
          if (Math.abs(pos - list.scrollLeft) < best) {
            best = Math.abs(pos - list.scrollLeft);
            target = pos;
          }
        });
        list.scrollTo({ left: target, behavior: "smooth" });
        setTimeout(function () {
          if (!drag) list.style.scrollSnapType = "";
        }, 450);
      }
      list.addEventListener("pointerup", endDrag);
      list.addEventListener("pointercancel", endDrag);
      list.addEventListener("lostpointercapture", endDrag);

      list.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      list.querySelectorAll("img").forEach(function (img) {
        if (!img.complete) img.addEventListener("load", update);
      });
      update();
    });
  }


  initSubTab();
  initScrollArrows();
  initReveal();
  initMission();
  initAccordion();
  initSpecAccordion();
  initFaqMotion();
  initDetailToc();
  initPromoFallback();
  initIdentity();
  initCertMarquee();
  initFillText();
  initHistoryTimeline();
  initTabs();
  initPaged();
  initFilter();
  initBackLink();
  initFeatureSwiper();
  initRefScrollbar();
})();
