/* 提词 · IrisCue — Interactive UI Controller
 * Security invariants:
 * - DOM updates strictly via textContent and attributes only
 * - No query-parameter redirects or dynamic external navigation
 * - Prototype-pollution-safe whitelists using Object.create(null) + hasOwnProperty
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var hasOwn = Object.prototype.hasOwnProperty;

  function createAllowMap(keys) {
    var map = Object.create(null);
    for (var i = 0; i < keys.length; i += 1) {
      map[keys[i]] = true;
    }
    return map;
  }

  function isAllowed(map, key) {
    return typeof key === "string" && key.length > 0 && hasOwn.call(map, key) && map[key] === true;
  }

  var VALID_SCENES = createAllowMap(["viewfinder", "pip", "board", "library"]);
  var VALID_VSTATES = createAllowMap(["follow", "hover", "relock", "manual"]);
  var VALID_HASHES = createAllowMap(["#modes", "#features", "#pricing", "#faq"]);
  var RELATIVE_PAGE_RE = /^(?:\.\.\/)?(?:(?:zh-Hant|en|ja)\/)?(?:index|privacy|support)\.html$/;

  // 1. Optical Stage 4-Scene Tabs
  var sceneTabs = Array.prototype.slice.call(document.querySelectorAll(".scene-tab[data-scene]"));
  var scenePanels = Array.prototype.slice.call(document.querySelectorAll(".scene-panel[data-scene]"));

  function selectScene(scene, moveFocus) {
    if (!isAllowed(VALID_SCENES, scene)) return;
    sceneTabs.forEach(function (tab) {
      var active = tab.getAttribute("data-scene") === scene;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.setAttribute("tabindex", active ? "0" : "-1");
      if (active && moveFocus) tab.focus();
    });
    scenePanels.forEach(function (panel) {
      var active = panel.getAttribute("data-scene") === scene;
      if (active) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
    });
  }

  if (sceneTabs.length && scenePanels.length) {
    selectScene("viewfinder", false);
    sceneTabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        selectScene(tab.getAttribute("data-scene"), false);
      });
      tab.addEventListener("keydown", function (e) {
        var nextIdx = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          nextIdx = (idx + 1) % sceneTabs.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          nextIdx = (idx - 1 + sceneTabs.length) % sceneTabs.length;
        } else if (e.key === "Home") {
          nextIdx = 0;
        } else if (e.key === "End") {
          nextIdx = sceneTabs.length - 1;
        }
        if (nextIdx >= 0) {
          e.preventDefault();
          selectScene(sceneTabs[nextIdx].getAttribute("data-scene"), true);
        }
      });
    });
  }

  // 2. Voice-Follow State Preview Chips inside Viewfinder Stage
  var glassEl = document.querySelector(".optical-glass[data-active-vstate]");
  var chipLabelEl = glassEl ? glassEl.querySelector(".state-chip") : null;
  var vstateBtns = Array.prototype.slice.call(document.querySelectorAll(".vstate-btn[data-vstate]"));
  var vstateLabels = Object.create(null);

  vstateBtns.forEach(function (btn) {
    var key = btn.getAttribute("data-vstate");
    var badge = btn.getAttribute("data-chip-label");
    if (isAllowed(VALID_VSTATES, key) && typeof badge === "string" && badge.length > 0) {
      vstateLabels[key] = badge;
    }
  });

  function selectVoiceState(vstate) {
    if (!glassEl || !isAllowed(VALID_VSTATES, vstate)) return;
    glassEl.setAttribute("data-active-vstate", vstate);
    if (chipLabelEl && hasOwn.call(vstateLabels, vstate)) {
      chipLabelEl.textContent = vstateLabels[vstate];
    }
    vstateBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-vstate") === vstate;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  if (glassEl && vstateBtns.length) {
    vstateBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectVoiceState(btn.getAttribute("data-vstate"));
      });
    });
  }

  // 3. Beamsplitter Horizontal Mirror Preview Toggle
  var mirrorBtn = document.querySelector("[data-mirror-toggle]");
  var boardStage = document.querySelector(".board-stage");
  if (mirrorBtn && boardStage) {
    mirrorBtn.addEventListener("click", function () {
      var mirrored = boardStage.classList.toggle("mirrored");
      mirrorBtn.setAttribute("aria-pressed", mirrored ? "true" : "false");
    });
  }

  // 4. Language Dropdown Dismissal & Safe Whitelisted Anchor Preservation
  var langMenus = Array.prototype.slice.call(document.querySelectorAll("details.lang-menu"));
  if (langMenus.length) {
    document.addEventListener("click", function (e) {
      langMenus.forEach(function (menu) {
        if (menu.hasAttribute("open") && !menu.contains(e.target)) {
          menu.removeAttribute("open");
        }
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        langMenus.forEach(function (menu) {
          menu.removeAttribute("open");
        });
      }
    });

    langMenus.forEach(function (menu) {
      var links = Array.prototype.slice.call(menu.querySelectorAll(".lang-popover a[href]"));
      links.forEach(function (link) {
        link.addEventListener("click", function () {
          var currentHash = window.location.hash || "";
          var rawHref = (link.getAttribute("href") || "").split("#")[0];
          if (isAllowed(VALID_HASHES, currentHash) && RELATIVE_PAGE_RE.test(rawHref)) {
            link.setAttribute("href", rawHref + currentHash);
          }
        });
      });
    });
  }
})();
