'use strict';

// A tiny, dependency-free User-Agent parser. It is intentionally simple:
// it recognises the common browsers / operating systems / device classes
// well enough for analytics, and falls back to "Unknown" otherwise.

function parseUserAgent(ua = '') {
  ua = String(ua);

  const browser =
    /Edg\//i.test(ua)                         ? 'Edge'    :
    /OPR\/|Opera/i.test(ua)                   ? 'Opera'   :
    /Chrome\//i.test(ua) && !/Chromium/i.test(ua) ? 'Chrome' :
    /Firefox\//i.test(ua)                     ? 'Firefox' :
    /Safari\//i.test(ua) && !/Chrome/i.test(ua) ? 'Safari' :
    /MSIE|Trident/i.test(ua)                  ? 'Internet Explorer' :
    'Unknown';

  const os =
    /Windows NT/i.test(ua)                    ? 'Windows' :
    /Mac OS X/i.test(ua) && !/iPhone|iPad/i.test(ua) ? 'macOS' :
    /Android/i.test(ua)                       ? 'Android' :
    /iPhone|iPad|iPod/i.test(ua)              ? 'iOS'     :
    /Linux/i.test(ua)                         ? 'Linux'   :
    'Unknown';

  const device =
    /iPad|Tablet/i.test(ua)                   ? 'Tablet'  :
    /Mobi|iPhone|Android.*Mobile/i.test(ua)   ? 'Mobile'  :
    'Desktop';

  return { browser, os, device };
}

module.exports = { parseUserAgent };
