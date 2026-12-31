/* Blue Blade - sincronizacao com Supabase (compartilha cadastros entre aparelhos).
   Sem URL/chave reais em window.SUPABASE_CONFIG, este arquivo fica inativo
   e o site continua usando o banco local do navegador (localStorage). */
(function () {
  var cfg = window.SUPABASE_CONFIG || {};
  var url = String(cfg.url || '');
  var anonKey = String(cfg.anonKey || '');
  if (!/^https:\/\//i.test(url) || url.indexOf('COLE_AQUI') >= 0) url = 'https://cfwyqkunvwjjwpgocnri.supabase.co';
  if (anonKey.length < 10 || anonKey.indexOf('COLE_AQUI') >= 0) anonKey = 'sb_publishable_M87qz3SzctEt9C-1wErJrg_zKvOgFq1';
  window.SUPABASE_CONFIG = { url: url, anonKey: anonKey };
  var ready = /^https:\/\//i.test(url) && anonKey.length > 10 &&
    anonKey !== 'COLE_AQUI_A_CHAVE_ANON_PUBLICA' && typeof window.supabase !== 'undefined';
  if (!ready) return;
  var db = null;
  try { db = window.supabase.createClient(url, anonKey); } catch (e) { return; }
  if (!db) return;
  window.blueBladeSupabase = db;
  window.blueBladeSync = { saveCustomer: saveCustomer, updateCustomerStamps: updateCustomerStamps, deleteCustomer: deleteCustomer, pullCustomer: pullCustomer, refreshCurrentCustomer: refreshCurrentCustomer, pullCustomers: pullCustomers, pause: function () { syncPaused++; }, resume: function () { syncPaused = Math.max(0, syncPaused - 1); if (!syncPaused && deferredUserPush) { deferredUserPush = false; debounce('u', pushUsers); } }, persistCustomer: persistCustomer };

  var LS = window.localStorage;
  var rawSetItem = Storage.prototype.setItem;
  var suppress = false;
  var syncPaused = 0;
  var deferredUserPush = false;
  var localWritePending = false;
  var localWriteVersion = 0;
  var timers = {};
  var lastPushed = { customers: {}, contacts: {}, bookings: {} };
  var lastSyncError = '';
  var deletedKey = 'blue_blade_deleted_customers';

  function customerIdentity(user) {
    return String(user && (user.id || user.email) || '').trim().toLowerCase();
  }
  function deletedIds() { return parseArr(deletedKey).map(function (id) { return String(id).toLowerCase(); }); }
  function isDeleted(user) {
    var ids = deletedIds();
    return ids.indexOf(customerIdentity(user)) >= 0 ||
      ids.indexOf(String(user && user.email || '').trim().toLowerCase()) >= 0;
  }
  function sortCustomers(users) {
    return users.slice().sort(function (a, b) {
      var aDate = Date.parse(a && a.created_at || '') || Number.MAX_SAFE_INTEGER;
      var bDate = Date.parse(b && b.created_at || '') || Number.MAX_SAFE_INTEGER;
      return aDate - bDate || customerIdentity(a).localeCompare(customerIdentity(b));
    });
  }
  function cacheCustomer(user) {
    var identity = customerIdentity(user);
    var email = String(user && user.email || '').toLowerCase();
    var users = parseArr('blue_blade_users').filter(function (item) {
      return customerIdentity(item) !== identity && String(item.email || '').toLowerCase() !== email;
    });
    users.push(user);
    cacheWrite('blue_blade_users', JSON.stringify(sortCustomers(users)));
    var account = parseObj('blue_blade_account');
    if (account && String(account.email || '').toLowerCase() === email) {
      cacheWrite('blue_blade_account', JSON.stringify(user));
      cacheWrite('blue_blade_loyalty_stamps', String(user.stamps || 0));
      cacheWrite('blue_blade_guest_stamps', String(user.guestStamps || 0));
    }
    return user;
  }

  function notifySyncError(error) {
    var message = error && error.message ? error.message : String(error || 'Erro desconhecido');
    if (message === lastSyncError) return;
    lastSyncError = message;
    console.error('Blue Blade / Supabase:', error);
    window.setTimeout(function () { lastSyncError = ''; }, 1500);
    if (typeof window.alert === 'function') window.alert('Não foi possível salvar no Supabase: ' + message);
  }
  function notify(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {}
  }

  function rawGet(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function parseArr(k) {
    try { var v = JSON.parse(rawGet(k) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function parseObj(k) { try { return JSON.parse(rawGet(k) || 'null'); } catch (e) { return null; } }
  function cacheWrite(k, v) {
    suppress = true;
    try { rawSetItem.call(LS, k, v); } catch (e) {}
    suppress = false;
  }
  function cacheRemove(k) {
    suppress = true;
    try { LS.removeItem(k); } catch (e) {}
    suppress = false;
  }
  function debounce(name, fn) {
    clearTimeout(timers[name]);
    timers[name] = setTimeout(function () {
      try { var p = fn(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }, name === 'u' ? 0 : 350);
  }
  function userToRow(u) {
    var guest = (u.guestStamps != null ? u.guestStamps : (u.guest_stamps || 0));
    return {
      id: u.id || undefined,
      name: u.name || '', email: String(u.email || '').toLowerCase(), phone: u.phone || '',
      stamps: Number(u.stamps || 0), guest_stamps: Number(guest || 0)
    };
  }

  async function saveCustomer(user) {
    if (isDeleted(user)) throw new Error('Este cartÃ£o foi excluÃ­do e nÃ£o pode ser sincronizado novamente.');
    var auth = await db.auth.getSession();
    if (!auth.data || !auth.data.session) throw new Error('Sessão Supabase não encontrada.');
    var email = String(user && user.email || '').trim().toLowerCase();
    if (!email) throw new Error('Cliente sem e-mail.');
    var byEmail = await db.from('customers').select('id').eq('email', email).maybeSingle();
    if (byEmail.error) throw byEmail.error;
    var existing = byEmail.data;
    if (!existing && user.id) {
      var byId = await db.from('customers').select('id').eq('id', user.id).maybeSingle();
      if (byId.error) throw byId.error;
      existing = byId.data;
    }
    var row = userToRow(user);
    if (existing && existing.id) {
      row.id = existing.id;
      var updated = await db.from('customers').update({ name: row.name, email: row.email, phone: row.phone, stamps: row.stamps, guest_stamps: row.guest_stamps }).eq('id', existing.id).select('*').single();
      if (updated.error) throw updated.error;
      return rowToUser(updated.data);
    }
    if (!row.id) throw new Error('Cliente não encontrado no Supabase.');
    var inserted = await db.from('customers').upsert(row, { onConflict: 'id' }).select('*').single();
    if (inserted.error) throw inserted.error;
    return rowToUser(inserted.data);
  }

  async function updateCustomerStamps(user) {
    var auth = await db.auth.getSession();
    if (!auth.data || !auth.data.session) throw new Error('Sessão Supabase não encontrada.');
    var email = String(user && user.email || '').trim().toLowerCase();
    if (!email) throw new Error('Cliente sem e-mail.');
    var customerId = String(user && user.id || '').trim();
    var uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    var existing = uuid.test(customerId)
      ? await db.from('customers').select('id').eq('id', customerId).maybeSingle()
      : await db.from('customers').select('id').eq('email', email).maybeSingle();
    if (existing.error) throw existing.error;
    if (!existing.data || !existing.data.id) throw new Error('Cliente não encontrado no Supabase.');
    var updated = await db.from('customers')
      .update({ stamps: Number(user.stamps || 0), guest_stamps: Number(user.guestStamps != null ? user.guestStamps : user.guest_stamps || 0) })
      .eq('id', existing.data.id)
      .select('*')
      .single();
    if (updated.error) throw updated.error;
    var saved = rowToUser(updated.data);
    cacheCustomer(saved);
    notify('blueblade:customers-updated', parseArr('blue_blade_users'));
    return saved;
  }

  async function deleteCustomer(user) {
    syncPaused++;
    try {
      var auth = await db.auth.getSession();
      if (!auth.data || !auth.data.session) throw new Error('Sessão Supabase não encontrada.');
      var email = String(user && user.email || '').trim().toLowerCase();
      var id = String(user && user.id || '').trim();
      var uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (uuid.test(id)) {
        var deletedById = await db.from('customers').delete().eq('id', id);
        if (deletedById.error) throw deletedById.error;
      }
      if (email) {
        var deletedByEmail = await db.from('customers').delete().eq('email', email);
        if (deletedByEmail.error) throw deletedByEmail.error;
      } else if (!uuid.test(id)) throw new Error('Cliente sem ID ou e-mail.');

      var tombstones = deletedIds();
      [customerIdentity(user), email].filter(Boolean).forEach(function (identity) {
        if (tombstones.indexOf(identity) < 0) tombstones.push(identity);
      });
      cacheWrite(deletedKey, JSON.stringify(tombstones));

      var users = parseArr('blue_blade_users').filter(function (item) {
        return customerIdentity(item) !== customerIdentity(user) &&
          String(item.email || '').toLowerCase() !== email;
      });
      cacheWrite('blue_blade_users', JSON.stringify(sortCustomers(users)));
      var account = parseObj('blue_blade_account');
      if (account && String(account.email || '').toLowerCase() === email) {
        cacheRemove('blue_blade_account');
        cacheRemove('blue_blade_loyalty_stamps');
        cacheRemove('blue_blade_guest_stamps');
      }
      notify('blueblade:customers-updated', users);
      return true;
    } finally {
      syncPaused = Math.max(0, syncPaused - 1);
    }
  }

  async function persistCustomer(user) {
    if (isDeleted(user)) throw new Error('Este cartÃ£o foi excluÃ­do e nÃ£o pode ser sincronizado novamente.');
    syncPaused++;
    try {
      var saved = await saveCustomer(user);
      var users = parseArr('blue_blade_users');
      var email = String(saved.email || '').toLowerCase();
      var replaced = false;
      users = users.map(function (item) {
        if (String(item.email || '').toLowerCase() !== email) return item;
        replaced = true;
        return saved;
      });
      if (!replaced) users.push(saved);
      cacheWrite('blue_blade_users', JSON.stringify(sortCustomers(users)));
      var account = parseObj('blue_blade_account');
      if (account && String(account.email || '').toLowerCase() === email) {
        cacheWrite('blue_blade_account', JSON.stringify(saved));
        cacheWrite('blue_blade_loyalty_stamps', String(saved.stamps));
        cacheWrite('blue_blade_guest_stamps', String(saved.guestStamps));
      }
      notify('blueblade:customers-updated', users);
      return saved;
    } finally {
      syncPaused = Math.max(0, syncPaused - 1);
    }
  }

  async function pullCustomer(authUser) {
    var email = String(authUser && authUser.email || '').toLowerCase();
    if (isDeleted(authUser)) return null;
    var result = authUser && authUser.id
      ? await db.from('customers').select('*').eq('id', authUser.id).maybeSingle()
      : await db.from('customers').select('*').eq('email', email).maybeSingle();
    if (result.error) throw result.error;
    if (!result.data && email) result = await db.from('customers').select('*').eq('email', email).maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) return null;
    var user = rowToUser(result.data);
    var users = parseArr('blue_blade_users').filter(function (u) { return String(u.email || '').toLowerCase() !== user.email; });
    users.push(user);
    cacheWrite('blue_blade_users', JSON.stringify(sortCustomers(users)));
    cacheWrite('blue_blade_account', JSON.stringify(user));
    cacheWrite('blue_blade_loyalty_stamps', String(user.stamps));
    cacheWrite('blue_blade_guest_stamps', String(user.guestStamps));
    notify('blueblade:customer-updated', user);
    return user;
  }
  function rowToUser(r) {
    return {
      id: r.id || '',
      name: r.name || '', email: String(r.email || '').toLowerCase(), phone: r.phone || '',
      stamps: Number(r.stamps || 0), guestStamps: Number(r.guest_stamps || 0), created_at: r.created_at || ''
    };
  }
  function bookingId(b) { return String(b.date) + '|' + String(b.time) + '|' + String(b.email || ''); }
  function sortedJson(arr, keyFn) {
    return JSON.stringify(arr.slice().sort(function (a, b) {
      return String(keyFn(a)).localeCompare(String(keyFn(b)));
    }));
  }

  async function pushUsers() {
    if (syncPaused) return;
    var auth = await db.auth.getSession();
    if (!auth.data || !auth.data.session) return;
    var users = parseArr('blue_blade_users').filter(function (user) { return !isDeleted(user); });
    var acc = parseObj('blue_blade_account');
    if (acc && acc.email && !isDeleted(acc) && !users.some(function (u) { return u.email === acc.email; })) users.push(acc);
    var rows = users.map(userToRow).filter(function (r) { return r.email; });
    for (var i = 0; i < rows.length; i++) {
      try {
        var saved = await saveCustomer(rows[i]);
        lastPushed.customers[saved.email] = JSON.stringify(userToRow(saved));
      } catch (e) { if (rows[i].email !== 'guilherme.consilva8754@gmail.com') notifySyncError(e); }
    }
  }

  async function pullCustomers() {
    if (syncPaused || localWritePending) return parseArr('blue_blade_users');
    var auth = await db.auth.getSession();
    if (!auth.data || !auth.data.session) return [];
    var result = await db.from('customers').select('*').order('created_at', { ascending: true });
    if (result.error) throw result.error;
    if (syncPaused || localWritePending) return parseArr('blue_blade_users');
    var remoteUsers = sortCustomers((result.data || []).map(rowToUser).filter(function (user) { return !isDeleted(user); }));
    var current = parseArr('blue_blade_users').filter(function (user) { return !isDeleted(user); });
    var remoteByEmail = {};
    remoteUsers.forEach(function (u) { remoteByEmail[u.email] = u; });
    current.forEach(function (u) {
      var email = String(u.email || '').toLowerCase();
      if (email && !remoteByEmail[email]) remoteUsers.push(u);
    });
    cacheWrite('blue_blade_users', JSON.stringify(sortCustomers(remoteUsers)));
    notify('blueblade:customers-updated', remoteUsers);
    return remoteUsers;
  }

  async function refreshCurrentCustomer() {
    if (syncPaused || localWritePending) return null;
    var auth = await db.auth.getSession();
    if (!auth.data || !auth.data.session || !auth.data.session.user) return null;
    return pullCustomer(auth.data.session.user);
  }

  async function pushContacts() {
    var list = parseArr('blue_blade_contacts');
    var acc = parseObj('blue_blade_account');
    var owner = (acc && acc.email) || 'dono';
    var rows = list.map(function (c) {
      return { id: String(c.id), owner_email: owner, name: c.name || '', phone: c.phone || '' };
    }).filter(function (r) { return r.id && r.id !== 'undefined' && r.id !== 'null'; });
    if (rows.length) await db.from('contacts').upsert(rows, { onConflict: 'id' });
    var ids = {};
    rows.forEach(function (r) { ids[r.id] = 1; });
    var removed = Object.keys(lastPushed.contacts).filter(function (id) { return !ids[id]; });
    if (removed.length) await db.from('contacts').delete().in('id', removed);
    lastPushed.contacts = {};
    rows.forEach(function (r) { lastPushed.contacts[r.id] = JSON.stringify(r); });
  }

  async function pushBookings() {
    var list = parseArr('blue_blade_bookings');
    var rows = list.map(function (b) {
      return { id: bookingId(b), date: b.date || null, time: b.time || '', email: b.email || '' };
    }).filter(function (r) { return r.date && r.time; });
    if (rows.length) await db.from('bookings').upsert(rows, { onConflict: 'id' });
    var ids = {};
    rows.forEach(function (r) { ids[r.id] = 1; });
    var removed = Object.keys(lastPushed.bookings).filter(function (id) { return !ids[id]; });
    if (removed.length) await db.from('bookings').delete().in('id', removed);
    lastPushed.bookings = {};
    rows.forEach(function (r) { lastPushed.bookings[r.id] = JSON.stringify(r); });
  }

  async function pullAll() {
    if (syncPaused || localWritePending) return false;
    var auth = await db.auth.getSession();
    if (!auth.data || !auth.data.session) return false;
    var cust = await db.from('customers').select('*').order('created_at', { ascending: true });
    if (cust.error || !cust.data) return false;
    var cont = await db.from('contacts').select('*');
    var book = await db.from('bookings').select('*');
    if (syncPaused || localWritePending) return false;

    var remoteUsers = cust.data.map(rowToUser).filter(function (user) { return !isDeleted(user); });
    var localUsers = parseArr('blue_blade_users').filter(function (user) { return !isDeleted(user); });
    var acc = parseObj('blue_blade_account');
    if (acc && acc.email && !isDeleted(acc) &&
        !localUsers.some(function (u) { return u.email === acc.email; }) &&
        !remoteUsers.some(function (u) { return u.email === acc.email; })) {
      localUsers.push(acc);
    }
    var userMap = {};
    remoteUsers.forEach(function (u) { if (u.email) userMap[u.email] = u; });
    localUsers.forEach(function (u) {
      var k = String(u.email || '').toLowerCase();
      if (k && !userMap[k]) userMap[k] = u;
    });
    var mergedUsers = sortCustomers(Object.keys(userMap).map(function (k) { return userMap[k]; }));

    var contactMap = {};
    (cont.data || []).forEach(function (r) {
      if (r.id) contactMap[String(r.id)] = { id: String(r.id), name: r.name || '', phone: r.phone || '' };
    });
    var localContacts = parseArr('blue_blade_contacts');
    localContacts.forEach(function (c) {
      if (c.id && !contactMap[String(c.id)]) contactMap[String(c.id)] = c;
    });
    var mergedContacts = Object.keys(contactMap).sort().map(function (k) { return contactMap[k]; });

    var bookingMap = {};
    (book.data || []).forEach(function (r) {
      if (r.date && r.time) {
        var b = { date: r.date, time: r.time, email: r.email || '' };
        bookingMap[bookingId(b)] = b;
      }
    });
    var localBookings = parseArr('blue_blade_bookings');
    localBookings.forEach(function (b) {
      if (b.date && b.time) bookingMap[bookingId(b)] = b;
    });
    var mergedBookings = Object.keys(bookingMap).sort().map(function (k) { return bookingMap[k]; });

    var changed =
      sortedJson(mergedUsers, function (u) { return u.email; }) !== sortedJson(localUsers, function (u) { return u.email; }) ||
      sortedJson(mergedContacts, function (c) { return c.id; }) !== sortedJson(localContacts, function (c) { return c.id; }) ||
      sortedJson(mergedBookings, bookingId) !== sortedJson(localBookings, bookingId);

    cacheWrite('blue_blade_users', JSON.stringify(mergedUsers));
    cacheWrite('blue_blade_contacts', JSON.stringify(mergedContacts));
    cacheWrite('blue_blade_bookings', JSON.stringify(mergedBookings));
    notify('blueblade:customers-updated', remoteUsers);

    lastPushed.customers = {};
    remoteUsers.forEach(function (u) { var r = userToRow(u); lastPushed.customers[r.email] = JSON.stringify(r); });
    lastPushed.contacts = {};
    (cont.data || []).forEach(function (r) { if (r.id) lastPushed.contacts[String(r.id)] = JSON.stringify(r); });
    lastPushed.bookings = {};
    (book.data || []).forEach(function (r) { if (r.date && r.time) lastPushed.bookings[bookingId(r)] = JSON.stringify(r); });

    debounce('u', pushUsers);
    debounce('c', pushContacts);
    debounce('b', pushBookings);
    return changed;
  }

  var watched = { blue_blade_users: 1, blue_blade_account: 1, blue_blade_contacts: 1, blue_blade_bookings: 1 };
  Storage.prototype.setItem = function (k, v) {
    if (k === 'blue_blade_users') {
      try { var parsedUsers = JSON.parse(v); if (Array.isArray(parsedUsers)) v = JSON.stringify(sortCustomers(parsedUsers)); } catch (e) {}
    }
    var r = rawSetItem.call(this, k, v);
    if (!suppress && watched[k]) {
      if (k === 'blue_blade_users' || k === 'blue_blade_account') {
        localWritePending = true;
        localWriteVersion++;
        if (syncPaused) deferredUserPush = true;
      }
      if ((k === 'blue_blade_users' || k === 'blue_blade_account') && !syncPaused) debounce('u', pushUsers);
      if (k === 'blue_blade_contacts') debounce('c', pushContacts);
      if (k === 'blue_blade_bookings') debounce('b', pushBookings);
    }
    return r;
  };

  var originalPushUsers = pushUsers;
  pushUsers = async function () {
    var version = localWriteVersion;
    try { return await originalPushUsers(); }
    finally {
      if (syncPaused) deferredUserPush = true;
      else if (version === localWriteVersion) localWritePending = false;
    }
  };

})();
