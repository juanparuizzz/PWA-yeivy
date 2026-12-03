/* NIN30N1 — Capa de datos (js/db.js)
 * ---------------------------------------------------------------
 * Se encarga de todo lo relacionado con Supabase:
 * - Crea el cliente con la URL y la anon key de js/config.js.
 * - Lee los datos de la nube (loadRemote).
 * - Sube los datos locales a la nube (pushAll).
 *
 * Si no hay configuración o no hay internet, la app trabaja en
 * modo demo local (localStorage) y estas funciones no hacen nada.
 * Toda la lógica de negocio (cuentas, totales, corte) vive en app.js.
 */
(function () {
  "use strict";

  var cfg = window.NIN30N1_CONFIG || {};
  var url = String(cfg.SUPABASE_URL || "").trim();
  var key = String(cfg.SUPABASE_ANON_KEY || "").trim();

  var hasLib = typeof window.supabase !== "undefined" && window.supabase && typeof window.supabase.createClient === "function";
  var configured = Boolean(url && key && hasLib);
  var client = configured ? window.supabase.createClient(url, key) : null;

  function table(name) {
    return client.from(name);
  }

  /* Lee todo el estado desde Supabase. Devuelve null si no está
   * configurado o si hubo un error de red. */
  async function loadRemote() {
    if (!client) return null;
    try {
      var drinks = await table("drinks").select("*").order("name");
      if (drinks.error) throw drinks.error;
      var acc = await table("accounts").select("*").order("created_at");
      if (acc.error) throw acc.error;
      var itm = await table("account_items").select("*");
      if (itm.error) throw itm.error;
      var pay = await table("payments").select("*").order("created_at");
      if (pay.error) throw pay.error;
      var cor = await table("cortes").select("*").order("closed_at", { ascending: false });
      if (cor.error) throw cor.error;
      return {
        drinks: drinks.data || [],
        accounts: acc.data || [],
        items: itm.data || [],
        payments: pay.data || [],
        cortes: cor.data || []
      };
    } catch (err) {
      console.warn("[NIN30N1] No se pudo leer Supabase:", err && err.message ? err.message : err);
      return null;
    }
  }

  /* Sube todo el estado local a Supabase (upsert por tabla).
   * Devuelve true si todo se guardó, false si falló algo. */
  async function pushAll(data) {
    if (!client) return false;
    try {
      var r1 = await table("drinks").upsert(
        data.drinks.map(function (d) {
          return { id: d.id, name: d.name, category: d.category, price: d.price, description: d.description, active: d.active };
        })
      );
      if (r1.error) throw r1.error;

      var r2 = await table("accounts").upsert(
        data.accounts.map(function (a) {
          return {
            id: a.id,
            person_name: a.person_name,
            mesa: a.mesa,
            status: a.status,
            payment_method: a.payment_method || null,
            shift_id: a.shift_id,
            created_at: a.created_at,
            paid_at: a.paid_at || null
          };
        })
      );
      if (r2.error) throw r2.error;

      // Ítems: subir los actuales y borrar los que ya no existen localmente.
      var remoteItems = await table("account_items").select("id");
      if (remoteItems.error) throw remoteItems.error;
      var localIds = {};
      data.items.forEach(function (i) { localIds[i.id] = true; });
      var toDelete = (remoteItems.data || []).map(function (r) { return r.id; }).filter(function (id) { return !localIds[id]; });
      if (toDelete.length > 0) {
        var del = await table("account_items").delete().in("id", toDelete);
        if (del.error) throw del.error;
      }
      if (data.items.length > 0) {
        var r3 = await table("account_items").upsert(
          data.items.map(function (i) {
            return { id: i.id, account_id: i.account_id, drink_id: i.drink_id, drink_name: i.drink_name, qty: i.qty, unit_price: i.unit_price };
          })
        );
        if (r3.error) throw r3.error;
      }

      if (data.payments.length > 0) {
        var r4 = await table("payments").upsert(
          data.payments.map(function (p) {
            return { id: p.id, account_id: p.account_id, method: p.method, amount: p.amount, created_at: p.created_at };
          })
        );
        if (r4.error) throw r4.error;
      }

      if (data.cortes.length > 0) {
        var r5 = await table("cortes").upsert(
          data.cortes.map(function (c) {
            return {
              id: c.id,
              shift_id: c.shift_id,
              closed_at: c.closed_at,
              total_vendido: c.total_vendido,
              total_efectivo: c.total_efectivo,
              total_tarjeta: c.total_tarjeta,
              total_bebidas: c.total_bebidas,
              by_drink: c.by_drink,
              by_mesa: c.by_mesa
            };
          })
        );
        if (r5.error) throw r5.error;
      }
      return true;
    } catch (err) {
      console.warn("[NIN30N1] No se pudo sincronizar con Supabase:", err && err.message ? err.message : err);
      return false;
    }
  }

  window.NIN_DB = {
    configured: configured,
    loadRemote: loadRemote,
    pushAll: pushAll
  };
})();
