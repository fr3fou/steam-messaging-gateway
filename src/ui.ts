export const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Steam Gateway</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #1b2838;
      color: #c7d5e0;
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
      font-size: 18px;
      font-weight: 600;
      color: #66c0f4;
      margin-bottom: 20px;
      letter-spacing: 0.5px;
    }
    .status-card {
      background: #171a21;
      border: 1px solid #2a475e;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 20px;
    }
    .status-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 0;
      font-size: 13px;
    }
    .status-row + .status-row {
      border-top: 1px solid #2a475e;
    }
    .status-label { color: #8f98a0; }
    .status-value { font-weight: 500; }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge-ready { background: #4c6b22; color: #a4d007; }
    .badge-waiting { background: #5c4a1e; color: #f5a623; }
    .badge-error { background: #5c1e1e; color: #f45050; }

    .section {
      background: #171a21;
      border: 1px solid #2a475e;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 16px;
    }
    .section h2 {
      font-size: 13px;
      font-weight: 600;
      color: #8f98a0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 12px;
    }
    input[type="text"] {
      width: 100%;
      padding: 10px 12px;
      background: #1b2838;
      border: 1px solid #2a475e;
      border-radius: 6px;
      color: #c7d5e0;
      font-size: 16px;
      font-family: monospace;
      letter-spacing: 4px;
      text-align: center;
      outline: none;
      transition: border-color 0.2s;
    }
    input[type="text"]:focus {
      border-color: #66c0f4;
    }
    input[type="text"]::placeholder {
      letter-spacing: normal;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 13px;
    }
    button {
      width: 100%;
      padding: 10px;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.2s;
    }
    button:hover { opacity: 0.85; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary {
      background: #1a9fff;
      color: #fff;
      margin-top: 10px;
    }
    .btn-danger {
      background: #5c1e1e;
      color: #f45050;
      border: 1px solid #7a2a2a;
    }
    .toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      opacity: 0;
      transition: opacity 0.3s;
      pointer-events: none;
    }
    .toast.show { opacity: 1; }
    .toast-success { background: #4c6b22; color: #a4d007; }
    .toast-error { background: #5c1e1e; color: #f45050; }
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

    <div class="section" id="auth-section">
      <h2>Steam Guard Code</h2>
      <input type="text" id="code-input" placeholder="Enter code" maxlength="5" autocomplete="off" />
      <button class="btn-primary" id="submit-code" onclick="submitCode()">Submit Code</button>
    </div>

    <div class="section">
      <h2>Force Re-login</h2>
      <button class="btn-danger" id="relogin-btn" onclick="forceRelogin()">Re-login</button>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script>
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

    async function fetchStatus() {
      try {
        const res = await fetch('/health');
        const data = await res.json();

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
      } catch (e) {
        document.getElementById('status-badge').textContent = 'unreachable';
        document.getElementById('status-badge').className = 'badge badge-error';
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
        btn.textContent = 'Submit Code';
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
        btn.textContent = 'Re-login';
      }
    }

    // Auto-submit on 5 chars
    document.getElementById('code-input').addEventListener('input', (e) => {
      if (e.target.value.length === 5) submitCode();
    });

    // Enter key
    document.getElementById('code-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitCode();
    });

    fetchStatus();
    setInterval(fetchStatus, 5000);
  </script>
</body>
</html>`;
