import { Hono } from "hono";
import SteamUser from "steam-user";
import { html } from "./ui";

const app = new Hono();

const client = new SteamUser({
  machineIdType: SteamUser.EMachineIDType.AccountNameGenerated,
  enablePicsCache: false,
  changelistUpdateInterval: 0,
  protocol: SteamUser.EConnectionProtocol.TCP,
  httpProxy: Bun.env.HTTP_PROXY || null,
  dataDirectory: "./data",
});

let isReady = false;
let readyMessage = "Initializing Steam client";
let loginAttempts = 0;
let loginTimeout: Timer | null = null;
let reconnectTimeout: Timer | null = null;
let connectionState = "disconnected";

const username = Bun.env.STEAM_USERNAME;
const password = Bun.env.STEAM_PASSWORD;
const recipientId = Bun.env.RECIPIENT_ID;

let pendingAuthCode: string | null = null;
let pendingTwoFactorCode: string | null = null;
let steamGuardCallback: ((code: string) => void) | null = null;
let steamGuardDomain: string | null = null;

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_TIMEOUT_MS = 30000;
const RECONNECT_DELAY_MS = 5000;

if (!username || !password || !recipientId) {
  console.error(
    "Missing required environment variables: STEAM_USERNAME, STEAM_PASSWORD, RECIPIENT_ID",
  );
  process.exit(1);
}

function clearLoginTimeout() {
  if (loginTimeout) {
    clearTimeout(loginTimeout);
    loginTimeout = null;
  }
}

function clearReconnectTimeout() {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
}

function attemptLogin(isRetry = false) {
  if (isRetry) {
    loginAttempts++;
    if (loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      console.error(`Failed after ${MAX_LOGIN_ATTEMPTS} attempts, waiting for manual intervention via /auth or /relogin`);
      readyMessage = `Failed after ${MAX_LOGIN_ATTEMPTS} attempts — use web UI to re-login`;
      return;
    }
  } else {
    loginAttempts = 0;
  }

  clearLoginTimeout();
  clearReconnectTimeout();

  const logOnOptions: any = {
    accountName: username,
    password: password,
  };

  if (pendingAuthCode && loginAttempts === 0) {
    console.log(`Using email Steam Guard code`);
    logOnOptions.authCode = pendingAuthCode;
    pendingAuthCode = null;
  }

  if (pendingTwoFactorCode && loginAttempts === 0) {
    console.log(`Using mobile authenticator code`);
    logOnOptions.twoFactorCode = pendingTwoFactorCode;
    pendingTwoFactorCode = null;
  }

  console.log(`Logging in as ${username}...`);

  loginTimeout = setTimeout(() => {
    console.error("Login timeout, retrying...");
    readyMessage = "Login timeout - retrying...";

    try {
      client.logOff();
    } catch (e) {}

    reconnectTimeout = setTimeout(() => {
      attemptLogin(true);
    }, RECONNECT_DELAY_MS);
  }, LOGIN_TIMEOUT_MS);

  try {
    client.logOn(logOnOptions);
  } catch (err) {
    console.error(
      "Login error:",
      err instanceof Error ? err.message : "Unknown",
    );
    readyMessage = `Login error: ${err instanceof Error ? err.message : "Unknown"}`;
  }
}

client.on("connecting", (host, port) => {
  connectionState = "connecting";
  readyMessage = "Connecting to Steam...";
});

client.on("connected", () => {
  connectionState = "connected";
  readyMessage = "Connected, authenticating...";
});

client.on("loggedOn", (details) => {
  clearLoginTimeout();
  clearReconnectTimeout();

  console.log(`Logged into Steam as ${details.client_supplied_steamid}`);

  connectionState = "logged_in";
  isReady = true;
  readyMessage = "Ready";
  loginAttempts = 0;
});

client.on("steamGuard", (domain, callback) => {
  clearLoginTimeout();

  steamGuardCallback = callback;
  steamGuardDomain = domain || null;

  if (domain) {
    console.warn(`Steam Guard required: Email code needed (${domain})`);
    console.warn(`Submit code via POST /auth with {"code": "XXXXX"}`);
    readyMessage = `Waiting for email Steam Guard code (${domain})`;
  } else {
    console.warn(`Steam Guard required: Mobile authenticator code needed`);
    console.warn(`Submit code via POST /auth with {"code": "XXXXX"}`);
    readyMessage = "Waiting for mobile authenticator code";
  }

  isReady = false;
});

