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
      letter-spacing: 6px;
      text-align: center;
      outline: none;
      transition: border-color 0.2s;
    }
    input[type="text"]:focus {
      border-color: #00d4ff;
    }
    input[type="text"]::placeholder {
      letter-spacing: normal;
      font-size: 12px;
      color: #3c4043;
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
    .btn-danger {
      background: transparent;
      color: #f87171;
      border: 1px solid rgba(248,113,113,0.2);
    }
    .btn-danger:hover { background: rgba(248,113,113,0.05); }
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

    <div class="section" id="auth-section">
      <h2>Steam Guard Code</h2>
      <input type="text" id="code-input" placeholder="Enter code" maxlength="5" autocomplete="off" />
      <button class="btn-primary" id="submit-code" onclick="submitCode()">Submit</button>
    </div>

    <div class="section">
      <h2>Actions</h2>
      <button class="btn-danger" id="relogin-btn" onclick="forceRelogin()">Force Re-login</button>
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

    fetchStatus();
    setInterval(fetchStatus, 5000);
  </script>
</body>
</html>`;
