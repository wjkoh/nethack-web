/**
 * Zero-dependency localhost WebSocket bridge for Human + AI Co-op play.
 *
 * The browser tab remains the single authoritative source of truth for game state
 * and permissions ("observe" | "suggest" | "coplay"). The AI agent connects via
 * agent/coop-mcp-server.mjs and can never escalate its own permission mode.
 */

import crypto from "node:crypto";
import http from "node:http";

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const VALID_MODES = new Set(["observe", "suggest", "coplay"]);

function encodeWsFrame(opcode, payloadBuf) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

function sendWsText(socket, obj) {
  if (!socket || socket.destroyed || !socket.writable) return false;
  const buf = Buffer.from(JSON.stringify(obj), "utf8");
  socket.write(encodeWsFrame(0x1, buf));
  return true;
}

function createFrameDecoder(onMessage, onClose) {
  let buf = Buffer.alloc(0);
  return (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0];
      const b1 = buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buf.length < 4) return;
        payloadLen = buf.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buf.length < 10) return;
        payloadLen = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + payloadLen) return;

      const mask = masked ? buf.subarray(offset, offset + 4) : null;
      const dataStart = offset + maskLen;
      const payload = Buffer.from(buf.subarray(dataStart, dataStart + payloadLen));
      buf = buf.subarray(dataStart + payloadLen);

      if (mask) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= mask[i & 3];
        }
      }

      if (opcode === 0x8) {
        onClose();
        return;
      }
      if (opcode === 0x9) {
        // Ping -> Pong
        onMessage({ __pong: payload });
        continue;
      }
      if (opcode === 0x1) {
        try {
          onMessage(JSON.parse(payload.toString("utf8")));
        } catch {
          // ignore malformed JSON frames
        }
      }
    }
  };
}

export class CoopBridge {
  constructor() {
    this.server = null;
    this.port = 0;
    this.host = "127.0.0.1";
    this.browserSocket = null;
    this.mode = "observe";
    this.latestState = null;
    this.lastUpdatedAt = 0;
    this.nextRpcId = 1;
    this.pendingRpc = new Map();
  }

