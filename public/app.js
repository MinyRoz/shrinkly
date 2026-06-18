'use strict';

const form = document.getElementById('shorten-form');
const urlInput = document.getElementById('url');
const customInput = document.getElementById('custom');
const errorEl = document.getElementById('error');
const resultEl = document.getElementById('result');
const shortLink = document.getElementById('short-link');
const copyBtn = document.getElementById('copy-btn');
const linksBody = document.getElementById('links-body');
const refreshBtn = document.getElementById('refresh-btn');

document.getElementById('origin-prefix').textContent =
  location.host + '/';

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  resultEl.hidden = true;

  try {
    const res = await fetch('/api/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: urlInput.value,
        customCode: customInput.value.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');

    shortLink.textContent = data.shortUrl;
    shortLink.href = data.shortUrl;
    resultEl.hidden = false;
    form.reset();
    loadLinks();
  } catch (err) {
    showError(err.message);
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shortLink.textContent);
    copyBtn.textContent = 'Copied!';
    setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
  } catch {
    /* clipboard may be blocked; ignore */
  }
});

refreshBtn.addEventListener('click', loadLinks);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function fmtDate(iso) {
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

async function loadLinks() {
  const res = await fetch('/api/links');
  const links = await res.json();

  if (!links.length) {
    linksBody.innerHTML =
      '<tr><td colspan="5" class="muted center">No links yet — create one above.</td></tr>';
    return;
  }

  linksBody.innerHTML = links
    .map((l) => {
      const short = `${location.host}/${l.code}`;
      return `<tr>
        <td><a href="/${encodeURIComponent(l.code)}" target="_blank" rel="noopener">/${escapeHtml(l.code)}</a></td>
        <td class="target" title="${escapeHtml(l.target_url)}">${escapeHtml(l.target_url)}</td>
        <td><span class="clicks-badge">${l.clicks}</span></td>
        <td class="muted">${fmtDate(l.created_at)}</td>
        <td><a href="/stats.html?code=${encodeURIComponent(l.code)}">Analytics →</a></td>
      </tr>`;
    })
    .join('');
}

loadLinks();
