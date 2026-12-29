// The songbook in the player's own Google Drive: a folder "Songbook" with songbook.json (the list: each tune and its files,
// { kind: chords | head | bassline | solo, by, file }) and a folder a song with its MusicXML files, named as convert.js says.
// Signs in as Slowdowner does (src/drive.js there) and with the SAME Google client ID, so files one app puts there the others
// may read. Scope drive.file: only files made with that client ID, nothing else in the Drive.
//   RP.songbook.connect(clientId) -> list() -> read(id) / save(name, text, id, into) / move(id, from, into) / folderFor(name)
(function () {
  const RP = (window.RP = window.RP || {}), API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
  const FOLDER = 'Songbook', SCOPE = 'https://www.googleapis.com/auth/drive.file', KEY = 'gdrive_client_id'; // (Slowdowner's key: on the same site it is there already)
  let token = null, folder = null;
  const clientId = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const gis = () => new Promise((ok, no) => {
    if (window.google && google.accounts && google.accounts.oauth2) return ok();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => no(Error('Could not load Google sign-in (offline?)')); document.head.appendChild(s);
  });
  async function connect(id) {
    id = (id || clientId()).trim(); if (!id) throw Error('No client ID');
    await gis();
    await new Promise((ok, no) => google.accounts.oauth2.initTokenClient({ client_id: id, scope: SCOPE,
      callback: (r) => { if (r.error) return no(Error(r.error)); token = r.access_token; folder = null; ok(); },
      error_callback: (e) => no(Error((e && e.type) || 'sign-in cancelled')) }).requestAccessToken({ prompt: '' }));
    try { localStorage.setItem(KEY, id); } catch (e) { /* private window */ }
  }
  async function api(url, o = {}) {
    if (!token) throw Error('Not connected');
    let r;
    for (let n = 0; ; n++) { // (many files in a row: Google may say "slow down", or fail for a moment. A new file is not sent twice after a failure: it may be there)
      r = await fetch(url, { ...o, headers: { ...(o.headers || {}), Authorization: 'Bearer ' + token } });
      const slow = r.status === 429 || (r.status === 403 && /rateLimit/i.test(await r.clone().text())) || (r.status >= 500 && o.method !== 'POST');
      if (!slow || n === 5) break;
      await new Promise((ok) => setTimeout(ok, 1000 * 2 ** n));
    }
    if (r.status === 401) { token = null; throw Error('The Drive session has ended: connect again'); }
    if (!r.ok) throw Error('Drive ' + r.status + ': ' + (await r.text()).slice(0, 200));
    return r;
  }
  const find = async (q) => {
    let out = [], page = '';
    do { const j = await (await api(`${API}?q=${encodeURIComponent(q + ' and trashed=false')}&fields=nextPageToken,files(id,name,mimeType,parents,modifiedTime)&orderBy=createdTime&pageSize=1000${page && '&pageToken=' + page}`)).json(); out = out.concat(j.files || []); page = j.nextPageToken || ''; } while (page);
    return out;
  };
  const FTYPE = 'application/vnd.google-apps.folder';
  const make = async (name, parent) => (await (await api(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: FTYPE, ...(parent ? { parents: [parent] } : {}) }) })).json()).id;
  let songs = null; // the songs' folders: [{ id, name }]
  async function ensure(only) { // the songbook's own folder. only: do not make one (for an app that only reads)
    if (folder) return folder;
    const f = (await find(`name='${FOLDER}' and mimeType='${FTYPE}'`))[0];
    if (!f && only) throw Error('There is no songbook in this Google Drive');
    return (folder = f ? f.id : await make(FOLDER));
  }
  // Every file: { id, name, in, at } (in: the folder it is in; at: when it was last changed)
  async function list(only) {
    const root = await ensure(only), top = await find(`'${root}' in parents`), some = [];
    songs = top.filter((f) => f.mimeType === FTYPE);
    for (let i = 0; i < songs.length; i += 40) some.push(find('(' + songs.slice(i, i + 40).map((f) => `'${f.id}' in parents`).join(' or ') + ')')); // (one question per 40 songs)
    return top.filter((f) => f.mimeType !== FTYPE).concat(...(await Promise.all(some))).map((f) => ({ id: f.id, name: f.name, in: (f.parents || [root])[0], at: f.modifiedTime }));
  }
  async function folderFor(name) { // a song's folder, made when it is not there
    if (!songs) await list();
    let f = songs.find((x) => x.name === name);
    if (!f) songs.push((f = { name, id: await make(name, await ensure()) }));
    return f.id;
  }
  const move = (id, from, into) => api(`${API}/${id}?addParents=${into}&removeParents=${from}&fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const read = async (id) => (await api(`${API}/${id}?alt=media`)).text();
  async function save(name, text, id, into) { // (id: the file to replace, Drive keeps the version before; into: the folder for a new one)
    const type = /\.json$/.test(name) ? 'application/json' : 'application/vnd.recordare.musicxml+xml';
    if (id) return (await (await api(`${UP}/${id}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': type }, body: text })).json()).id;
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify({ name, parents: [into || (await ensure())], mimeType: type })], { type: 'application/json' }));
    form.append('file', new Blob([text], { type }));
    return (await (await api(UP + '?uploadType=multipart&fields=id', { method: 'POST', body: form })).json()).id;
  }
  RP.songbook = { clientId, connect, connected: () => !!token, ensure, list, read, save, move, folderFor };
})();
