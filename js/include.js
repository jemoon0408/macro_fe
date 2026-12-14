(function () {
  "use strict";

  /* =========================================================
     PROJECT ROOT

     include.js 위치:
     /js/include.js

     따라서 ../ 를 기준으로 프로젝트 루트 계산

    메인 HTML
    /pages/main-ko.html

     하위 HTML
    /pages/info-disclosure/page.html

     어디에서 실행하든 동일하게 프로젝트 루트를 찾음
  ========================================================= */

  /* =========================================================
     키보드 포커스 모드 (전 페이지 공통)
     - Tab 으로 이동하면 html.kbd-nav → 포커스 테두리 표시
     - 마우스 · 터치로 누르면 해제 → 클릭한 입력창 · 버튼에는 테두리 없음
  ========================================================= */

  document.addEventListener("keydown", function (event) {
    if (event.key === "Tab") {
      document.documentElement.classList.add("kbd-nav");
    }
  });

  document.addEventListener("pointerdown", function () {
    document.documentElement.classList.remove("kbd-nav");
  });


  /* =========================================================
     이미지 두 가지 버전 (WebP + PNG) — 스크립트 없이 브라우저가 직접 선택
     - <img> : <picture><source srcset="*.webp" type="image/webp"><img src="*.png"></picture>
     - CSS 배경 : PNG 선언 뒤에 image-set(WebP, PNG) 선언 (image-set 미지원이면 PNG 유지)
     - HTML 인라인 배경 : --bg(WebP) + --bg-png(PNG) 를 함께 지정, CSS 에서 @supports 로 선택
     - 새 이미지는 같은 폴더 · 같은 이름으로 .webp 와 .png 를 함께 둠
  ========================================================= */


  const includeScript = document.currentScript;

  const ROOT_URL = includeScript
    ? new URL("../", includeScript.src)
    : new URL("../", window.location.href);


  /* =========================================================
     ROOT URL 생성
  ========================================================= */

  /*
   * 현재 페이지에서 프로젝트 루트까지의 상대경로
   * pages/main-ko.html           → ../
   * pages/education/page.html    → ../../
   */
  function getRootPrefix() {
    const rootPath = ROOT_URL.pathname;
    const pageDir = window.location.pathname.replace(/[^/]*$/, "");

    if (!pageDir.startsWith(rootPath)) {
      return ROOT_URL.href;
    }

    const depth = pageDir
      .slice(rootPath.length)
      .split("/")
      .filter(Boolean).length;

    return "../".repeat(depth);
  }

  const ROOT_PREFIX = getRootPrefix();


  /* =========================================================
     언어 (KOR / ENG)
     - 영문 페이지는 <html lang="en"> → 공통 조각도 영문(*-en.html) 사용
       common/header.html → common/header-en.html (footer, sample-request 동일)
     - 국문 pages/… ↔ 영문 en/… 은 같은 파일 이름 (메인만 main-ko ↔ main-en)
     - 영문 페이지 생성 : node i18n/build-en.js
  ========================================================= */

  const IS_EN = document.documentElement.lang.indexOf("en") === 0;

  function langFile(path) {
    return IS_EN ? path.replace(/.html$/, "-en.html") : path;
  }

  /* 헤더 KOR / ENG : 지금 보고 있는 페이지의 다른 언어 페이지로 연결 */
  function initLangSwitch() {
    const links = document.querySelectorAll(".header__lang a[lang]");

    if (!links.length) {
      return;
    }

    const rootPath = ROOT_URL.pathname;
    const pagePath = window.location.pathname;
    const rel = pagePath.indexOf(rootPath) === 0 ? pagePath.slice(rootPath.length) : "";
    let koPath = "pages/main-ko.html";
    let enPath = "en/main-en.html";

    if (rel.indexOf("pages/") === 0) {
      koPath = rel;
      enPath = "en/" + rel.slice(6).replace(/main-ko.html$/, "main-en.html");
    } else if (rel.indexOf("en/") === 0) {
      enPath = rel;
      koPath = "pages/" + rel.slice(3).replace(/main-en.html$/, "main-ko.html");
    }

    /* 분류 · 검색어는 언어마다 값이 달라 빼고, 탭 등 나머지 주소 값은 유지 */
    const params = new URLSearchParams(window.location.search);

    ["cat", "q", "page"].forEach(function (key) {
      params.delete(key);
    });

    const query = params.toString() ? "?" + params.toString() : "";

    links.forEach(function (link) {
      const en = link.getAttribute("lang") === "en";
      const active = en === IS_EN;

      link.setAttribute("href", ROOT_PREFIX + (en ? enPath : koPath) + query);
      link.classList.toggle("is-active", active);

      if (active) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function getRootURL(path) {
    return ROOT_PREFIX + path;
  }


  /* =========================================================
     캐시 버전 : include.js 주소의 ?v= 값을 여기서 불러오는 파일에도 붙임
     (header.js · main.js · 공통 조각 HTML) — 값 갱신 : node tools/version.js
  ========================================================= */

  const ASSET_VERSION = includeScript
    ? new URL(includeScript.src).searchParams.get("v")
    : null;

  function withVersion(url) {
    return ASSET_VERSION
      ? url + (url.indexOf("?") === -1 ? "?" : "&") + "v=" + encodeURIComponent(ASSET_VERSION)
      : url;
  }


  /* =========================================================
     상대경로 여부 확인
  ========================================================= */

  function isRelativePath(path) {
    if (!path) {
      return false;
    }

    return !(
      path.startsWith("#") ||
      path.startsWith("/") ||
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("//") ||
      path.startsWith("mailto:") ||
      path.startsWith("tel:") ||
      path.startsWith("javascript:") ||
      path.startsWith("data:")
    );
  }


  /* =========================================================
     INCLUDE 된 HTML 내부 상대경로 보정

     예)
     img/icons/logo.webp

     ↓

     프로젝트루트/img/icons/logo.webp

     현재 페이지가 루트이든
     info-disclosure 폴더 안이든 동일하게 작동
  ========================================================= */

  function resolveIncludedPaths(target) {
    if (!target) {
      return;
    }


    /* ========================= src ========================= */

    target.querySelectorAll("[src]").forEach(function (element) {
      const src = element.getAttribute("src");

      if (!isRelativePath(src)) {
        return;
      }

      element.setAttribute(
        "src",
        getRootURL(src)
      );
    });


    /* ========================= href ========================= */

    target.querySelectorAll("[href]").forEach(function (element) {
      const href = element.getAttribute("href");

      if (!isRelativePath(href)) {
        return;
      }

      element.setAttribute(
        "href",
        getRootURL(href)
      );
    });


    /* ========================= action ========================= */

    target.querySelectorAll("[action]").forEach(function (element) {
      const action = element.getAttribute("action");

      if (!isRelativePath(action)) {
        return;
      }

      element.setAttribute(
        "action",
        getRootURL(action)
      );
    });


    /* ========================= srcset ========================= */

    target.querySelectorAll("[srcset]").forEach(function (element) {
      const srcset = element.getAttribute("srcset");

      if (!srcset) {
        return;
      }

      const convertedSrcset = srcset
        .split(",")
        .map(function (item) {
          const parts = item.trim().split(/\s+/);
          const path = parts[0];
          const descriptor = parts.slice(1).join(" ");

          if (!isRelativePath(path)) {
            return item.trim();
          }

          const absolutePath = getRootURL(path);

          return descriptor
            ? `${absolutePath} ${descriptor}`
            : absolutePath;
        })
        .join(", ");

      element.setAttribute(
        "srcset",
        convertedSrcset
      );
    });
  }


  /* =========================================================
     INCLUDE HTML
  ========================================================= */

  async function includeHTML(selector, path) {
    const target = document.querySelector(selector);

    if (!target) {
      return;
    }

    const url = getRootURL(path);

    const response = await fetch(withVersion(url));

    if (!response.ok) {
      throw new Error(
        `${url} 파일을 불러오지 못했습니다. (${response.status})`
      );
    }

    target.innerHTML = await response.text();


    /*
      header / footer / quick-menu 내부의

      img/...
      js/...
      페이지링크...

      등의 상대경로를 프로젝트 루트 기준으로 변경
    */
    resolveIncludedPaths(target);
  }


  /* =========================================================
     QUICK MENU
  ========================================================= */

  function initQuickMenu() {
    const quickMenu = document.querySelector(".quick-menu");

    if (!quickMenu) {
      return;
    }

    const toggleButton = quickMenu.querySelector(
      ".quick-menu-toggle"
    );

    const toggleText = quickMenu.querySelector(
      ".quick-menu-toggle-text"
    );

    if (!toggleButton) {
      return;
    }

    toggleButton.addEventListener(
      "click",
      function () {
        const isCollapsed = quickMenu.classList.toggle(
          "is-collapsed"
        );

        toggleButton.setAttribute(
          "aria-expanded",
          String(!isCollapsed)
        );

        if (toggleText) {
          toggleText.textContent = isCollapsed
            ? (IS_EN ? "Expand" : "펼치기")
            : (IS_EN ? "Collapse" : "접기");
        }
      }
    );
  }


  /* =========================================================
     고정 헤더 높이 동기화
     화면 폭마다 헤더 높이가 달라 실제 높이를 --header-h 로 지정
  ========================================================= */

  function syncHeaderHeight() {
    const header = document.querySelector(".header");

    if (!header) {
      return;
    }

    const topBar = document.querySelector(".top-bar");

    function update() {
      document.documentElement.style.setProperty(
        "--header-h",
        (header.offsetHeight + (topBar ? topBar.offsetHeight : 0)) + "px"
      );
    }

    update();

    if (window.ResizeObserver) {
      new ResizeObserver(update).observe(header);
    } else {
      window.addEventListener("resize", update);
    }
  }


  /* =========================================================
     본문 바로가기 (서브 페이지)
     LNB·탭을 건너뛰고 본문 영역(.sub-content__main)으로 이동 + 포커스
  ========================================================= */

  function initSubSkipLink() {
    const skipLink = document.querySelector(".skip-link");
    const target = document.querySelector(".sub-content__main");

    if (!skipLink || !target) {
      return;
    }

    if (!target.id) {
      target.id = "sub-content-main";
    }

    target.setAttribute("tabindex", "-1");
    skipLink.setAttribute("href", "#" + target.id);

    skipLink.addEventListener("click", function (event) {
      event.preventDefault();
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    });
  }


  /* =========================================================
     COMMON SCRIPT
  ========================================================= */

  function loadCommonScript() {
    const headerScript = document.createElement("script");

    headerScript.src = withVersion(getRootURL(
      "js/header.js"
    ));

    headerScript.onload = function () {
      const mainScript = document.createElement("script");

      mainScript.src = withVersion(getRootURL(
        "js/main.js"
      ));

      document.body.appendChild(
        mainScript
      );
    };

    document.body.appendChild(
      headerScript
    );
  }


  /* =========================================================
     COMMON INCLUDE
  ========================================================= */

  async function initCommon() {
    try {

      await includeHTML(
        "#include-header",
        langFile("common/header.html")
      );

      /* 퀵메뉴는 선택 영역 : 파일이 없어도 나머지 공통 영역은 계속 불러옴 */
      try {
        await includeHTML(
          "#include-quick-menu",
          "common/quick-menu.html"
        );
      } catch (error) {
        console.warn(error.message);
      }

      await includeHTML(
        "#include-footer",
        langFile("common/footer.html")
      );


      /* 샘플 요청 레이어 : 여는 버튼([data-sample-open]) 이 있는 페이지만 body 끝에 삽입 */
      if (document.querySelector("[data-sample-open]")) {
        const sampleHolder = document.createElement("div");

        sampleHolder.id = "include-sample-request";
        document.body.appendChild(sampleHolder);

        await includeHTML(
          "#include-sample-request",
          langFile("common/sample-request.html")
        );
      }


      /* 헤더 KOR / ENG 주소 */
      initLangSwitch();


      /* 퀵메뉴 HTML 생성 이후 실행 */
      initQuickMenu();


      /* 고정 헤더 실제 높이 → CSS 변수 --header-h (상단 고정 탭 위치 기준) */
      syncHeaderHeight();


      /* 서브 페이지 : 본문 바로가기 → .sub-content__main */
      initSubSkipLink();


      /* header.js / main.js 실행 */
      loadCommonScript();

      /* 공통 영역(헤더 등) 삽입 완료 알림 : 헤더 높이에 맞춰 위치를 다시 계산하는 스크립트용 (home.js) */
      document.dispatchEvent(new CustomEvent("include:ready"));

    } catch (error) {

      console.error(
        "공통 영역을 불러오는 중 오류가 발생했습니다.",
        error
      );

    }
  }


  /* =========================================================
     맨 위로 이동 (.top-btn)

     서브 페이지는 main.js 가 DOMContentLoaded 이후에 로드되어
     main.js 의 클릭 이벤트가 연결되지 않으므로 여기서 처리
  ========================================================= */

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".top-btn")) {
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  });


  initCommon();

})();