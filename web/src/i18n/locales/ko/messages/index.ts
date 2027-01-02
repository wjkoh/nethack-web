import type { KoMessagePack } from "../templateMatcher";
import { combatPack } from "./combat";
import { trapsDungeonPack } from "./traps_dungeon";
import { itemsToolsPack } from "./items_tools";
import { magicConsumablesPack } from "./magic_consumables";
import { shopsReligionPack } from "./shops_religion";
import { promptsMiscPack } from "./prompts_misc";

export const KO_MESSAGE_PACKS: readonly KoMessagePack[] = [
  combatPack,
  trapsDungeonPack,
  itemsToolsPack,
  magicConsumablesPack,
  shopsReligionPack,
  promptsMiscPack,
];