client.on("error", (err) => {
  clearLoginTimeout();

  console.error("Steam error:", err.message);

  isReady = false;
  readyMessage = `Error: ${err.message}`;

  if (
    err.eresult &&
    [
      SteamUser.EResult.ServiceUnavailable,
      SteamUser.EResult.TryAnotherCM,
      SteamUser.EResult.Busy,
    ].includes(err.eresult)
  ) {
    reconnectTimeout = setTimeout(() => {
      attemptLogin(true);
    }, RECONNECT_DELAY_MS);
  }
});

client.on("disconnected", (eresult, msg) => {
  clearLoginTimeout();

  console.warn("Disconnected from Steam");

  connectionState = "disconnected";
  isReady = false;
  readyMessage = "Disconnected from Steam";

  if (loginAttempts < MAX_LOGIN_ATTEMPTS) {
    console.log("Reconnecting...");
    reconnectTimeout = setTimeout(() => {
      attemptLogin(true);
    }, RECONNECT_DELAY_MS);
  }
});

client.on("webSession", (sessionID, cookies) => {});

client.on("loginKey", (key) => {
  console.log("Session saved");
});

if (Bun.env.DEBUG === "true") {
  client.on("debug", (msg) => {
    console.log(`DEBUG: ${msg}`);
  });
}

// Graceful shutdown handler
const shutdown = () => {
  console.log("\nShutting down...");
  clearLoginTimeout();
  clearReconnectTimeout();
  client.logOff();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

attemptLogin();

app.get("/", (c) => {
  return c.html(html);
});

app.post("/relogin", (c) => {
  console.log("Force re-login requested");
  isReady = false;
  loginAttempts = 0;
  readyMessage = "Re-login requested...";

  try {
    client.logOff();
  } catch (e) {}

  setTimeout(() => {
    attemptLogin();
  }, 1000);

  return c.json({ success: true, message: "Re-login initiated" });
});

app.get("/health", (c) => {
  const status = {
    ready: isReady,
    message: readyMessage,
    loginAttempts,
    timestamp: new Date().toISOString(),
    uptime: performance.now() / 1000,
    steamId: client.steamID?.getSteamID64() || null,
    limitations: client.limitations || null,
  };

  return c.json(status, isReady ? 200 : 503);
});

app.post("/auth", async (c) => {
  try {
    const body = await c.req.json();
    const code = body.code;

    if (!code) {
      console.log("Auth attempt missing code");
      return c.json(
        {
          success: false,
          error: "Missing code field",
        },
        400,
      );
    }

    console.log(`Received auth code: ${code.substring(0, 2)}***`);

    if (steamGuardCallback) {
      console.log("Submitting code to Steam Guard callback");
      steamGuardCallback(code);
      steamGuardCallback = null;
      steamGuardDomain = null;

      return c.json({
        success: true,
        message: "Code submitted, waiting for login",
      });
    }

    if (steamGuardDomain) {
      console.log("Storing email auth code for next login attempt");
      pendingAuthCode = code;
    } else {
      console.log("Storing mobile authenticator code for next login attempt");
      pendingTwoFactorCode = code;
    }

    console.log("Initiating login with provided code");
    attemptLogin();

    return c.json({
      success: true,
      message: "Code stored, attempting login",
    });
  } catch (err) {
    console.error("Auth endpoint error:", err);
    return c.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      },
      500,
    );
  }
});

app.post("/send", async (c) => {
  if (!isReady) {
    return c.json(
      {
        success: false,
        error: readyMessage,
        status: "not_ready",
      },
      503,
    );
  }

  try {
    const body = await c.req.json();
    const message = body.message || "No message provided";

    await new Promise<void>((resolve, reject) => {
      try {
        client.chatMessage(recipientId, message);
        setTimeout(() => resolve(), 100);
      } catch (err) {
        reject(err);
      }
    });

    console.log(
      `Message sent: ${message.substring(0, 60)}${message.length > 60 ? "..." : ""}`,
    );

    return c.json({
      success: true,
      message: "Message sent",
      recipient: recipientId,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Failed to send message:", err);

    return c.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
        status: "send_failed",
      },
      500,
    );
  }
});

const port = parseInt(Bun.env.PORT || "3001");

export default {
  port,
  fetch: app.fetch,
};

console.log(`Steam messaging gateway starting on port ${port}`);
