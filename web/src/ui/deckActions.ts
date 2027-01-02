import type { ContextAction } from "./contextBubble";

export type DeckCategory = "Combat" | "Items" | "Dungeon" | "Hero";

export const DECK_ACTIONS: ReadonlyArray<{
  category: DeckCategory;
  label: string;
  action: ContextAction;
}> = [
  // Combat & Movement
  { category: "Combat", label: "Fire Quiver", action: { id: "fire", label: "Fire", icon: "f", kind: "keys", keys: "f" } },
  { category: "Combat", label: "Throw Item", action: { id: "throw", label: "Throw", icon: "t", kind: "keys", keys: "t" } },
  { category: "Combat", label: "Cast Spell", action: { id: "cast", label: "Cast", icon: "Z", kind: "keys", keys: "Z" } },
  { category: "Combat", label: "Zap Wand", action: { id: "zap", label: "Zap", icon: "z", kind: "keys", keys: "z" } },
  { category: "Combat", label: "Swap Weapons", action: { id: "swap", label: "Swap", icon: "x", kind: "keys", keys: "x" } },
  { category: "Combat", label: "Two-Weapon Mode", action: { id: "twowep", label: "Two-Weapon", icon: "X", kind: "keys", keys: "X" } },
  { category: "Combat", label: "Kick", action: { id: "kick", label: "Kick", icon: "K", kind: "keys", keys: "\x04" } },
  { category: "Combat", label: "Jump", action: { id: "jump", label: "Jump", icon: "J", kind: "extcmd", extcmd: "jump" } },
  { category: "Combat", label: "Teleport", action: { id: "tele", label: "Teleport", icon: "T", kind: "keys", keys: "\x14" } },
  { category: "Combat", label: "Write Elbereth (Dust)", action: { id: "write_elbereth", label: "Write Elbereth", icon: "E", kind: "write_elbereth" } },
  { category: "Combat", label: "Turn Undead", action: { id: "turn", label: "Turn Undead", icon: "U", kind: "extcmd", extcmd: "turn" } },
  { category: "Combat", label: "Monster Ability", action: { id: "mabil", label: "Monster Ability", icon: "M", kind: "extcmd", extcmd: "monster" } },
  { category: "Combat", label: "Mount / Ride", action: { id: "ride", label: "Ride", icon: "R", kind: "extcmd", extcmd: "ride" } },

  // Items & Gear
  { category: "Items", label: "Pick Up Loot", action: { id: "pick", label: "Pick Up", icon: ",", kind: "keys", keys: "," } },
  { category: "Items", label: "Eat Food", action: { id: "eat", label: "Eat", icon: "e", kind: "keys", keys: "e" } },
  { category: "Items", label: "Drink / Quaff", action: { id: "quaff", label: "Drink", icon: "q", kind: "keys", keys: "q" } },
  { category: "Items", label: "Read Scroll / Book", action: { id: "read", label: "Read", icon: "r", kind: "keys", keys: "r" } },
  { category: "Items", label: "Apply Tool", action: { id: "app", label: "Apply", icon: "a", kind: "keys", keys: "a" } },
  { category: "Items", label: "Dip Item", action: { id: "dip", label: "Dip", icon: "!", kind: "extcmd", extcmd: "dip" } },
  { category: "Items", label: "Wield Weapon", action: { id: "wield", label: "Wield", icon: "w", kind: "keys", keys: "w" } },
  { category: "Items", label: "Wear Armor", action: { id: "wear", label: "Wear", icon: "W", kind: "keys", keys: "W" } },
  { category: "Items", label: "Take Off Armor", action: { id: "takeoff", label: "Take Off", icon: "T", kind: "keys", keys: "T" } },
  { category: "Items", label: "Put On Ring/Amulet", action: { id: "puton", label: "Put On", icon: "P", kind: "keys", keys: "P" } },
  { category: "Items", label: "Remove Accessory", action: { id: "remacc", label: "Remove", icon: "R", kind: "keys", keys: "R" } },
  { category: "Items", label: "Quiver Ammo", action: { id: "quiv", label: "Quiver", icon: "Q", kind: "keys", keys: "Q" } },
  { category: "Items", label: "Rub Lamp / Stone", action: { id: "rub", label: "Rub", icon: "r", kind: "extcmd", extcmd: "rub" } },
  { category: "Items", label: "Invoke Artifact", action: { id: "invoke", label: "Invoke", icon: "I", kind: "extcmd", extcmd: "invoke" } },
  { category: "Items", label: "Loot Container", action: { id: "loot", label: "Loot", icon: "L", kind: "extcmd", extcmd: "loot" } },
  { category: "Items", label: "Empty Container", action: { id: "tip", label: "Tip", icon: "T", kind: "extcmd", extcmd: "tip" } },
  { category: "Items", label: "Drop Items", action: { id: "drop", label: "Drop", icon: "D", kind: "keys", keys: "D" } },
  { category: "Items", label: "Name / Call", action: { id: "call", label: "Call", icon: "C", kind: "keys", keys: "C" } },

  // Dungeon & Gods
  { category: "Dungeon", label: "Auto-Explore", action: { id: "exp", label: "Auto-Explore", icon: "*", kind: "auto_explore" } },
  { category: "Dungeon", label: "Rest 15 Turns", action: { id: "rest", label: "Rest", icon: "z", kind: "rest" } },
  { category: "Dungeon", label: "Search Nearby", action: { id: "search", label: "Search", icon: "s", kind: "keys", keys: "s" } },
  { category: "Dungeon", label: "Go to Stairs Down", action: { id: "goto_down", label: "Go to Stairs Down", icon: ">", kind: "goto_feature", featureKind: "stairs_down" } },
  { category: "Dungeon", label: "Go to Stairs Up", action: { id: "goto_up", label: "Go to Stairs Up", icon: "<", kind: "goto_feature", featureKind: "stairs_up" } },
  { category: "Dungeon", label: "Open Door", action: { id: "open", label: "Open", icon: "o", kind: "keys", keys: "o" } },
  { category: "Dungeon", label: "Close Door", action: { id: "close", label: "Close", icon: "c", kind: "keys", keys: "c" } },
  { category: "Dungeon", label: "Force Lock", action: { id: "force", label: "Force", icon: "F", kind: "extcmd", extcmd: "force" } },
  { category: "Dungeon", label: "Untrap", action: { id: "untrap", label: "Untrap", icon: "U", kind: "extcmd", extcmd: "untrap" } },
  { category: "Dungeon", label: "Pray to God", action: { id: "pray", label: "Pray", icon: "+", kind: "extcmd", extcmd: "pray" } },
  { category: "Dungeon", label: "Offer Sacrifice", action: { id: "offer", label: "Offer", icon: "O", kind: "extcmd", extcmd: "offer" } },
  { category: "Dungeon", label: "Pay Shopkeeper", action: { id: "pay", label: "Pay", icon: "p", kind: "keys", keys: "p" } },
  { category: "Dungeon", label: "Chat / Talk", action: { id: "chat", label: "Chat", icon: "c", kind: "extcmd", extcmd: "chat" } },
  { category: "Dungeon", label: "Engrave Floor", action: { id: "eng", label: "Engrave", icon: "E", kind: "keys", keys: "E" } },
  { category: "Dungeon", label: "Sit Down", action: { id: "sit", label: "Sit", icon: "S", kind: "extcmd", extcmd: "sit" } },
  { category: "Dungeon", label: "Wipe Face", action: { id: "wipe", label: "Wipe", icon: "w", kind: "extcmd", extcmd: "wipe" } },
  { category: "Dungeon", label: "Inspect Tile", action: { id: "glance", label: "Inspect", icon: ";", kind: "keys", keys: ";" } },

  // Hero & Journal
  { category: "Hero", label: "Skills / Enhance", action: { id: "enh", label: "Skills", icon: "E", kind: "extcmd", extcmd: "enhance" } },
  { category: "Hero", label: "Attributes", action: { id: "attrs", label: "Attributes", icon: "A", kind: "keys", keys: "\x18" } },
  { category: "Hero", label: "Dungeon Atlas & Stash", action: { id: "atlas", label: "Dungeon Atlas & Stash", icon: "M", kind: "help" } },
  { category: "Hero", label: "Discoveries", action: { id: "disc", label: "Discoveries", icon: "\\", kind: "keys", keys: "\\" } },
  { category: "Hero", label: "Dungeon Overview", action: { id: "over", label: "Overview", icon: "O", kind: "keys", keys: "\x0f" } },
  { category: "Hero", label: "Conducts", action: { id: "cond", label: "Conducts", icon: "C", kind: "extcmd", extcmd: "conduct" } },
  { category: "Hero", label: "Vanquished", action: { id: "vanq", label: "Vanquished", icon: "V", kind: "extcmd", extcmd: "vanquished" } },
  { category: "Hero", label: "Event Journal", action: { id: "chron", label: "Chronicle", icon: "v", kind: "keys", keys: "v" } },
  { category: "Hero", label: "Encyclopedia", action: { id: "enc", label: "Encyclopedia", icon: "/", kind: "keys", keys: "/" } },
  { category: "Hero", label: "Controls & Guide", action: { id: "help", label: "Controls & Guide", icon: "?", kind: "help" } },
  { category: "Hero", label: "Toggle Autopickup", action: { id: "auto", label: "Autopickup", icon: "@", kind: "keys", keys: "@" } },
  { category: "Hero", label: "Help Guide", action: { id: "help", label: "Help", icon: "?", kind: "keys", keys: "?" } },
  { category: "Hero", label: "Quit Run", action: { id: "quit", label: "Quit", icon: "Q", kind: "extcmd", extcmd: "quit" } },
];