  start(port = 4176, host = "127.0.0.1") {
    this.host = host;
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        const url = (req.url || "/").split("?")[0];
        if (url === "/health" || url === "/api/status") {
          res.writeHead(200, {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
          });
          res.end(JSON.stringify(this.getStatus()));
          return;
        }
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("NetHack Co-op Bridge: connect WebSocket to /coop");
      });

      server.on("upgrade", (req, socket) => {
        const url = (req.url || "/").split("?")[0];
        const key = req.headers["sec-websocket-key"];
        if (url !== "/coop" || !key) {
          socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
          socket.destroy();
          return;
        }
        const accept = crypto
          .createHash("sha1")
          .update(String(key) + WS_GUID)
          .digest("base64");
        socket.write(
          "HTTP/1.1 101 Switching Protocols\r\n" +
            "Upgrade: websocket\r\n" +
            "Connection: Upgrade\r\n" +
            `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
        );

        // Replace any stale browser socket cleanly
        if (this.browserSocket && this.browserSocket !== socket) {
          this.detachBrowser("Replaced by new browser tab connection");
        }
        this.browserSocket = socket;
        this.mode = "observe";

        const decoder = createFrameDecoder(
          (msg) => {
            if (msg && msg.__pong) {
              if (!socket.destroyed && socket.writable) {
                socket.write(encodeWsFrame(0xa, msg.__pong));
              }
              return;
            }
            this.handleBrowserMessage(msg);
          },
          () => {
            if (this.browserSocket === socket) {
              this.detachBrowser("Browser disconnected");
            }
          }
        );

        socket.on("data", decoder);
        socket.on("close", () => {
          if (this.browserSocket === socket) {
            this.detachBrowser("Browser closed connection");
          }
        });
        socket.on("error", () => {
          if (this.browserSocket === socket) {
            this.detachBrowser("Browser socket error");
          }
        });

        sendWsText(socket, { type: "welcome", protocol: "nethack-coop-v1" });
      });

      server.on("error", reject);
      server.listen(port, host, () => {
        const addr = server.address();
        this.server = server;
        this.port = typeof addr === "object" && addr ? addr.port : port;
        resolve(`ws://${host}:${this.port}/coop`);
      });
    });
  }

  detachBrowser(reason) {
    const old = this.browserSocket;
    this.browserSocket = null;
    if (old && !old.destroyed) {
      try { old.destroy(); } catch {}
    }
    for (const [, p] of this.pendingRpc) {
      clearTimeout(p.timer);
      p.reject(new Error(reason));
    }
    this.pendingRpc.clear();
  }

  handleBrowserMessage(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "hello" || msg.type === "mode") {
      if (VALID_MODES.has(msg.mode)) {
        this.mode = msg.mode;
      }
      if (msg.state && typeof msg.state === "object") {
        this.latestState = msg.state;
        this.lastUpdatedAt = Date.now();
      }
      return;
    }
    if (msg.type === "state") {
      if (VALID_MODES.has(msg.mode)) {
        this.mode = msg.mode;
      }
      if (msg.state && typeof msg.state === "object") {
        this.latestState = msg.state;
        this.lastUpdatedAt = Date.now();
      }
      return;
    }
    if (msg.type === "rpc_result" && msg.id != null) {
      const pending = this.pendingRpc.get(msg.id);
      if (!pending) return;
      this.pendingRpc.delete(msg.id);
      clearTimeout(pending.timer);
      if (msg.mode && VALID_MODES.has(msg.mode)) {
        this.mode = msg.mode;
      }
      if (msg.state && typeof msg.state === "object") {
        this.latestState = msg.state;
        this.lastUpdatedAt = Date.now();
      }
      if (msg.error) {
        pending.reject(new Error(String(msg.error)));
      } else {
        pending.resolve(msg.result);
      }
    }
  }

  isConnected() {
    return Boolean(this.browserSocket && !this.browserSocket.destroyed && this.browserSocket.writable);
  }

  getStatus() {
    const hero = this.latestState?.hero || null;
    return {
      connected: this.isConnected(),
      ws_url: this.port ? `ws://${this.host}:${this.port}/coop` : null,
      mode: this.mode,
      last_updated_at: this.lastUpdatedAt || null,
      hero_summary: hero
        ? {
            name: hero.name,
            title: hero.title,
            dlvl: hero.dlvl,
            hp: hero.hp,
            hpMax: hero.hpMax,
            turn: hero.turn,
          }
        : null,
    };
  }

  callBrowser(method, params = {}, timeoutMs = 10000) {
    if (!this.isConnected()) {
      return Promise.reject(
        new Error(
          `No browser tab connected to ws://${this.host}:${this.port}/coop. Enable AI Co-op Bridge in Settings.`
        )
      );
    }
    return new Promise((resolve, reject) => {
      const id = this.nextRpcId++;
      const timer = setTimeout(() => {
        this.pendingRpc.delete(id);
        reject(new Error(`Browser co-op RPC timeout: ${method}`));
      }, timeoutMs);
      this.pendingRpc.set(id, { resolve, reject, timer });
      const ok = sendWsText(this.browserSocket, {
        type: "rpc",
        id,
        method,
        params,
      });
      if (!ok) {
        this.pendingRpc.delete(id);
        clearTimeout(timer);
        reject(new Error("Failed to send RPC to browser tab"));
      }
    });
  }

  async getVisibleState() {
    const res = await this.callBrowser("get_state", {});
    return res;
  }

  async suggestAction(args = {}) {
    if (!this.isConnected()) {
      throw new Error(
        `No browser tab connected to ws://${this.host}:${this.port}/coop. Enable AI Co-op Bridge in Settings.`
      );
    }
    if (this.mode === "observe") {
      throw new Error(
        "Browser is in Observe mode (read-only). Ask the player to switch the Co-op HUD pill to Suggest or Co-Play."
      );
    }
    return await this.callBrowser("suggest", {
      label: String(args.label || "AI Suggestion").slice(0, 80),
      reason: String(args.reason || "").slice(0, 220),
      keys: typeof args.keys === "string" ? args.keys.slice(0, 32) : "",
      path: Array.isArray(args.path) ? args.path.slice(0, 40) : undefined,
      target: args.target && typeof args.target === "object" ? args.target : undefined,
    });
  }

  async executeAction(args = {}) {
    if (!this.isConnected()) {
      throw new Error(
        `No browser tab connected to ws://${this.host}:${this.port}/coop. Enable AI Co-op Bridge in Settings.`
      );
    }
    if (this.mode !== "coplay") {
      throw new Error(
        `Browser is in ${this.mode} mode. Direct execution requires Co-Play mode; use suggest_action in Suggest mode.`
      );
    }
    const keys = String(args.keys ?? "");
    if (!keys) throw new Error("keys must be a non-empty string");
    return await this.callBrowser("act", {
      keys: keys.slice(0, 32),
      reason: String(args.reason || "").slice(0, 160),
    });
  }

  async respondPrompt(args = {}) {
    if (!this.isConnected()) {
      throw new Error(
        `No browser tab connected to ws://${this.host}:${this.port}/coop. Enable AI Co-op Bridge in Settings.`
      );
    }
    if (this.mode !== "coplay") {
      throw new Error(`Browser is in ${this.mode} mode. Answering prompts requires Co-Play mode.`);
    }
    return await this.callBrowser("respond_prompt", {
      answer: args.answer !== undefined ? String(args.answer) : undefined,
      cancel: Boolean(args.cancel),
    });
  }

  close() {
    this.detachBrowser("Co-op bridge shutting down");
    return new Promise((resolve) => {
      if (!this.server) return resolve();
      this.server.close(() => resolve());
    });
  }
}
