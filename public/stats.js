'use strict';

const params = new URLSearchParams(location.search);
const code = params.get('code');

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function renderBars(containerId, rows) {
  const el = document.getElementById(containerId);
  if (!rows.length) {
    el.innerHTML = '<p class="muted">No data yet.</p>';
    return;
  }
  const max = Math.max(...rows.map((r) => r.count));
  el.innerHTML = rows
    .map((r) => {
      const pct = max ? (r.count / max) * 100 : 0;
      return `<div class="bar-row">
        <span class="name" title="${escapeHtml(r.label)}">${escapeHtml(r.label)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${pct}%"></span></span>
        <span class="count">${r.count}</span>
      </div>`;
    })
    .join('');
}

function renderTimeline(rows) {
  const el = document.getElementById('timeline');
  if (!rows.length) {
    el.innerHTML = '<p class="muted">No clicks yet.</p>';
    return;
  }
  const max = Math.max(...rows.map((r) => r.count));
  el.innerHTML = rows
    .map((r) => {
      const h = max ? (r.count / max) * 100 : 0;
      const label = r.day.slice(5); // MM-DD
      return `<div class="col" title="${r.day}: ${r.count} clicks">
        <div class="bar" style="height:${h}%"></div>
        <div class="day">${label}</div>
      </div>`;
    })
    .join('');
}

function fmtDateTime(iso) {
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

async function load() {
  if (!code) {
    document.getElementById('not-found').hidden = false;
    return;
  }

  const res = await fetch(`/api/stats/${encodeURIComponent(code)}`);
  if (!res.ok) {
    document.getElementById('not-found').hidden = false;
    return;
  }
  const data = await res.json();

  document.getElementById('title').textContent = `/${data.code}`;
  document.getElementById('subtitle').innerHTML =
    `→ <a href="${escapeHtml(data.target_url)}" target="_blank" rel="noopener">${escapeHtml(data.target_url)}</a>`;

  document.getElementById('total-clicks').textContent = data.total_clicks;
  document.getElementById('unique-days').textContent = data.timeline.length;
  document.getElementById('top-referrer').textContent =
    data.referrers[0] ? data.referrers[0].label : '—';
  document.getElementById('top-browser').textContent =
    data.browsers[0] ? data.browsers[0].label : '—';

  renderTimeline(data.timeline);
  renderBars('bd-browsers', data.browsers);
  renderBars('bd-os', data.os);
  renderBars('bd-devices', data.devices);
  renderBars('bd-referrers', data.referrers);

  document.getElementById('recent-body').innerHTML = data.recent.length
    ? data.recent
        .map(
          (c) => `<tr>
            <td class="muted">${fmtDateTime(c.clicked_at)}</td>
            <td>${escapeHtml(c.referrer || 'direct')}</td>
            <td>${escapeHtml(c.browser)}</td>
            <td>${escapeHtml(c.os)}</td>
            <td>${escapeHtml(c.device)}</td>
          </tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="muted center">No clicks recorded yet.</td></tr>';

  document.getElementById('content').hidden = false;
}

load();
