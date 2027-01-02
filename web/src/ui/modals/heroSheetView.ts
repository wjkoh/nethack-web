import type { NetHackBrowserSession } from "../../engine/session";
import {
  formatDisplayIntrinsicSource,
  formatDisplayItem,
  t,
  tGearSlot,
  tIntrinsicLabel,
  tf,
} from "../../i18n/index";
import type { AtlasMeta } from "../../render/webgl2";
import { buildHeroEquipmentSlots, compactGearDisplayName, inferObservedIntrinsics } from "../heroSheet";
import { parseInventoryItems } from "../inventory";

export interface HeroSheetDeps {
  session: NetHackBrowserSession;
  meta: AtlasMeta | null;
  heroSheetEl: HTMLElement;
  btnHeroSheetEl: HTMLElement;
  makeTileSpriteEl: (tileId: number, meta: AtlasMeta | null) => HTMLElement;
  renderFloorContextBar: () => void;
  openCenteredInventory: () => void;
}

export function renderHeroSheetView(deps: HeroSheetDeps): void {
  const {
    session,
    meta,
    heroSheetEl,
    btnHeroSheetEl,
    makeTileSpriteEl,
    renderFloorContextBar,
    openCenteredInventory,
  } = deps;

  const items = parseInventoryItems(session.inventory);
  const slots = buildHeroEquipmentSlots(items);
  const intrinsics = inferObservedIntrinsics(items, session.condMask, session.messages);

  heroSheetEl.replaceChildren();
  const hdr = document.createElement("div");
  hdr.className = "hero-sheet-hdr";
  const titleSpan = document.createElement("span");
  titleSpan.textContent = t("sheet.title", "Equipped Gear & Intrinsics");
  const hdrBtns = document.createElement("div");
  hdrBtns.className = "hero-sheet-hdr-btns";
  const fullAttrBtn = document.createElement("button");
  fullAttrBtn.type = "button";
  fullAttrBtn.className = "mini-hud-btn";
  fullAttrBtn.textContent = t("sheet.full_attr", "Full Attributes");
  fullAttrBtn.onclick = () => {
    heroSheetEl.classList.add("hidden");
    btnHeroSheetEl.classList.remove("active");
    session.sendKey("\x18");
  };
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "mini-hud-btn";
  closeBtn.textContent = "×";
  closeBtn.onclick = () => {
    heroSheetEl.classList.add("hidden");
    btnHeroSheetEl.classList.remove("active");
    renderFloorContextBar();
  };
  hdrBtns.append(fullAttrBtn, closeBtn);
  hdr.append(titleSpan, hdrBtns);
  heroSheetEl.appendChild(hdr);

  const grid = document.createElement("div");
  grid.className = "hero-gear-grid";
  for (const s of slots) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = s.item ? "hero-gear-slot" : "hero-gear-slot empty";
    if (s.item) {
      card.appendChild(makeTileSpriteEl(s.item.tileId, meta));
      card.title = tf("sheet.slot_tip", "{name} — Click to open Bag", {
        name: formatDisplayItem(s.item.parsed.name).text,
      });
      card.onclick = () => {
        heroSheetEl.classList.add("hidden");
        btnHeroSheetEl.classList.remove("active");
        openCenteredInventory();
      };
    }
    const body = document.createElement("div");
    body.className = "hero-gear-body";
    const lbl = document.createElement("div");
    lbl.className = "hero-gear-lbl";
    lbl.textContent = tGearSlot(s.label);
    const nm = document.createElement("div");
    nm.className = "hero-gear-name";
    if (s.item) {
      const compactEn = compactGearDisplayName(s.item.parsed.name, s.item.parsed.enchant);
      const dispGear = formatDisplayItem(compactEn);
      nm.textContent = dispGear.text;
      if (dispGear.hoverEn) {
        card.title = tf("sheet.slot_tip_en", "{en} — Click to open Bag", { en: s.item.parsed.name });
      }
    } else {
      nm.textContent = t("sheet.empty", "Empty");
    }
    body.append(lbl, nm);
    if (s.item && (s.item.parsed.buc === "blessed" || s.item.parsed.buc === "cursed")) {
      const metaRow = document.createElement("div");
      metaRow.className = "hero-gear-meta";
      const pill = document.createElement("span");
      pill.className = s.item.parsed.buc === "blessed" ? "pill pill-blessed" : "pill pill-cursed";
      pill.textContent = s.item.parsed.buc === "blessed" ? t("item.blessed", "Blessed") : t("item.cursed", "Cursed");
      metaRow.appendChild(pill);
      body.appendChild(metaRow);
    }
    card.appendChild(body);
    grid.appendChild(card);
  }
  heroSheetEl.appendChild(grid);

  const intrWrap = document.createElement("div");
  intrWrap.className = "hero-intrinsics-wrap";
  if (intrinsics.length === 0) {
    const none = document.createElement("span");
    none.className = "modal-subtitle";
    none.style.margin = "0";
    none.textContent = t("sheet.no_intrinsics", "No resistances or special intrinsics observed yet.");
    intrWrap.appendChild(none);
  } else {
    for (const intr of intrinsics) {
      const pill = document.createElement("span");
      pill.className = `pill pill-intr-${intr.tier}`;
      pill.textContent = tIntrinsicLabel(intr.label);
      pill.title = tf("sheet.intrinsic_tip", "Source: {source}", {
        en: intr.label,
        source: formatDisplayIntrinsicSource(intr.source),
      });
      intrWrap.appendChild(pill);
    }
  }
  heroSheetEl.appendChild(intrWrap);
}
