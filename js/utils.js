export function id(){return globalThis.crypto.randomUUID()}
export function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export function formatDate(s){if(!s)return '—';const [y,m,d]=s.split('-');return [d,m,y].join('/')}
export function clone(value){return structuredClone(value)}
