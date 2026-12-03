-- ============================================================
-- NIN30N1 — Esquema de base de datos (Supabase / PostgreSQL)
-- Proyecto final: Aplicaciones Web Progresivas (IDGS)
-- Cómo usarlo:
--   1. Crea un proyecto en https://supabase.com
--   2. Abre el editor SQL (SQL Editor > New query)
--   3. Pega todo este archivo y pulsa "Run"
--   4. Copia la Project URL y la anon key (Settings > API)
--      a js/config.js (SUPABASE_URL y SUPABASE_ANON_KEY)
--      en tu proyecto mi-pwa-utna. Sin eso la app trabaja en
--      modo demo local (localStorage).
-- ============================================================

-- ---------- Tabla: drinks (catálogo de bebidas) ----------
create table if not exists public.drinks (
  id text primary key,
  name text not null,
  category text not null check (category in ('Botellas','Coctelería','Cervezas','Shots','Destilados')),
  price integer not null check (price >= 0),
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Tabla: accounts (cuentas por persona) ----------
create table if not exists public.accounts (
  id text primary key,
  person_name text not null,
  mesa integer not null check (mesa > 0),
  status text not null default 'abierta' check (status in ('abierta','pagada')),
  payment_method text check (payment_method in ('efectivo','tarjeta')),
  shift_id integer not null default 1,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- ---------- Tabla: account_items (consumo de cada cuenta) ----------
create table if not exists public.account_items (
  id text primary key,
  account_id text not null references public.accounts(id) on delete cascade,
  drink_id text not null references public.drinks(id),
  drink_name text not null,
  qty integer not null check (qty > 0),
  unit_price integer not null check (unit_price >= 0)
);

-- ---------- Tabla: payments (pagos por cuenta) ----------
create table if not exists public.payments (
  id text primary key,
  account_id text not null references public.accounts(id) on delete cascade,
  method text not null check (method in ('efectivo','tarjeta')),
  amount integer not null check (amount >= 0),
  created_at timestamptz not null default now()
);

-- ---------- Tabla: cortes (cortes de venta por turno) ----------
create table if not exists public.cortes (
  id text primary key,
  shift_id integer not null,
  closed_at timestamptz not null default now(),
  total_vendido integer not null default 0,
  total_efectivo integer not null default 0,
  total_tarjeta integer not null default 0,
  total_bebidas integer not null default 0,
  by_drink jsonb not null default '[]'::jsonb,
  by_mesa jsonb not null default '[]'::jsonb
);

-- ---------- Índices ----------
create index if not exists idx_accounts_shift on public.accounts (shift_id, status);
create index if not exists idx_items_account on public.account_items (account_id);
create index if not exists idx_payments_account on public.payments (account_id);
create index if not exists idx_cortes_shift on public.cortes (shift_id);

-- ---------- RLS (Row Level Security) ----------
-- Proyecto escolar sin login: cualquier persona que use la app puede
-- leer y escribir (políticas abiertas para el rol anon). En producción
-- real se restringiría por usuario autenticado.
alter table public.drinks enable row level security;
alter table public.accounts enable row level security;
alter table public.account_items enable row level security;
alter table public.payments enable row level security;
alter table public.cortes enable row level security;

create policy "Acceso abierto a drinks" on public.drinks
  for all to anon, authenticated using (true) with check (true);
create policy "Acceso abierto a accounts" on public.accounts
  for all to anon, authenticated using (true) with check (true);
create policy "Acceso abierto a account_items" on public.account_items
  for all to anon, authenticated using (true) with check (true);
create policy "Acceso abierto a payments" on public.payments
  for all to anon, authenticated using (true) with check (true);
create policy "Acceso abierto a cortes" on public.cortes
  for all to anon, authenticated using (true) with check (true);

-- ---------- Catálogo inicial de bebidas (precios en MXN) ----------
insert into public.drinks (id, name, category, price, description, active) values
  ('d01','Don Julio 70 · 750 ml','Botellas',2850,'Tequila cristalino añejo, suave y elegante.',true),
  ('d02','Buchanan''s 12 años · 750 ml','Botellas',2350,'Whisky escocés de 12 años, el favorito de la casa.',true),
  ('d03','Johnnie Walker Black Label · 750 ml','Botellas',2150,'Blended scotch whisky, notas ahumadas.',true),
  ('d04','Moët & Chandon Impérial · 750 ml','Botellas',3450,'Champagne brut, celebración en cada copa.',true),
  ('d05','Maestro Dobel Diamante · 750 ml','Botellas',2950,'Tequila cristalino reposado, edición diamante.',true),
  ('d06','Grey Goose · 750 ml','Botellas',2650,'Vodka premium francés, destilado 5 veces.',true),
  ('d07','Margarita Clásica','Coctelería',180,'Tequila, triple sec y limón fresco, escarchada.',true),
  ('d08','Mojito NIN30N1','Coctelería',175,'Ron blanco, hierbabuena, limón y soda.',true),
  ('d09','Cosmopolitan','Coctelería',200,'Vodka, triple sec, arándano y limón.',true),
  ('d10','Old Fashioned','Coctelería',220,'Bourbon, azúcar, angostura y naranja.',true),
  ('d11','Espresso Martini','Coctelería',215,'Vodka, licor de café y espresso recién hecho.',true),
  ('d12','Paloma Rosa','Coctelería',165,'Tequila, toronja rosa, sal de gusano y soda.',true),
  ('d13','Corona Extra','Cervezas',70,'Cerveza lager mexicana, con limón y sal.',true),
  ('d14','Modelo Especial','Cervezas',70,'Lager dorada, la más pedida del club.',true),
  ('d15','Heineken','Cervezas',80,'Lager premium holandesa.',true),
  ('d16','Stella Artois','Cervezas',95,'Lager belga, servida en copa fría.',true),
  ('d17','Michelob Ultra','Cervezas',85,'Lager ligera, baja en calorías.',true),
  ('d18','Shot de Tequila','Shots',90,'Tequila blanco con limón y sal.',true),
  ('d19','Shot de Jägermeister','Shots',100,'Licor de hierbas alemán, servido helado.',true),
  ('d20','B-52','Shots',120,'Kahlúa, Baileys y Grand Marnier en capas.',true),
  ('d21','Kamikaze','Shots',110,'Vodka, triple sec y limón.',true),
  ('d22','Whisky · copa','Destilados',180,'Whisky escocés en las rocas.',true),
  ('d23','Vodka · copa','Destilados',160,'Vodka premium con mezclador a elegir.',true),
  ('d24','Tequila Reposado · copa','Destilados',170,'Tequila reposado con sangrita.',true),
  ('d25','Mezcal Artesanal · copa','Destilados',185,'Mezcal oaxaqueño con sal de gusano y naranja.',true),
  ('d26','Gin Premium · copa','Destilados',175,'Gin con tónica premium y botánicos.',true)
on conflict (id) do nothing;
