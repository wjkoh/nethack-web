import fs from "node:fs";
import nodePath from "node:path";
import { MG_FLAGS, WEB_TILE_NONE } from "../src/engine/protocol.ts";
import { MAP_COLS, MAP_ROWS, type MapCell, type SessionCallbacks } from "../src/engine/session.ts";
import type { AtlasMeta } from "../src/render/webgl2.ts";

export const FLOOR_ID = 1291;
export const STONE_ID = 1469;
export const WALL_ID = 1274;
export const OPEN_DOOR_ID = 1285;
export const CLOSED_DOOR_ID = 1287;
export const FOUNTAIN_ID = 1313;
export const BOULDER_ID = 1265;
export const CHEST_ID = 1150;
export const POTION_ID = 1088;
export const FOOD_ID = 1010;
export const KOBOLD_ID = 44;

export const NOOP_TEST_CB: SessionCallbacks = {
  onUpdate() {},
  onPrompt() {},
  onCallout() {},
  onHeroStep() {},
  onExit() {},
  onError() {},
};

export function makeGrid(): MapCell[] {
  const cells: MapCell[] = [];
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      cells.push({
        x,
        y,
        fgTile: WEB_TILE_NONE,
        bgTile: WEB_TILE_NONE,
        ttyChar: 0,
        color: 7,
        mgFlags: MG_FLAGS.UNEXPL,
        seen: false,
        visible: false,
      });
    }
  }
  return cells;
}

export function createSeededRoomGrid(): {
  cells: MapCell[];
  setTile: (x: number, y: number, fgTile: number, mgFlags?: number) => void;
} {
  const cells = makeGrid();
  const setTile = (x: number, y: number, fgTile: number, mgFlags = 0) => {
    const c = cells[y * MAP_COLS + x];
    c.fgTile = fgTile;
    c.bgTile = FLOOR_ID;
    c.seen = true;
    c.mgFlags = mgFlags;
  };
  for (let y = 4; y <= 6; y++) {
    for (let x = 9; x <= 14; x++) {
      setTile(x, y, FLOOR_ID);
    }
  }
  setTile(12, 4, WALL_ID);
  setTile(12, 5, OPEN_DOOR_ID);
  setTile(12, 6, WALL_ID);
  setTile(14, 5, CLOSED_DOOR_ID);
  return { cells, setTile };
}

export const fakeMeta: AtlasMeta = {
  version: "test",
  atlasWidth: 2048,
  atlasHeight: 2048,
  tileSize: 24,
  pad: 2,
  stride: 28,
  cols: 73,
  tileCount: 1522,
  decalOffset: 1515,
  tiles: Array.from({ length: 1522 }, (_, id) => ({
    id,
    x: 0,
    y: 0,
    sheet: id < 789 ? "monsters" : id < 1272 ? "objects" : "other",
    name:
      id === FLOOR_ID
        ? "floor of a room"
        : id === WALL_ID
          ? "main walls horizontal"
          : id === OPEN_DOOR_ID
            ? "vertical open door"
            : id === CLOSED_DOOR_ID
              ? "vertical closed door"
              : id === FOUNTAIN_ID
                ? "fountain"
                : id === BOULDER_ID
                  ? "boulder"
                  : id === CHEST_ID
                    ? "large box"
                    : id === POTION_ID
                      ? "ruby potion"
                      : id === FOOD_ID
                        ? "food ration"
                        : id === KOBOLD_ID
                          ? "kobold,male"
                          : "stone",
    light: null,
  })),
};

export function readWebFile(relPath: string): string {
  return fs.readFileSync(nodePath.resolve(relPath), "utf8");
}

export function readAllAppSources(): string {
  const parts = [fs.readFileSync(nodePath.resolve("web/src/main.ts"), "utf8")];
  const extraFiles = [nodePath.resolve("web/src/ui/deckActions.ts")];
  for (const f of extraFiles) {
    if (fs.existsSync(f)) parts.push(fs.readFileSync(f, "utf8"));
  }
  const modalsDir = nodePath.resolve("web/src/ui/modals");
  if (fs.existsSync(modalsDir)) {
    for (const f of fs.readdirSync(modalsDir).sort()) {
      if (f.endsWith(".ts")) parts.push(fs.readFileSync(nodePath.join(modalsDir, f), "utf8"));
    }
  }
  return parts.join("\n");
}

export function createFakeSession(cells: MapCell[]): import("../src/engine/session.ts").NetHackBrowserSession {
  return {
    heroX: 10,
    heroY: 5,
    cells,
    getCell: (x: number, y: number) => cells[y * MAP_COLS + x] || null,
  } as unknown as import("../src/engine/session.ts").NetHackBrowserSession;
}

export function createFakeMonSession(cells: MapCell[]): import("../src/engine/session.ts").NetHackBrowserSession {
  return {
    ...createFakeSession(cells),
    monsters: new Map([
      [1, { m_id: 1, x: 14, y: 11, name: "gnome", level: 1, hp: 6, hpmax: 6, flags: 0 }],
      [2, { m_id: 2, x: 16, y: 9, name: "gnomish wizard", level: 3, hp: 14, hpmax: 14, flags: 0 }],
    ]),
  } as unknown as import("../src/engine/session.ts").NetHackBrowserSession;
}
