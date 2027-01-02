/**
 * Physical-key (`e.code`) fallback and IME composition guards so non-English
 * keyboard layouts (e.g. macOS Korean 2-Set producing "Process" or "ㄹ" on KeyF)
 * work seamlessly for NetHack gameplay controls without breaking text inputs.
 */

export interface KeyboardEventLike {
  key: string;
  code?: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  isComposing?: boolean;
  keyCode?: number;
}

export interface ResolvedKeyResult {
  key: string;
  mappedFromIme: boolean;
  isNonAscii: boolean;
}

const NAMED_CONTROL_KEYS = new Set([
  "Escape",
  "Enter",
  "Tab",
  "Backspace",
  "Delete",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
]);

const DIGIT_SHIFT_MAP: Record<string, string> = {
  "0": ")",
  "1": "!",
  "2": "@",
  "3": "#",
  "4": "$",
  "5": "%",
  "6": "^",
  "7": "&",
  "8": "*",
  "9": "(",
};

const PUNCT_CODE_MAP: Record<string, [string, string]> = {
  Space: [" ", " "],
  Minus: ["-", "_"],
  Equal: ["=", "+"],
  BracketLeft: ["[", "{"],
  BracketRight: ["]", "}"],
  Backslash: ["\\", "|"],
  Semicolon: [";", ":"],
  Quote: ["'", '"'],
  Backquote: ["`", "~"],
  Comma: [",", "<"],
  Period: [".", ">"],
  Slash: ["/", "?"],
};

/**
 * Return true when a keydown event is an active IME composition commit (e.g., pressing
 * Enter to finalize a Korean Hangul syllable inside a Wish, Rename, or Filter input).
 */
export function isImeComposingCommit(ev: KeyboardEventLike): boolean {
  return Boolean(ev.isComposing) || ev.key === "Process" || ev.keyCode === 229;
}

/**
 * Map a physical `KeyboardEvent.code` to its US-QWERTY ASCII equivalent, respecting Shift.
 */
export function mapPhysicalCodeToAscii(code: string | undefined, shiftKey = false): string | null {
  if (!code) return null;
  if (code.length === 4 && code.startsWith("Key")) {
    const ch = code.charAt(3);
    if (ch >= "A" && ch <= "Z") {
      return shiftKey ? ch : ch.toLowerCase();
    }
  }
  if (code.length === 6 && code.startsWith("Digit")) {
    const d = code.charAt(5);
    if (d >= "0" && d <= "9") {
      return shiftKey ? DIGIT_SHIFT_MAP[d] || d : d;
    }
  }
  if (code.startsWith("Numpad") && code.length === 7) {
    const d = code.charAt(6);
    if (d >= "0" && d <= "9") return d;
  }
  const punct = PUNCT_CODE_MAP[code];
  if (punct) return shiftKey ? punct[1] : punct[0];
  return null;
}

/**
 * Resolve the effective ASCII gameplay key for a keydown event outside text inputs.
 * Preserves normal ASCII keys and named navigation keys, and transparently falls back
 * to `e.code` when an OS IME emits `"Process"` or a non-ASCII character such as `"ㄹ"`.
 */
export function resolveEffectiveKey(ev: KeyboardEventLike): ResolvedKeyResult {
  const raw = ev.key || "";
  if (NAMED_CONTROL_KEYS.has(raw)) {
    return { key: raw, mappedFromIme: false, isNonAscii: false };
  }
  if (raw.length === 1) {
    const cc = raw.charCodeAt(0);
    if (cc >= 0x20 && cc <= 0x7e) {
      return { key: raw, mappedFromIme: false, isNonAscii: false };
    }
    const mapped = mapPhysicalCodeToAscii(ev.code, Boolean(ev.shiftKey));
    if (mapped) {
      return { key: mapped, mappedFromIme: true, isNonAscii: true };
    }
    return { key: raw, mappedFromIme: false, isNonAscii: true };
  }
  if (raw === "Process" || raw === "Unidentified" || ev.isComposing || ev.keyCode === 229) {
    if (ev.code) {
      if (NAMED_CONTROL_KEYS.has(ev.code)) {
        return { key: ev.code, mappedFromIme: true, isNonAscii: true };
      }
      if (ev.code === "NumpadEnter") {
        return { key: "Enter", mappedFromIme: true, isNonAscii: true };
      }
      const numpadOp: Record<string, string> = {
        NumpadDecimal: ".",
        NumpadAdd: "+",
        NumpadSubtract: "-",
        NumpadDivide: "/",
        NumpadMultiply: "*",
      };
      if (numpadOp[ev.code]) {
        return { key: numpadOp[ev.code], mappedFromIme: true, isNonAscii: true };
      }
    }
    const mapped = mapPhysicalCodeToAscii(ev.code, Boolean(ev.shiftKey));
    if (mapped) {
      return { key: mapped, mappedFromIme: true, isNonAscii: true };
    }
    return { key: raw, mappedFromIme: false, isNonAscii: true };
  }
  return { key: raw, mappedFromIme: false, isNonAscii: false };
}
