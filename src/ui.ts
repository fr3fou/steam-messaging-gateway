export const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Steam Gateway</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Berkeley Mono', 'JetBrains Mono', 'SF Mono', monospace;
      background: #08090a;
      color: #e8eaed;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .container {
      width: 100%;
      max-width: 420px;
      padding: 24px;
    }
    h1 {
      font-size: 13px;
      font-weight: 600;
      color: #00d4ff;
      margin-bottom: 20px;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    .status-card {
      background: #0d0e10;
      border: 1px solid #1a1b1e;
      border-radius: 6px;
      padding: 14px;
      margin-bottom: 16px;
    }
    .status-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 0;
      font-size: 12px;
    }
    .status-row + .status-row {
      border-top: 1px solid #1a1b1e;
    }
    .status-label { color: #5f6368; }
    .status-value { color: #9aa0a6; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 8px;
      border-radius: 3px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge::before {
      content: '';
      width: 5px;
      height: 5px;
      border-radius: 50%;
    }
    .badge-ready { background: rgba(52,211,153,0.1); color: #34d399; }
    .badge-ready::before { background: #34d399; }
    .badge-waiting { background: rgba(251,191,36,0.1); color: #fbbf24; }
    .badge-waiting::before { background: #fbbf24; }
    .badge-error { background: rgba(248,113,113,0.1); color: #f87171; }
    .badge-error::before { background: #f87171; }

    .section {
      background: #0d0e10;
      border: 1px solid #1a1b1e;
      border-radius: 6px;
      padding: 14px;
      margin-bottom: 12px;
    }
    .section h2 {
      font-size: 10px;
      font-weight: 600;
      color: #5f6368;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-bottom: 10px;
    }
    input[type="text"] {
      width: 100%;
      padding: 10px 12px;
      background: #08090a;
      border: 1px solid #1a1b1e;
      border-radius: 4px;
      color: #e8eaed;
      font-size: 16px;
      font-family: 'Berkeley Mono', 'JetBrains Mono', 'SF Mono', monospace;
      outline: none;
      transition: border-color 0.2s;
    }
    input[type="text"]:focus {
      border-color: #00d4ff;
    }
    input[type="text"]::placeholder {
      font-size: 12px;
      color: #3c4043;
    }
    .code-input {
      letter-spacing: 6px;
      text-align: center;
    }
    .code-input::placeholder {
      letter-spacing: normal !important;
    }
    .msg-input {
      letter-spacing: normal;
      text-align: left;
    }
    button {
      width: 100%;
      padding: 9px;
      border: none;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      font-family: 'Berkeley Mono', 'JetBrains Mono', 'SF Mono', monospace;
      text-transform: uppercase;
      letter-spacing: 1px;
      cursor: pointer;
      transition: opacity 0.2s;
    }
    button:hover { opacity: 0.8; }
    button:disabled { opacity: 0.4; cursor: not-allowed; }
    .btn-primary {
      background: #00d4ff;
      color: #08090a;
      margin-top: 10px;
    }
    .btn-send {
      background: #34d399;
      color: #08090a;
      margin-top: 10px;
    }
    .btn-danger {
      background: transparent;
      color: #f87171;
      border: 1px solid rgba(248,113,113,0.2);
    }
    .btn-danger:hover { background: rgba(248,113,113,0.05); }
    .btn-inline {
      width: auto;
      display: inline-block;
      padding: 4px 10px;
      font-size: 10px;
      margin-top: 0;
    }
    .chat-log {
      max-height: 200px;
      overflow-y: auto;
      margin-bottom: 10px;
      border: 1px solid #1a1b1e;
      border-radius: 4px;
      background: #08090a;
    }
    .chat-log:empty { display: none; }
    .chat-msg {
      padding: 8px 10px;
      font-size: 11px;
      border-bottom: 1px solid #1a1b1e;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px;
    }
    .chat-msg:last-child { border-bottom: none; }
    .chat-msg-text { color: #e8eaed; flex: 1; word-break: break-word; }
    .chat-msg-time { color: #3c4043; font-size: 10px; white-space: nowrap; }
    .chat-msg-status { font-size: 10px; white-space: nowrap; }
    .chat-msg-ok { color: #34d399; }
    .chat-msg-err { color: #f87171; }
    .toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      padding: 8px 16px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      font-family: 'Berkeley Mono', 'JetBrains Mono', 'SF Mono', monospace;
      opacity: 0;
      transition: opacity 0.3s;
      pointer-events: none;
    }
    .toast.show { opacity: 1; }
    .toast-success { background: rgba(52,211,153,0.15); color: #34d399; border: 1px solid rgba(52,211,153,0.2); }
    .toast-error { background: rgba(248,113,113,0.15); color: #f87171; border: 1px solid rgba(248,113,113,0.2); }
  </style>
</head>
<body>
  <div class="container">
    <h1>Steam Gateway</h1>

    <div class="status-card" id="status-card">
      <div class="status-row">
        <span class="status-label">Status</span>
        <span id="status-badge" class="badge badge-waiting">loading</span>
      </div>
      <div class="status-row">
        <span class="status-label">Message</span>
        <span id="status-message" class="status-value">—</span>
      </div>
      <div class="status-row">
        <span class="status-label">Steam ID</span>
        <span id="status-steamid" class="status-value">—</span>
      </div>
      <div class="status-row">
        <span class="status-label">Uptime</span>
        <span id="status-uptime" class="status-value">—</span>
      </div>
    </div>

    <div class="section" id="chat-section">
      <h2>Send Message</h2>
      <div class="chat-log" id="chat-log"></div>
      <input type="text" id="msg-input" class="msg-input" placeholder="Type a message..." autocomplete="off" />
      <button class="btn-send" id="send-btn" onclick="sendMessage()">Send</button>
    </div>

    <div class="section" id="auth-section">
      <h2>Steam Guard Code</h2>
      <input type="text" id="code-input" class="code-input" placeholder="Enter code" maxlength="5" autocomplete="off" />
      <button class="btn-primary" id="submit-code" onclick="submitCode()">Submit</button>
    </div>

    <div class="section">
      <h2>Actions</h2>
      <button class="btn-danger" id="relogin-btn" onclick="forceRelogin()">Force Re-login</button>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    let isReady = false;

    function showToast(msg, type) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.className = 'toast show toast-' + type;
      setTimeout(() => t.className = 'toast', 3000);
    }

    function formatUptime(seconds) {
      if (seconds < 60) return Math.floor(seconds) + 's';
      if (seconds < 3600) return Math.floor(seconds / 60) + 'm ' + Math.floor(seconds % 60) + 's';
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      return h + 'h ' + m + 'm';
    }

    function formatTime(date) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    function addChatMessage(text, success) {
      const log = document.getElementById('chat-log');
      const div = document.createElement('div');
      div.className = 'chat-msg';
      div.innerHTML =
        '<span class="chat-msg-text">' + text.replace(/</g, '&lt;') + '</span>' +
        '<span class="chat-msg-time">' + formatTime(new Date()) + '</span>' +
        '<span class="chat-msg-status ' + (success ? 'chat-msg-ok' : 'chat-msg-err') + '">' +
        (success ? '✓' : '✗') + '</span>';
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    async function fetchStatus() {
      try {
        const res = await fetch('/health');
        const data = await res.json();

        isReady = data.ready;

        const badge = document.getElementById('status-badge');
        if (data.ready) {
          badge.textContent = 'ready';
          badge.className = 'badge badge-ready';
        } else if (data.message?.includes('Waiting for')) {
          badge.textContent = 'auth needed';
          badge.className = 'badge badge-waiting';
        } else {
          badge.textContent = 'offline';
          badge.className = 'badge badge-error';
        }

        document.getElementById('status-message').textContent = data.message || '—';
        document.getElementById('status-steamid').textContent = data.steamId || '—';
        document.getElementById('status-uptime').textContent = data.uptime ? formatUptime(data.uptime) : '—';

        document.getElementById('send-btn').disabled = !data.ready;
        document.getElementById('msg-input').disabled = !data.ready;
      } catch (e) {
        document.getElementById('status-badge').textContent = 'unreachable';
        document.getElementById('status-badge').className = 'badge badge-error';
        document.getElementById('send-btn').disabled = true;
        document.getElementById('msg-input').disabled = true;
      }
    }

    async function sendMessage() {
      const input = document.getElementById('msg-input');
      const msg = input.value.trim();
      if (!msg) return;

      const btn = document.getElementById('send-btn');
      btn.disabled = true;

      try {
        const res = await fetch('/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg }),
        });
        const data = await res.json();
        addChatMessage(msg, data.success);
        if (data.success) {
          input.value = '';
        } else {
          showToast(data.error || 'Failed to send', 'error');
        }
      } catch (e) {
        addChatMessage(msg, false);
        showToast('Request failed', 'error');
      } finally {
        btn.disabled = !isReady;
        input.focus();
      }
    }

    async function submitCode() {
      const input = document.getElementById('code-input');
      const code = input.value.trim();
      if (!code) return;

      const btn = document.getElementById('submit-code');
      btn.disabled = true;
      btn.textContent = 'Submitting...';

      try {
        const res = await fetch('/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        const data = await res.json();
        if (data.success) {
          showToast('Code submitted', 'success');
          input.value = '';
          setTimeout(fetchStatus, 2000);
        } else {
          showToast(data.error || 'Failed', 'error');
        }
      } catch (e) {
        showToast('Request failed', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Submit';
      }
    }

    async function forceRelogin() {
      const btn = document.getElementById('relogin-btn');
      btn.disabled = true;
      btn.textContent = 'Re-logging in...';

      try {
        const res = await fetch('/relogin', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          showToast('Re-login initiated', 'success');
          setTimeout(fetchStatus, 3000);
        } else {
          showToast(data.error || 'Failed', 'error');
        }
      } catch (e) {
        showToast('Request failed', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Force Re-login';
      }
    }

    document.getElementById('code-input').addEventListener('input', (e) => {
      if (e.target.value.length === 5) submitCode();
    });

    document.getElementById('code-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitCode();
    });

    document.getElementById('msg-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendMessage();
    });

    fetchStatus();
    setInterval(fetchStatus, 5000);
  </script>
</body>
</html>`;
