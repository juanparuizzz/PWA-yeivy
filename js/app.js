/* NIN30N1 — Lógica de la app (js/app.js)
 * ---------------------------------------------------------------
 * PWA estática (sin frameworks): menú de bebidas, cuentas por
 * persona, cobro en efectivo/tarjeta y corte de venta.
 * Offline-first: todo se guarda en localStorage y se sincroniza
 * a Supabase (js/db.js) cuando hay conexión y está configurado.
 * Sin login: cualquiera puede usar la app.
 */
(function () {
  "use strict";

  /* ---------------- Catálogo inicial (precios en MXN) ---------------- */
  var CATEGORIES = ["Botellas", "Coctelería", "Cervezas", "Shots", "Destilados"];
  var SEED_DRINKS = [
    { id: "d01", name: "Don Julio 70 · 750 ml", category: "Botellas", price: 2850, description: "Tequila cristalino añejo, suave y elegante.", active: true },
    { id: "d02", name: "Buchanan's 12 años · 750 ml", category: "Botellas", price: 2350, description: "Whisky escocés de 12 años, el favorito de la casa.", active: true },
    { id: "d03", name: "Johnnie Walker Black Label · 750 ml", category: "Botellas", price: 2150, description: "Blended scotch whisky, notas ahumadas.", active: true },
    { id: "d04", name: "Moët & Chandon Impérial · 750 ml", category: "Botellas", price: 3450, description: "Champagne brut, celebración en cada copa.", active: true },
    { id: "d05", name: "Maestro Dobel Diamante · 750 ml", category: "Botellas", price: 2950, description: "Tequila cristalino reposado, edición diamante.", active: true },
    { id: "d06", name: "Grey Goose · 750 ml", category: "Botellas", price: 2650, description: "Vodka premium francés, destilado 5 veces.", active: true },
    { id: "d07", name: "Margarita Clásica", category: "Coctelería", price: 180, description: "Tequila, triple sec y limón fresco, escarchada.", active: true },
    { id: "d08", name: "Mojito NIN30N1", category: "Coctelería", price: 175, description: "Ron blanco, hierbabuena, limón y soda.", active: true },
    { id: "d09", name: "Cosmopolitan", category: "Coctelería", price: 200, description: "Vodka, triple sec, arándano y limón.", active: true },
    { id: "d10", name: "Old Fashioned", category: "Coctelería", price: 220, description: "Bourbon, azúcar, angostura y naranja.", active: true },
    { id: "d11", name: "Espresso Martini", category: "Coctelería", price: 215, description: "Vodka, licor de café y espresso recién hecho.", active: true },
    { id: "d12", name: "Paloma Rosa", category: "Coctelería", price: 165, description: "Tequila, toronja rosa, sal de gusano y soda.", active: true },
    { id: "d13", name: "Corona Extra", category: "Cervezas", price: 70, description: "Cerveza lager mexicana, con limón y sal.", active: true },
    { id: "d14", name: "Modelo Especial", category: "Cervezas", price: 70, description: "Lager dorada, la más pedida del club.", active: true },
    { id: "d15", name: "Heineken", category: "Cervezas", price: 80, description: "Lager premium holandesa.", active: true },
    { id: "d16", name: "Stella Artois", category: "Cervezas", price: 95, description: "Lager belga, servida en copa fría.", active: true },
    { id: "d17", name: "Michelob Ultra", category: "Cervezas", price: 85, description: "Lager ligera, baja en calorías.", active: true },
    { id: "d18", name: "Shot de Tequila", category: "Shots", price: 90, description: "Tequila blanco con limón y sal.", active: true },
    { id: "d19", name: "Shot de Jägermeister", category: "Shots", price: 100, description: "Licor de hierbas alemán, servido helado.", active: true },
    { id: "d20", name: "B-52", category: "Shots", price: 120, description: "Kahlúa, Baileys y Grand Marnier en capas.", active: true },
    { id: "d21", name: "Kamikaze", category: "Shots", price: 110, description: "Vodka, triple sec y limón.", active: true },
    { id: "d22", name: "Whisky · copa", category: "Destilados", price: 180, description: "Whisky escocés en las rocas.", active: true },
    { id: "d23", name: "Vodka · copa", category: "Destilados", price: 160, description: "Vodka premium con mezclador a elegir.", active: true },
    { id: "d24", name: "Tequila Reposado · copa", category: "Destilados", price: 170, description: "Tequila reposado con sangrita.", active: true },
    { id: "d25", name: "Mezcal Artesanal · copa", category: "Destilados", price: 185, description: "Mezcal oaxaqueño con sal de gusano y naranja.", active: true },
    { id: "d26", name: "Gin Premium · copa", category: "Destilados", price: 175, description: "Gin con tónica premium y botánicos.", active: true }
  ];

  /* ---------------- Estado ---------------- */
  var STORAGE_KEY = "nin30n1-data-v1";
  var data = loadLocal();
  var online = navigator.onLine;
  var supabaseOn = !!(window.NIN_DB && window.NIN_DB.configured);
  var syncState = supabaseOn ? "syncing" : "local";
  var currentView = "menu";
  var selectedAccountId = null;
  var menuCategory = "Todas";
  var showNewAccountMenu = false;
  var menuName = "";
  var menuMesa = "";
  var accName = "";
  var accMesa = "";
  var expandedAccountId = null;
  var payMethod = "efectivo";
  var confirmPayId = null;
  var corteConfirming = false;
  var lastClosed = null;
  var openCorteId = null;
  var adminName = "";
  var adminCat = "Coctelería";
  var adminPrice = "";
  var adminDesc = "";
  var editingDrinkId = null;
  var editName = "";
  var editPrice = "";
  var editDesc = "";
  var deleteDrinkId = null;
  var resetConfirm = false;
  var toastTimer = null;
  var syncTimer = null;

  /* ---------------- Utilidades ---------------- */
  function uid() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function formatMXN(value) {
    return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(value);
  }
  function formatDateTime(iso) {
    if (!iso) return "";
    return new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  }
  function $(id) { return document.getElementById(id); }

  function emptyData() {
    return {
      drinks: SEED_DRINKS.map(function (d) { return Object.assign({}, d); }),
      accounts: [], items: [], payments: [], cortes: [], shift_id: 1
    };
  }
  function loadLocal() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyData();
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.drinks) || !Array.isArray(parsed.accounts)) return emptyData();
      return {
        drinks: parsed.drinks,
        accounts: parsed.accounts || [],
        items: parsed.items || [],
        payments: parsed.payments || [],
        cortes: parsed.cortes || [],
        shift_id: parsed.shift_id || 1
      };
    } catch (e) { return emptyData(); }
  }
  function saveLocal() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* almacenamiento lleno: la app sigue en memoria */ }
  }

  /* ---------------- Cálculos ---------------- */
  function accountTotal(accountId) {
    return data.items.filter(function (i) { return i.account_id === accountId; })
      .reduce(function (s, i) { return s + i.qty * i.unit_price; }, 0);
  }
  function accountDrinkCount(accountId) {
    return data.items.filter(function (i) { return i.account_id === accountId; })
      .reduce(function (s, i) { return s + i.qty; }, 0);
  }
  function computeShiftTotals() {
    var accounts = data.accounts.filter(function (a) { return a.shift_id === data.shift_id; });
    var ids = {};
    accounts.forEach(function (a) { ids[a.id] = true; });
    var items = data.items.filter(function (i) { return ids[i.account_id]; });
    var payments = data.payments.filter(function (p) { return ids[p.account_id]; });
    var totalVendido = items.reduce(function (s, i) { return s + i.qty * i.unit_price; }, 0);
    var totalCobrado = payments.reduce(function (s, p) { return s + p.amount; }, 0);
    var totalEfectivo = payments.filter(function (p) { return p.method === "efectivo"; }).reduce(function (s, p) { return s + p.amount; }, 0);
    var totalTarjeta = payments.filter(function (p) { return p.method === "tarjeta"; }).reduce(function (s, p) { return s + p.amount; }, 0);
    var totalBebidas = items.reduce(function (s, i) { return s + i.qty; }, 0);
    var drinkMap = {};
    items.forEach(function (i) {
      var row = drinkMap[i.drink_name] || { drink_name: i.drink_name, qty: 0, total: 0 };
      row.qty += i.qty; row.total += i.qty * i.unit_price; drinkMap[i.drink_name] = row;
    });
    var accountById = {};
    accounts.forEach(function (a) { accountById[a.id] = a; });
    var mesaMap = {};
    items.forEach(function (i) {
      var acc = accountById[i.account_id];
      if (!acc) return;
      var row = mesaMap[acc.mesa] || { mesa: acc.mesa, bebidas: 0, total: 0 };
      row.bebidas += i.qty; row.total += i.qty * i.unit_price; mesaMap[acc.mesa] = row;
    });
    var byDrink = Object.keys(drinkMap).map(function (k) { return drinkMap[k]; }).sort(function (a, b) { return b.total - a.total; });
    var byMesa = Object.keys(mesaMap).map(function (k) { return mesaMap[k]; }).sort(function (a, b) { return a.mesa - b.mesa; });
    return {
      totalVendido: totalVendido, totalCobrado: totalCobrado,
      totalPendiente: totalVendido - totalCobrado,
      totalEfectivo: totalEfectivo, totalTarjeta: totalTarjeta,
      totalBebidas: totalBebidas, byDrink: byDrink, byMesa: byMesa
    };
  }

  /* ---------------- Sincronización ---------------- */
  function schedulePush() {
    if (!supabaseOn) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncState = "syncing"; renderHeader();
      window.NIN_DB.pushAll(data).then(function (ok) {
        syncState = ok ? "synced" : "error";
        renderHeader();
        if (currentView === "admin") renderAdmin();
      });
    }, 600);
  }
  function commit() {
    saveLocal();
    schedulePush();
  }

  /* ---------------- Mutaciones ---------------- */
  function createAccount(personName, mesa) {
    var account = {
      id: uid(), person_name: personName.trim(), mesa: mesa,
      status: "abierta", payment_method: null,
      shift_id: data.shift_id, created_at: new Date().toISOString(), paid_at: null
    };
    data.accounts.push(account);
    commit();
    selectedAccountId = account.id;
    return account;
  }
  function addItem(accountId, drink, qty) {
    qty = qty || 1;
    var existing = null;
    data.items.forEach(function (i) { if (i.account_id === accountId && i.drink_id === drink.id) existing = i; });
    if (existing) {
      existing.qty += qty;
    } else {
      data.items.push({ id: uid(), account_id: accountId, drink_id: drink.id, drink_name: drink.name, qty: qty, unit_price: drink.price });
    }
    commit();
  }
  function setItemQty(itemId, qty) {
    if (qty <= 0) {
      data.items = data.items.filter(function (i) { return i.id !== itemId; });
    } else {
      data.items.forEach(function (i) { if (i.id === itemId) i.qty = qty; });
    }
    commit();
  }
  function removeItem(itemId) {
    data.items = data.items.filter(function (i) { return i.id !== itemId; });
    commit();
  }
  function closeAccount(accountId, method) {
    var total = accountTotal(accountId);
    if (total <= 0) return;
    var now = new Date().toISOString();
    data.payments.push({ id: uid(), account_id: accountId, method: method, amount: total, created_at: now });
    data.accounts.forEach(function (a) {
      if (a.id === accountId) { a.status = "pagada"; a.payment_method = method; a.paid_at = now; }
    });
    commit();
  }
  function closeCorte() {
    var totals = computeShiftTotals();
    if (totals.totalBebidas === 0 && totals.totalVendido === 0) return null;
    var corte = {
      id: uid(), shift_id: data.shift_id, closed_at: new Date().toISOString(),
      total_vendido: totals.totalVendido, total_efectivo: totals.totalEfectivo,
      total_tarjeta: totals.totalTarjeta, total_bebidas: totals.totalBebidas,
      by_drink: totals.byDrink, by_mesa: totals.byMesa
    };
    data.cortes.unshift(corte);
    data.shift_id += 1;
    commit();
    return corte;
  }
  function addDrink(input) {
    data.drinks.push({
      id: uid(), name: input.name.trim(), category: input.category,
      price: Math.max(0, Math.round(input.price)), description: input.description.trim(), active: true
    });
    commit();
  }
  function updateDrink(id, patch) {
    data.drinks.forEach(function (d) { if (d.id === id) Object.assign(d, patch); });
    commit();
  }
  function deleteDrink(id) {
    var referenced = data.items.some(function (i) { return i.drink_id === id; });
    if (referenced) {
      // Si ya se vendió, solo se desactiva para no romper las cuentas.
      updateDrink(id, { active: false });
    } else {
      data.drinks = data.drinks.filter(function (d) { return d.id !== id; });
      commit();
    }
  }
  function resetDemo() {
    data = emptyData();
    selectedAccountId = null;
    expandedAccountId = null;
    commit();
  }

  /* ---------------- Toast ---------------- */
  function showToast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add("hidden"); }, 1800);
  }

  /* ---------------- Render: encabezado ---------------- */
  function renderHeader() {
    $("turno-badge").textContent = "Turno #" + data.shift_id;
    var badge = $("online-badge");
    if (online) {
      badge.textContent = "En línea";
      badge.className = "badge badge-online";
    } else {
      badge.textContent = "Sin conexión";
      badge.className = "badge badge-offline";
    }
    $("offline-banner").classList.toggle("hidden", online);
  }

  function openAccounts() {
    return data.accounts.filter(function (a) { return a.status === "abierta" && a.shift_id === data.shift_id; });
  }
  function selectedAccount() {
    var found = null;
    openAccounts().forEach(function (a) { if (a.id === selectedAccountId) found = a; });
    return found;
  }

  /* ---------------- Render: Menú ---------------- */
  function renderMenu() {
    var open = openAccounts();
    var sel = selectedAccount();
    var html = "";

    html += '<div class="card card-gold"><p class="eyebrow">Cuenta activa</p>';
    if (open.length === 0) {
      html += '<p class="hint" style="margin-top:8px">Aún no hay cuentas abiertas en este turno. Crea la primera para empezar a registrar el consumo.</p>';
    } else {
      html += '<select class="select mt" onchange="App.selectAccount(this.value)">';
      html += '<option value="">Elige una cuenta…</option>';
      open.forEach(function (a) {
        html += '<option value="' + a.id + '"' + (sel && sel.id === a.id ? ' selected' : '') + '>' +
          esc(a.person_name) + ' · Mesa ' + a.mesa + ' · ' + formatMXN(accountTotal(a.id)) + '</option>';
      });
      html += '</select>';
    }
    if (sel) {
      html += '<div class="mt" style="display:flex;justify-content:space-between;align-items:center;background:var(--soft);border-radius:12px;padding:10px 12px">'
        + '<div><p style="font-size:14px;font-weight:600;color:var(--gold-light)">' + esc(sel.person_name) + ' · Mesa ' + sel.mesa + '</p>'
        + '<p style="font-size:12px;color:var(--muted)">' + accountDrinkCount(sel.id) + ' bebidas en la cuenta</p></div>'
        + '<p style="font-family:Georgia,serif;font-size:20px;color:var(--gold)">' + formatMXN(accountTotal(sel.id)) + '</p></div>';
    }
    html += '<button type="button" class="btn btn-outline mt" onclick="App.toggleNewAccountMenu()">' + (showNewAccountMenu ? 'Cancelar' : '+ Nueva cuenta') + '</button>';
    if (showNewAccountMenu) {
      html += '<div class="stack mt" style="background:var(--soft);border-radius:12px;padding:12px">'
        + '<input class="input" placeholder="Nombre de la persona" value="' + esc(menuName) + '" oninput="App.setMenuName(this.value)" />'
        + '<input class="input" placeholder="Número de mesa" inputmode="numeric" value="' + esc(menuMesa) + '" oninput="App.setMenuMesa(this.value)" />'
        + '<button type="button" class="btn btn-gold" ' + ((!menuName.trim() || !menuMesa) ? 'disabled' : '') + ' onclick="App.createAccountFromMenu()">Abrir cuenta</button></div>';
    }
    html += '</div>';

    html += '<div class="chips">';
    ["Todas"].concat(CATEGORIES).forEach(function (c) {
      html += '<button type="button" class="chip' + (menuCategory === c ? ' active' : '') + '" onclick="App.setCategory(\'' + c + '\')">' + c + '</button>';
    });
    html += '</div>';

    var drinks = data.drinks.filter(function (d) { return d.active && (menuCategory === "Todas" || d.category === menuCategory); });
    html += '<div class="drink-grid">';
    drinks.forEach(function (drink) {
      var qty = 0;
      if (sel) {
        data.items.forEach(function (i) { if (i.account_id === sel.id && i.drink_id === drink.id) qty += i.qty; });
      }
      html += '<article class="drink"><div class="drink-top"><div>'
        + '<p class="drink-cat">' + esc(drink.category) + '</p>'
        + '<h3 class="drink-name">' + esc(drink.name) + '</h3>'
        + '<p class="drink-desc">' + esc(drink.description) + '</p></div>'
        + '<p class="drink-price">' + formatMXN(drink.price) + '</p></div>'
        + '<div class="drink-foot">'
        + (qty > 0 ? '<span class="qty-badge">En la cuenta: ' + qty + '</span>' : '<span class="note">Toca agregar para sumarla</span>')
        + '<button type="button" class="btn-add" onclick="App.addDrinkToAccount(\'' + drink.id + '\')">+ Agregar</button>'
        + '</div></article>';
    });
    html += '</div>';
    if (drinks.length === 0) html += '<p class="empty">No hay bebidas activas en esta categoría.</p>';
    $("view-menu").innerHTML = html;
  }

  /* ---------------- Render: Cuentas ---------------- */
  function renderCuentas() {
    var open = openAccounts().sort(function (a, b) { return a.created_at.localeCompare(b.created_at); });
    var paid = data.accounts.filter(function (a) { return a.status === "pagada" && a.shift_id === data.shift_id; })
      .sort(function (a, b) { return (b.paid_at || "").localeCompare(a.paid_at || ""); });
    var html = "";

    html += '<div class="card card-gold"><h2>Abrir cuenta por persona</h2>'
      + '<p class="hint">Cada persona lleva su propio consumo. Al final paga solo lo suyo.</p>'
      + '<div class="row mt"><input class="input grow" placeholder="Nombre de la persona" value="' + esc(accName) + '" oninput="App.setAccName(this.value)" />'
      + '<input class="input shrink" style="width:80px" placeholder="Mesa" inputmode="numeric" value="' + esc(accMesa) + '" oninput="App.setAccMesa(this.value)" />'
      + '<button type="button" class="btn btn-gold shrink" style="width:auto" ' + ((!accName.trim() || !accMesa) ? 'disabled' : '') + ' onclick="App.createAccountFromCuentas()">Abrir</button></div></div>';

    html += '<h2 class="section-title">Cuentas abiertas <span style="font-size:14px;color:var(--muted)">(' + open.length + ')</span></h2>';
    if (open.length === 0) {
      html += '<p class="card" style="text-align:center;font-size:14px;color:var(--muted)">No hay cuentas abiertas en este turno.</p>';
    }
    open.forEach(function (acc) {
      var items = data.items.filter(function (i) { return i.account_id === acc.id; });
      var total = accountTotal(acc.id);
      var expanded = expandedAccountId === acc.id;
      html += '<article class="account"><button type="button" class="account-head" onclick="App.toggleAccount(\'' + acc.id + '\')">'
        + '<div><p class="name">' + esc(acc.person_name) + ' <span>· Mesa ' + acc.mesa + '</span></p>'
        + '<p class="meta">' + accountDrinkCount(acc.id) + ' bebidas · abierta ' + formatDateTime(acc.created_at) + '</p></div>'
        + '<p class="account-total">' + formatMXN(total) + '</p></button>';
      if (expanded) {
        html += '<div class="account-body">';
        if (items.length === 0) {
          html += '<p style="font-size:14px;color:var(--muted)">Sin consumo aún. Agrega bebidas desde el Menú.</p>';
        } else {
          items.forEach(function (item) {
            html += '<div class="item-row"><div style="min-width:0"><p class="iname">' + esc(item.drink_name) + '</p>'
              + '<p class="iprice">' + formatMXN(item.unit_price) + ' c/u</p></div>'
              + '<div class="qty-ctrl"><button type="button" class="qty-btn" aria-label="Quitar una" onclick="App.changeQty(\'' + item.id + '\',' + (item.qty - 1) + ')">−</button>'
              + '<span class="qty-num">' + item.qty + '</span>'
              + '<button type="button" class="qty-btn gold" aria-label="Agregar una" onclick="App.changeQty(\'' + item.id + '\',' + (item.qty + 1) + ')">+</button>'
              + '<button type="button" class="link-danger" onclick="App.removeItem(\'' + item.id + '\')">Quitar</button></div></div>';
          });
        }
        html += '<div class="total-line"><span class="label">Total a pagar</span><span class="value">' + formatMXN(total) + '</span></div>';
        if (total > 0) {
          html += '<div class="method-grid">'
            + '<button type="button" class="method-btn' + (payMethod === 'efectivo' ? ' active' : '') + '" onclick="App.setPayMethod(\'efectivo\')">💵 Efectivo</button>'
            + '<button type="button" class="method-btn' + (payMethod === 'tarjeta' ? ' active' : '') + '" onclick="App.setPayMethod(\'tarjeta\')">💳 Tarjeta</button></div>';
          if (confirmPayId === acc.id) {
            html += '<button type="button" class="btn btn-gold mt" onclick="App.confirmPay(\'' + acc.id + '\')">Confirmar cobro de ' + formatMXN(total) + ' en ' + payMethod + '</button>';
          } else {
            html += '<button type="button" class="btn btn-gold mt" onclick="App.askPay(\'' + acc.id + '\')">Cobrar y cerrar cuenta</button>';
          }
        }
        html += '</div>';
      }
      html += '</article>';
    });

    if (paid.length > 0) {
      html += '<h2 class="section-title">Cuentas pagadas de este turno <span style="font-size:14px;color:var(--muted)">(' + paid.length + ')</span></h2>';
      paid.forEach(function (acc) {
        html += '<div class="account" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:8px">'
          + '<div><p style="font-size:14px;font-weight:500">' + esc(acc.person_name) + ' <span style="color:var(--muted)">· Mesa ' + acc.mesa + '</span></p>'
          + '<p style="font-size:12px;color:var(--muted)">Pagada ' + formatDateTime(acc.paid_at) + ' · ' + (acc.payment_method === 'efectivo' ? 'Efectivo' : 'Tarjeta') + '</p></div>'
          + '<p style="font-family:Georgia,serif;font-size:18px;color:var(--green)">' + formatMXN(accountTotal(acc.id)) + '</p></div>';
      });
    }
    $("view-cuentas").innerHTML = html;
  }

  /* ---------------- Render: Corte ---------------- */
  function renderCorte() {
    var t = computeShiftTotals();
    var hasActivity = t.totalBebidas > 0;
    var html = "";

    html += '<div class="card card-gold"><h2>Corte de venta</h2>'
      + '<p class="hint">Turno #' + data.shift_id + '. El corte suma todo el consumo registrado en este turno (cuentas abiertas y pagadas), desglosado por método de pago, por bebida y por mesa. Al cerrarlo queda registrado con fecha y hora y empieza un turno nuevo.</p></div>';

    if (lastClosed) {
      html += '<p class="notice">Corte cerrado el ' + formatDateTime(lastClosed) + '. Turno nuevo en curso.</p>';
    }

    html += '<div class="stat-grid">'
      + '<div class="stat stat-gold"><p class="label">Total vendido</p><p class="value">' + formatMXN(t.totalVendido) + '</p><p class="sub">' + t.totalBebidas + ' bebidas</p></div>'
      + '<div class="stat"><p class="label">Cobrado</p><p class="value green">' + formatMXN(t.totalCobrado) + '</p><p class="sub">Pendiente: ' + formatMXN(t.totalPendiente) + '</p></div>'
      + '<div class="stat"><p class="label">Efectivo</p><p class="value plain">' + formatMXN(t.totalEfectivo) + '</p></div>'
      + '<div class="stat"><p class="label">Tarjeta</p><p class="value plain">' + formatMXN(t.totalTarjeta) + '</p></div></div>';

    if (!hasActivity) {
      html += '<p class="card" style="text-align:center;font-size:14px;color:var(--muted)">Aún no hay ventas registradas en este turno.</p>';
    }
    if (t.byDrink.length > 0) {
      html += '<div class="card"><h3>Por bebida</h3><ul class="kv-list">';
      t.byDrink.forEach(function (r) {
        html += '<li><span>' + esc(r.drink_name) + ' <span class="dim">× ' + r.qty + '</span></span><span class="bold">' + formatMXN(r.total) + '</span></li>';
      });
      html += '</ul></div>';
    }
    if (t.byMesa.length > 0) {
      html += '<div class="card"><h3>Por mesa</h3><ul class="kv-list">';
      t.byMesa.forEach(function (r) {
        html += '<li><span>Mesa ' + r.mesa + ' <span class="dim">· ' + r.bebidas + ' bebidas</span></span><span class="bold">' + formatMXN(r.total) + '</span></li>';
      });
      html += '</ul></div>';
    }

    if (hasActivity) {
      html += '<div class="card stat-gold" style="border-color:rgba(212,175,55,.4)">';
      if (corteConfirming) {
        html += '<p style="font-size:14px">¿Seguro que quieres cerrar el corte del turno #' + data.shift_id + '? Se guardará el total de <strong style="color:var(--gold)">' + formatMXN(t.totalVendido) + '</strong> y empezará un turno nuevo.</p>'
          + '<div class="row mt"><button type="button" class="btn btn-gold grow" onclick="App.doCloseCorte()">Sí, cerrar corte</button>'
          + '<button type="button" class="btn btn-outline grow" onclick="App.cancelCloseCorte()">Cancelar</button></div>';
      } else {
        html += '<button type="button" class="btn btn-gold" onclick="App.askCloseCorte()">Cerrar corte de venta</button>';
      }
      html += '</div>';
    }

    if (data.cortes.length > 0) {
      html += '<h2 class="section-title">Cortes anteriores <span style="font-size:14px;color:var(--muted)">(' + data.cortes.length + ')</span></h2>';
      data.cortes.forEach(function (corte) {
        var open = openCorteId === corte.id;
        html += '<article class="account"><button type="button" class="account-head" onclick="App.toggleCorte(\'' + corte.id + '\')">'
          + '<div><p class="name" style="font-size:14px">Turno #' + corte.shift_id + ' · ' + formatDateTime(corte.closed_at) + '</p>'
          + '<p class="meta">' + corte.total_bebidas + ' bebidas · Efectivo ' + formatMXN(corte.total_efectivo) + ' · Tarjeta ' + formatMXN(corte.total_tarjeta) + '</p></div>'
          + '<p class="account-total">' + formatMXN(corte.total_vendido) + '</p></button>';
        if (open) {
          html += '<div class="account-body">'
            + '<p class="eyebrow">Por bebida</p><ul class="kv-list">';
          corte.by_drink.forEach(function (r) {
            html += '<li><span>' + esc(r.drink_name) + ' × ' + r.qty + '</span><span class="bold">' + formatMXN(r.total) + '</span></li>';
          });
          html += '</ul><p class="eyebrow" style="margin-top:12px">Por mesa</p><ul class="kv-list">';
          corte.by_mesa.forEach(function (r) {
            html += '<li><span>Mesa ' + r.mesa + ' · ' + r.bebidas + ' bebidas</span><span class="bold">' + formatMXN(r.total) + '</span></li>';
          });
          html += '</ul></div>';
        }
        html += '</article>';
      });
    }
    $("view-corte").innerHTML = html;
  }

  /* ---------------- Render: Admin ---------------- */
  function syncLabel() {
    if (syncState === "synced") return "Sincronizado con Supabase";
    if (syncState === "syncing") return "Sincronizando…";
    if (syncState === "error") return "Error de sincronización (datos seguros en este dispositivo)";
    return "Modo local";
  }
  function renderAdmin() {
    var html = "";
    html += '<div class="card card-gold"><h2>Administración</h2><ul class="kv-list">'
      + '<li><span>Conexión</span><strong style="color:' + (online ? 'var(--green)' : '#fbbf24') + '">' + (online ? 'En línea' : 'Sin conexión (modo offline)') + '</strong></li>'
      + '<li><span>Base de datos</span><strong>' + (supabaseOn ? 'Supabase conectado' : 'Modo demo local') + '</strong></li>'
      + '<li><span>Estado</span><strong>' + syncLabel() + '</strong></li>'
      + '<li><span>Turno actual</span><strong>#' + data.shift_id + ' · Bebidas en el menú: ' + data.drinks.filter(function (d) { return d.active; }).length + '</strong></li>'
      + '</ul>';
    if (!supabaseOn) {
      html += '<p class="hint" style="margin-top:8px">Para conectar la nube, llena SUPABASE_URL y SUPABASE_ANON_KEY en js/config.js y ejecuta supabase/schema.sql en el editor SQL de Supabase. Sin eso, la app guarda todo en este dispositivo.</p>';
    }
    html += '</div>';

    html += '<div class="card"><h3>Agregar bebida</h3><div class="stack mt">'
      + '<input class="input" placeholder="Nombre de la bebida" value="' + esc(adminName) + '" oninput="App.setAdminName(this.value)" />'
      + '<div class="row"><select class="select grow" onchange="App.setAdminCat(this.value)">';
    CATEGORIES.forEach(function (c) {
      html += '<option value="' + c + '"' + (adminCat === c ? ' selected' : '') + '>' + c + '</option>';
    });
    html += '</select><input class="input shrink" style="width:130px" placeholder="Precio MXN" inputmode="numeric" value="' + esc(adminPrice) + '" oninput="App.setAdminPrice(this.value)" /></div>'
      + '<input class="input" placeholder="Descripción corta (opcional)" value="' + esc(adminDesc) + '" oninput="App.setAdminDesc(this.value)" />'
      + '<button type="button" class="btn btn-gold" ' + ((!adminName.trim() || !adminPrice) ? 'disabled' : '') + ' onclick="App.addDrinkAdmin()">Guardar bebida</button></div></div>';

    html += '<h3 class="section-title">Catálogo del club</h3>';
    CATEGORIES.forEach(function (cat) {
      var list = data.drinks.filter(function (d) { return d.category === cat; });
      if (list.length === 0) return;
      html += '<p class="cat-label">' + cat + '</p><ul class="admin-list">';
      list.forEach(function (drink) {
        if (editingDrinkId === drink.id) {
          html += '<li><div class="stack">'
            + '<input class="input" value="' + esc(editName) + '" oninput="App.setEditName(this.value)" />'
            + '<div class="row"><input class="input shrink" style="width:110px" inputmode="numeric" value="' + esc(editPrice) + '" oninput="App.setEditPrice(this.value)" />'
            + '<input class="input grow" value="' + esc(editDesc) + '" oninput="App.setEditDesc(this.value)" /></div>'
            + '<div class="row"><button type="button" class="btn btn-gold grow" onclick="App.saveEditDrink()">Guardar</button>'
            + '<button type="button" class="btn btn-outline grow" onclick="App.cancelEditDrink()">Cancelar</button></div></div></li>';
        } else {
          html += '<li class="' + (drink.active ? '' : 'inactive') + '"><div class="admin-row"><div style="min-width:0">'
            + '<p class="aname">' + esc(drink.name) + (drink.active ? '' : ' <span style="font-size:12px;color:var(--muted)">(inactiva)</span>') + '</p>'
            + '<p class="aprice">' + formatMXN(drink.price) + '</p></div>'
            + '<div class="admin-actions">'
            + '<button type="button" class="mini-btn" onclick="App.toggleDrink(\'' + drink.id + '\')">' + (drink.active ? 'Desactivar' : 'Activar') + '</button>'
            + '<button type="button" class="mini-btn gold" onclick="App.startEditDrink(\'' + drink.id + '\')">Editar</button>';
          if (deleteDrinkId === drink.id) {
            html += '<button type="button" class="mini-btn solid-red" onclick="App.confirmDeleteDrink(\'' + drink.id + '\')">Confirmar</button>';
          } else {
            html += '<button type="button" class="mini-btn red" onclick="App.askDeleteDrink(\'' + drink.id + '\')">Eliminar</button>';
          }
          html += '</div></div></li>';
        }
      });
      html += '</ul>';
    });

    html += '<div class="card card-danger"><h3 style="color:var(--red)">Zona de peligro</h3>'
      + '<p class="hint">Restablece la app a los datos de demostración: se borran cuentas, consumos, pagos y cortes del dispositivo.</p>';
    if (resetConfirm) {
      html += '<div class="row mt"><button type="button" class="btn btn-danger grow" onclick="App.doResetDemo()">Sí, restablecer todo</button>'
        + '<button type="button" class="btn btn-outline grow" onclick="App.cancelResetDemo()">Cancelar</button></div>';
    } else {
      html += '<button type="button" class="btn btn-danger-outline mt" onclick="App.askResetDemo()">Restablecer datos de demostración</button>';
    }
    html += '</div>';
    $("view-admin").innerHTML = html;
  }

  /* ---------------- Render general ---------------- */
  function renderAll() {
    renderHeader();
    if (currentView === "menu") renderMenu();
    else if (currentView === "cuentas") renderCuentas();
    else if (currentView === "corte") renderCorte();
    else if (currentView === "admin") renderAdmin();
  }
  function setView(view) {
    currentView = view;
    ["menu", "cuentas", "corte", "admin"].forEach(function (v) {
      $("view-" + v).classList.toggle("hidden", v !== view);
    });
    var btns = document.querySelectorAll(".nav-btn");
    btns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-view") === view); });
    renderAll();
    window.scrollTo(0, 0);
  }

  /* ---------------- API pública (onclick) ---------------- */
  window.App = {
    setView: setView,
    setCategory: function (c) { menuCategory = c; renderMenu(); },
    selectAccount: function (id) { selectedAccountId = id || null; renderMenu(); },
    toggleNewAccountMenu: function () { showNewAccountMenu = !showNewAccountMenu; renderMenu(); },
    setMenuName: function (v) { menuName = v; },
    setMenuMesa: function (v) { menuMesa = v.replace(/[^0-9]/g, ""); },
    createAccountFromMenu: function () {
      var mesaNum = parseInt(menuMesa, 10);
      if (!menuName.trim() || isNaN(mesaNum) || mesaNum <= 0) return;
      createAccount(menuName, mesaNum);
      menuName = ""; menuMesa = ""; showNewAccountMenu = false;
      showToast("Cuenta creada. Ya puedes agregar bebidas.");
      renderMenu();
    },
    addDrinkToAccount: function (drinkId) {
      var sel = selectedAccount();
      if (!sel) { showNewAccountMenu = true; showToast("Primero crea o elige la cuenta de la persona."); renderMenu(); return; }
      var drink = null;
      data.drinks.forEach(function (d) { if (d.id === drinkId) drink = d; });
      if (!drink) return;
      addItem(sel.id, drink, 1);
      showToast(drink.name + " agregado a " + sel.person_name + ".");
      renderMenu();
    },
    setAccName: function (v) { accName = v; },
    setAccMesa: function (v) { accMesa = v.replace(/[^0-9]/g, ""); },
    createAccountFromCuentas: function () {
      var mesaNum = parseInt(accMesa, 10);
      if (!accName.trim() || isNaN(mesaNum) || mesaNum <= 0) return;
      var acc = createAccount(accName, mesaNum);
      accName = ""; accMesa = ""; expandedAccountId = acc.id;
      renderCuentas();
    },
    toggleAccount: function (id) { expandedAccountId = expandedAccountId === id ? null : id; confirmPayId = null; renderCuentas(); },
    changeQty: function (itemId, qty) { setItemQty(itemId, qty); renderCuentas(); },
    removeItem: function (itemId) { removeItem(itemId); renderCuentas(); },
    setPayMethod: function (m) { payMethod = m; renderCuentas(); },
    askPay: function (id) { confirmPayId = id; renderCuentas(); },
    confirmPay: function (id) { closeAccount(id, payMethod); confirmPayId = null; expandedAccountId = null; showToast("Cuenta cobrada en " + payMethod + "."); renderCuentas(); },
    askCloseCorte: function () { corteConfirming = true; renderCorte(); },
    cancelCloseCorte: function () { corteConfirming = false; renderCorte(); },
    doCloseCorte: function () {
      var corte = closeCorte();
      corteConfirming = false;
      if (corte) { lastClosed = corte.closed_at; showToast("Corte cerrado. Turno nuevo en curso."); }
      renderCorte();
    },
    toggleCorte: function (id) { openCorteId = openCorteId === id ? null : id; renderCorte(); },
    setAdminName: function (v) { adminName = v; },
    setAdminCat: function (v) { adminCat = v; },
    setAdminPrice: function (v) { adminPrice = v.replace(/[^0-9]/g, ""); },
    setAdminDesc: function (v) { adminDesc = v; },
    addDrinkAdmin: function () {
      var p = parseInt(adminPrice, 10);
      if (!adminName.trim() || isNaN(p) || p < 0) return;
      addDrink({ name: adminName, category: adminCat, price: p, description: adminDesc });
      adminName = ""; adminPrice = ""; adminDesc = "";
      showToast("Bebida guardada en el menú.");
      renderAdmin();
    },
    toggleDrink: function (id) {
      var drink = null;
      data.drinks.forEach(function (d) { if (d.id === id) drink = d; });
      if (drink) updateDrink(id, { active: !drink.active });
      renderAdmin();
    },
    startEditDrink: function (id) {
      var drink = null;
      data.drinks.forEach(function (d) { if (d.id === id) drink = d; });
      if (!drink) return;
      editingDrinkId = id; editName = drink.name; editPrice = String(drink.price); editDesc = drink.description;
      renderAdmin();
    },
    setEditName: function (v) { editName = v; },
    setEditPrice: function (v) { editPrice = v.replace(/[^0-9]/g, ""); },
    setEditDesc: function (v) { editDesc = v; },
    saveEditDrink: function () {
      if (!editingDrinkId) return;
      var p = parseInt(editPrice, 10);
      if (!editName.trim() || isNaN(p) || p < 0) return;
      updateDrink(editingDrinkId, { name: editName.trim(), price: p, description: editDesc.trim() });
      editingDrinkId = null;
      renderAdmin();
    },
    cancelEditDrink: function () { editingDrinkId = null; renderAdmin(); },
    askDeleteDrink: function (id) { deleteDrinkId = id; renderAdmin(); },
    confirmDeleteDrink: function (id) { deleteDrink(id); deleteDrinkId = null; renderAdmin(); },
    askResetDemo: function () { resetConfirm = true; renderAdmin(); },
    cancelResetDemo: function () { resetConfirm = false; renderAdmin(); },
    doResetDemo: function () { resetDemo(); resetConfirm = false; showToast("Datos restablecidos."); renderAll(); }
  };

  /* ---------------- Inicio ---------------- */
  function updateOnline() {
    online = navigator.onLine;
    renderHeader();
    if (online && supabaseOn) schedulePush();
  }
  window.addEventListener("online", updateOnline);
  window.addEventListener("offline", updateOnline);

  async function initRemote() {
    if (!supabaseOn) { syncState = "local"; renderAll(); return; }
    syncState = "syncing"; renderHeader();
    var remote = await window.NIN_DB.loadRemote();
    if (!remote) { syncState = "error"; renderAll(); return; }
    if (!remote.drinks || remote.drinks.length === 0) {
      var ok = await window.NIN_DB.pushAll(data);
      syncState = ok ? "synced" : "error";
      renderAll();
      return;
    }
    var next = {
      drinks: remote.drinks,
      accounts: remote.accounts || [],
      items: remote.items || [],
      payments: remote.payments || [],
      cortes: remote.cortes || [],
      shift_id: (remote.cortes && remote.cortes.length)
        ? Math.max.apply(null, remote.cortes.map(function (c) { return c.shift_id; })) + 1
        : data.shift_id
    };
    var remoteEmpty = next.accounts.length === 0 && next.items.length === 0 && next.payments.length === 0;
    if (remoteEmpty && data.accounts.length > 0) {
      var ok2 = await window.NIN_DB.pushAll(data);
      syncState = ok2 ? "synced" : "error";
    } else {
      data = next;
      saveLocal();
      syncState = "synced";
    }
    renderAll();
  }

  /* ---------------- Instalación PWA ---------------- */
  var deferredPrompt = null;
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function showInstallBtn() {
    var b = $("install-btn");
    if (b && !isStandalone()) b.classList.remove("hidden");
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBtn();
  });
  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    var b = $("install-btn");
    if (b) b.classList.add("hidden");
    var h = $("install-hint");
    if (h) h.classList.add("hidden");
    showToast("App instalada. Ábrela desde tu pantalla de inicio.");
  });
  (function () {
    var b = $("install-btn");
    if (b) b.addEventListener("click", function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
      } else {
        var h = $("install-hint");
        if (h) h.classList.remove("hidden");
      }
    });
    var c = $("install-hint-close");
    if (c) c.addEventListener("click", function () {
      var h = $("install-hint");
      if (h) h.classList.add("hidden");
    });
    /* iPhone/iPad no tienen aviso automático de instalación:
       se muestra el botón con las instrucciones manuales. */
    if (/iphone|ipad|ipod/i.test(window.navigator.userAgent)) showInstallBtn();
  })();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function (err) {
        console.warn("[NIN30N1] Service Worker no registrado:", err);
      });
    });
  }

  renderAll();
  initRemote();
  setTimeout(function () {
    var splash = $("splash");
    if (splash) {
      splash.classList.add("out");
      setTimeout(function () { splash.style.display = "none"; }, 550);
    }
  }, 600);
})();
