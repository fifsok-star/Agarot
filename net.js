// Co-op: połączenie bezpośrednie między graczami (WebRTC przez PeerJS). Gospodarz liczy potwory i przekazuje wiadomości.
const PRE = 'agarot-v2-', ABC = 'ABCDEFGHJKLMNPRSTUWXYZ23456789';
export const MAX = 4;
export const net = { on: false, host: false, id: 'h', code: '', peers: new Map(), conns: new Map(), cb: {}, peer: null, err: '' };
let lib; const load = () => lib ??= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('Nie wczytano biblioteki sieci')); document.head.append(s); });
export const possible = () => { try { const p = new RTCPeerConnection(); p.close(); return true; } catch { return false; } };
const mk = id => new Promise((ok, no) => { const p = new window.Peer(id, { debug: 0, ...(window.PEER_OPTS || {}) }); const t = setTimeout(() => { p.destroy(); no(new Error('Serwer połączeń nie odpowiada')); }, 12000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(e); net.cb.err?.(e); }); p.on('disconnected', () => { if (!p.destroyed) try { p.reconnect(); } catch { /* spróbuje przy następnym */ } }); });
const ERR = { 'peer-unavailable': 'Nie ma takiej drużyny. Sprawdź kod.', 'unavailable-id': 'Ten kod jest zajęty, spróbuj jeszcze raz.', 'browser-incompatible': 'Ta przeglądarka nie obsługuje co-opu.', network: 'Brak połączenia z serwerem.' };
export const why = e => ERR[e?.type] || e?.message || 'Nie udało się połączyć';
export async function hostGame() {
  await load(); let code = ''; for (let i = 0; i < 5; i++) code += ABC[Math.floor(Math.random() * ABC.length)]; const p = await mk(PRE + code); Object.assign(net, { on: true, host: true, id: 'h', code, peer: p }); let n = 0;
  p.on('connection', c => { c.on('open', () => { if (net.conns.size >= MAX - 1) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; } const id = 'p' + (++n); c.pid = id; net.conns.set(id, c); c.send({ t: 'id', id }); }); c.on('data', m => { if (!c.pid || !m || typeof m.t !== 'string') return; if (m.all) for (const [k, o] of net.conns) if (k !== c.pid) o.send({ ...m, from: c.pid }); if (m.to && m.to !== 'h') { net.conns.get(m.to)?.send({ ...m, from: c.pid }); return; } net.cb.msg?.(c.pid, m); }); const bye = () => { if (c.pid && net.conns.delete(c.pid)) { net.cb.leave?.(c.pid); send({ t: 'bye', id: c.pid }); } }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
  return code;
}
export async function joinGame(code) {
  await load(); const p = await mk(undefined); net.peer = p; return new Promise((ok, no) => {
    const c = p.connect(PRE + code.trim().toUpperCase(), { reliable: true, serialization: 'json' }), t = setTimeout(() => { p.destroy(); no(new Error('Gospodarz nie odpowiada')); }, 15000); p.on('error', e => { clearTimeout(t); no(e); });
    const bye = () => { if (net.on) { leave(); net.cb.lost?.(); } }; c.on('close', bye); c.on('iceStateChanged', s => { if (s === 'failed') bye(); });
    c.on('data', m => { if (m.t === 'full') { clearTimeout(t); no(new Error('Drużyna jest pełna (4 osoby)')); return; } if (m.t === 'id') { clearTimeout(t); Object.assign(net, { on: true, host: false, id: m.id, code: code.trim().toUpperCase() }); net.conns.set('h', c); ok(m.id); return; } net.cb.msg?.(m.from || 'h', m); });
  });
}
export function leave() { net.on = false; for (const c of net.conns.values()) try { c.close(); } catch { /* już zamknięte */ } net.conns.clear(); net.peers.clear(); try { net.peer?.destroy(); } catch { /* już zamknięte */ } Object.assign(net, { host: false, id: 'h', code: '', peer: null }); }
// Do wszystkich
export function send(m) { if (!net.on) return; if (net.host) for (const c of net.conns.values()) { if (c.open) c.send({ from: 'h', ...m }); } else { const c = net.conns.get('h'); if (c?.open) c.send({ ...m, all: 1 }); } }
// Do jednego gracza (h to gospodarz)
export function sendTo(id, m) { if (!net.on || id === net.id) return; if (net.host) net.conns.get(id)?.send({ from: 'h', ...m }); else { const c = net.conns.get('h'); if (c?.open) c.send(id === 'h' ? m : { ...m, to: id }); } }
