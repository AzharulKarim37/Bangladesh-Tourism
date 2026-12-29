// Only allows paths on this site, so a crafted link cannot send users elsewhere after login.
export function safePath(value) {
  return typeof value === 'string' && /^\/(?!\/)[^\\\x00-\x1f]*$/.test(value) ? value : '/'
}
