'use strict';
/* Switching, hiding, PIN locks, export, eject and import. Everything happens on this device. */
const Accounts = (() => {
  const A = AcctCore;

  function create(ctx) {          // ctx: { h, data, save, toast, me, open(id, view), signOut(), refresh() }
    const { h, data, save, toast } = ctx;
    const tries = {};             // wrong-PIN counts, per account, until the page closes

    function modal(title, ...body) {
      const box = h('dialog', { onclose: () => box.remove() }, h('h2', {}, title), body);
      document.body.append(box);
      box.showModal();
      return box;
    }
    const cancel = (box, label = 'Cancel') => h('button', { type: 'button', class: 'btn', onclick: () => box.close() }, label);
    const face = (a, blur) => h('span', { class: 'face small' + (blur ? ' blur' : ''), style: `border-color:${a.banner || A.BANNERS[0]}` }, a.face || A.AVATARS[0]);

    /* ---------- PIN ---------- */
    async function hashPin(pin, salt) {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 200000 }, key, 256);
      return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
    }
    const pinInput = label => h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', minlength: 4, maxlength: 12, 'aria-label': label, placeholder: label });

    // Runs `then` straight away for an open account, and only after the right PIN for a locked one.
    function unlock(acct, why, then) {
      if (!A.isLocked(acct)) return void then();
      const pin = pinInput('PIN'), err = h('p', { class: 'err' });
      const submit = async e => {
        e.preventDefault();
        const state = tries[acct.id] ||= {};
        const right = state.until > Date.now() ? false : await hashPin(pin.value, acct.pin.salt) === acct.pin.hash;
        const r = A.gate(state, right, Date.now());
        if (r.ok) { box.close(); return void then(); }
        err.textContent = r.wait ? `Too many tries. Wait ${r.wait} seconds.` : 'Wrong PIN. Screeching it will not help.';
        pin.select();
      };
      const box = modal(`${why} ${acct.handle}`, h('form', { onsubmit: submit }, pin, err, h('button', { class: 'btn primary' }, 'Unlock'), h('button', { type: 'button', class: 'btn', onclick: () => box.close() }, 'Cancel')));
    }

    function setPin(acct) {
      const one = pinInput('New PIN, 4 to 12 characters'), two = pinInput('Type it again'), err = h('p', { class: 'err' });
      const submit = async e => {
        e.preventDefault();
        if (one.value.length < 4) return void (err.textContent = 'At least 4 characters.');
        if (one.value !== two.value) return void (err.textContent = 'Those do not match.');
        const salt = crypto.randomUUID();
        acct.pin = { salt, hash: await hashPin(one.value, salt) };
        acct.hidden = false;                    // a locked account is never hidden
        save(); box.close(); ctx.refresh();
        toast('Locked. There is no recovery, because there is no support team.');
      };
      const box = modal('Set a PIN', h('p', { class: 'fine' }, 'It keeps someone at this device from opening the account. It does not encrypt anything.'),
        h('form', { onsubmit: submit }, one, two, err, h('button', { class: 'btn primary' }, 'Set PIN'), h('button', { type: 'button', class: 'btn', onclick: () => box.close() }, 'Cancel')));
    }
    const removePin = acct => unlock(acct, 'Remove the PIN from', () => { delete acct.pin; save(); ctx.refresh(); toast('PIN removed.'); });

    /* ---------- switch ---------- */
    const switchTo = (acct, view = 'home') => unlock(acct, 'Open', () => ctx.open(acct.id, view));

    /* ---------- hide ---------- */
    function hide(acct) {
      if (!A.canHide(data.accounts, acct)) return toast(A.isLocked(acct) ? 'Accounts with a PIN cannot be hidden.' : 'Keep at least one account showing.');
      const box = modal(`Hide ${acct.handle}?`,
        h('p', {}, 'It leaves the account list. Nothing is deleted. Bring it back from Settings, under Hidden accounts, in any account. Hiding is tidying, not a lock.'),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => {
          box.close();
          acct.hidden = true;
          save();
          toast(`${acct.handle} is hidden. Nobody was looking anyway.`);
          if (data.current === acct.id) ctx.signOut(); else ctx.refresh();
        } }, 'Hide'), h('button', { class: 'btn', onclick: () => box.close() }, 'Cancel')));
    }
    const unhide = acct => unlock(acct, 'Show', () => { delete acct.hidden; save(); ctx.refresh(); toast(`${acct.handle} is back on the list.`); });

    /* ---------- export and eject ---------- */
    function download(name, textBody) {
      const link = h('a', { href: URL.createObjectURL(new Blob([textBody], { type: 'application/json' })), download: name });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    }
    function writeFile(acct) {
      const body = JSON.stringify(A.buildExport(acct)), name = A.fileName(acct.handle);
      if (!A.parseExport(body).ok) return null;       // never offer to remove anything behind a file that will not read back
      download(name, body);
      return { name, body };
    }
    const exportCopy = acct => unlock(acct, 'Export', () => {
      const f = writeFile(acct);
      toast(f ? `Saved ${f.name}. A copy of everything nobody saw.` : 'The file did not check out, so it was not saved.');
    });

    function remove(acct) {
      data.accounts = data.accounts.filter(a => a.id !== acct.id);
      delete tries[acct.id];
      save();
      if (data.current === acct.id) ctx.signOut(); else ctx.refresh();
    }
    const eject = acct => unlock(acct, 'Eject', () => {
      const body = h('div');
      const box = modal(`Eject ${acct.handle}`, body);
      body.append(
        h('p', {}, 'First your channel and past broadcasts are saved to a file and the file is checked. Then the account can leave this device. Import the file to bring it back.'),
        h('p', { class: 'fine' }, 'The file is not encrypted and does not include your PIN.'),
        h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => {
          const f = writeFile(acct);
          if (!f) return toast('The file did not check out, so nothing was changed.');
          const sure = h('input', { type: 'checkbox', onchange: () => { go.disabled = !sure.checked; } });
          const go = h('button', { class: 'btn danger', disabled: true, onclick: () => { box.close(); remove(acct); toast(`${acct.handle} was ejected.`); } }, 'Remove from this device');
          body.replaceChildren(
            h('p', {}, h('b', {}, f.name), ' should now be in your downloads. Look before you go on.'),
            h('label', { class: 'check' }, sure, 'I have the file and I know where it is'),
            h('div', { class: 'row' }, go, h('button', { class: 'btn', onclick: () => download(f.name, f.body) }, 'Save again'), cancel(box, 'Keep the account')));
        } }, 'Save my data'), cancel(box)));
    });
    const destroy = acct => unlock(acct, 'Delete', () => {
      const box = modal(`Delete ${acct.handle}?`, h('p', {}, 'This removes the account and its past broadcasts. No file is saved. Nobody will notice.'),
        h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: () => { box.close(); remove(acct); } }, 'Delete'), h('button', { class: 'btn', onclick: () => box.close() }, 'Cancel')));
    });

    /* ---------- import ---------- */
    async function read(file) {
      if (!file) return;
      if (file.size > A.MAX_FILE) return toast('That file is too big.');
      let r;
      try { r = A.parseExport(await file.text()); } catch { return toast('Could not read that file.'); }
      if (!r.ok) return toast(r.error);
      const name = h('input', { value: A.freeHandle(data.accounts, r.account.handle), maxlength: 20, 'aria-label': 'Streamer name' }), err = h('p', { class: 'err' });
      const submit = e => {
        e.preventDefault();
        const handle = name.value.trim();
        if (!A.HANDLE.test(handle)) return void (err.textContent = '1 to 20 letters, numbers or underscores.');
        if (A.taken(data.accounts, handle)) return void (err.textContent = 'You already took that name. Great taste.');
        const id = crypto.randomUUID();
        data.accounts.push({ ...r.account, handle, id });
        save(); box.close(); ctx.open(id, 'home');
        toast(`Welcome back, ${handle}. Nobody noticed you left.`);
      };
      const box = modal('Import account', h('p', {}, `${r.account.streams.length} past broadcasts, saved ${r.exportedAt.slice(0, 10) || 'at some point'}.`),
        h('form', { onsubmit: submit }, h('label', {}, 'Streamer name', name), err, h('button', { class: 'btn primary' }, 'Import'), h('button', { type: 'button', class: 'btn', onclick: () => box.close() }, 'Cancel')));
    }
    function importButton() {
      const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Account file', onchange: () => { const f = file.files[0]; file.value = ''; read(f); } });
      return [h('button', { type: 'button', class: 'btn', onclick: () => file.click() }, 'Import account'), file];
    }

    /* ---------- menus ---------- */
    // What you can do to one account: the ⋯ button, or a right click, on its row.
    function actions(acct) {
      const item = (label, fn, off) => h('button', { class: 'btn', disabled: off, onclick: () => { box.close(); fn(); } }, label);
      const box = modal(acct.handle, h('div', { class: 'stack' },
        item('Open', () => switchTo(acct)),
        item('See channel', () => switchTo(acct, 'channel')),
        item(A.isLocked(acct) ? 'Hide (not for accounts with a PIN)' : 'Hide', () => hide(acct), !A.canHide(data.accounts, acct)),
        item('Eject', () => eject(acct)),
        h('button', { class: 'btn', onclick: () => box.close() }, 'Cancel')));
    }
    const row = (acct, after) => h('div', { class: 'acct', oncontextmenu: e => { e.preventDefault(); after(); actions(acct); } },
      h('button', { class: 'btn who', onclick: () => { after(); switchTo(acct); } }, face(acct), h('span', {}, acct.handle), A.isLocked(acct) && h('span', { class: 'tag' }, 'PIN')),
      h('button', { class: 'btn', 'aria-label': `More for ${acct.handle}`, onclick: () => { after(); actions(acct); } }, '⋯'));

    // The menu behind your own name in the header.
    function menu() {
      const acct = ctx.me();
      const others = A.listed(data.accounts).filter(a => a.id !== acct.id);
      const body = h('div', { class: 'stack' });
      const box = modal(acct.handle, body);
      const item = (label, fn, cls = '') => h('button', { class: 'btn ' + cls, onclick: () => { box.close(); fn(); } }, label);
      body.append(
        item('My channel', () => ctx.open(acct.id, 'channel')),
        item('Settings', () => ctx.open(acct.id, 'settings')),
        others.length ? h('p', { class: 'muted' }, 'Switch account') : '',
        ...others.map(a => row(a, () => box.close())),
        item('Add account', () => ctx.signOut('new')),
        item('Log out', () => ctx.signOut()),
        item('Eject this account', () => eject(acct), 'danger'),
        h('button', { class: 'btn', onclick: () => box.close() }, 'Close'));
    }

    /* ---------- settings ---------- */
    function settings(acct) {
      const hid = A.hidden(data.accounts).filter(a => a.id !== acct.id);
      const card = (title, ...body) => h('section', { class: 'card' }, h('h2', {}, title), body);
      const button = (label, fn, cls = '') => h('button', { class: 'btn ' + cls, onclick: fn }, label);
      const blur = h('input', { type: 'checkbox', checked: acct.blurHidden, onchange: () => { acct.blurHidden = blur.checked; save(); ctx.refresh(); } });
      return h('main', { class: 'home' },
        card('PIN', h('p', {}, A.isLocked(acct) ? 'This account asks for its PIN before it opens.' : 'Optional. Ask for a PIN before this account opens.'),
          h('div', { class: 'row' }, button(A.isLocked(acct) ? 'Change PIN' : 'Set a PIN', () => unlock(acct, 'Change the PIN for', () => setPin(acct))), A.isLocked(acct) && button('Remove PIN', () => removePin(acct)))),
        card('Hide this account',
          acct.hidden ? [h('p', {}, 'This account is not on the list.'), button('Show on the list', () => unhide(acct))]
            : A.canHide(data.accounts, acct) ? [h('p', {}, 'Keep it off the account list on this device.'), button('Hide this account', () => hide(acct))]
              : h('p', { class: 'muted' }, A.isLocked(acct) ? 'Accounts with a PIN cannot be hidden.' : 'You need another account showing first.')),
        hid.length > 0 && card('Hidden accounts',
          h('label', { class: 'check' }, blur, 'Blur their names and pictures'),
          hid.map(a => h('div', { class: 'acct' }, h('span', { class: 'who' }, face(a, acct.blurHidden), h('span', { class: acct.blurHidden ? 'blur' : '' }, a.handle)),
            button('Open', () => switchTo(a)), button('Show on the list', () => unhide(a))))),
        card('Your data', h('p', {}, 'Export saves a copy. Eject saves a copy, then takes the account off this device. Delete just deletes.'),
          h('div', { class: 'row' }, button('Export', () => exportCopy(acct)), button('Eject', () => eject(acct)), button('Delete', () => destroy(acct), 'danger'))));
    }

    return { face, row, menu, settings, importButton, switchTo };
  }
  return { create };
})();
