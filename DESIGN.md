# Design Specification — Koin Quest (terminal game 8-bit)

## 1. Brand & Visual Identity

| Property | Value |
|----------|-------|
| **App Name** | Koin |
| **Mascot** | Koin, koin kuning piksel 14×14 (`components/common/Mascot.tsx`, versi hidup `LiveMascot`), juga nama AI-nya |
| **Gaya** | HUD game: warna rata, bingkai piksel di luar kotak, sudut siku, tanpa gradien, tanpa ikon hiasan |
| **Istilah** | Jatah harian = HP, budget = perisai, tabungan = misi, mencatat = XP dan level, akun uang = dompet |
| **Latar** | Navy `#1B1D3A` (malam, utama) · `#E9EDFF` (siang), selalu dengan grid 16px (`bg-grid`) |
| **Panel** | `#2A2D5C` (malam) · `#FFFFFF` (siang) |
| **Tinta / bingkai** | `#0B0C1F` (malam) · `#141630` (siang), token `line`, `ink` |
| **Warna arti** | hijau `#5CE07A` (aman, masuk, aksi utama), kuning `#FFD23F` (judul, menipis, tombol "+ … baru"), pink `#FF6FA1` (keluar, pecah, hapus), langit `#5AD1FF` (transfer, log, kolom isian), merah `#FF4F6D` (hampir habis) |
| **Teks berwarna** | `text-income`, `text-expense`, `text-gold`, `text-signal`: otomatis lebih gelap di mode siang |
| **Font** | **VT323** untuk semua teks (`font-sans`), **Press Start 2P** untuk judul, label kecil, dan tombol (`font-pixel`). Hanya satu ketebalan, jangan pakai `font-bold` |
| **Kapital** | Semua huruf besar lewat `body`; kalimat penjelas panjang, isian, dan email pakai `normal-case` |
| **Uang** | Angka saja tanpa "Rp" (`formatCurrency`), keluar `−`, masuk `+` |
| **Bingkai** | `shadow-frame` (4px), `shadow-frame-sm` (3px), `shadow-hud` (panel utama). Digambar di luar kotak: jangan taruh mepet di dalam `overflow-hidden` |
| **Tekan** | Tombol punya sisi bawah 4px (`shadow-press-*`) yang hilang saat ditekan |
| **Teks di atas warna cerah** | Selalu `text-ink`, di mode siang maupun malam |

Acuan ukuran: sketsa 390×844, jarak tepi 20px, jarak antarbagian 20–28px, tinggi tombol dan kolom isian 46px, tombol utama 52px.

### Komponen tema
- `PageHeader`: judul kuning + satu kalimat penjelas
- `Panel` + `PixelLabel`: kotak HUD dengan label kecil di atasnya; `hero` untuk panel utama halaman
- `HpBar` / `HpRow`: bar 10 kotak; hijau >50%, kuning >25%, merah sisanya, `broken` = perisai pecah
- `LogRow`: baris terminal `> NAMA … −7.000`, boleh dengan rincian kecil dan `RowMenu` (titik tiga)
- `MascotBubble` / `DialogBox`: Koin + kotak dialog; satu per halaman, isinya komentar atas data
- `PillTabs`: pilihan mendatar; `FormField`: label + isian + pesan kesalahan
- `PixelIcon`: tanda kecil (panah, centang, silang, titik tiga, bintang). Ikon lucide hanya untuk kategori milik pengguna (`CategorySticker`)

### Kerangka halaman
`PageHeader` → panel ringkasan → dialog Koin → daftar → satu tombol kuning selebar layar di bawah ("+ … baru").
Jangan menambah kartu bertumpuk: daftar cukup baris tanpa kotak.

## 2. Layout & Responsiveness

```
Breakpoints (Tailwind default):
- sm:  640px   → Mobile landscape / small tablet
- md:  768px   → Tablet portrait
- lg:  1024px  → Tablet landscape / small desktop
- xl:  1280px  → Desktop
- 2xl: 1536px  → Large desktop
```

### Layout Regions

| Region | HP (< lg) | Laptop (≥ lg) |
|--------|-----------|----------------|
| **Navigasi** | Bar bawah teks: BASE, DOMPET, LOG, QUEST, MENU | Sidebar tinta 236px berisi semua halaman, tema, bahasa, keluar |
| **Isi** | Satu kolom, tepi 20px | Dua kolom, maksimal 1240px |
| **Catat cepat** | Kolom perintah + ENTER menempel di atas bar bawah (BASE) | Sama, menempel di bawah layar |
| **Fitur lain** | Halaman MENU | Sidebar |

## 3. Core Pages & Components

### 3.1 Pages (App Router Structure)

```
/ (root) → redirect to /dashboard
/dashboard          → Ringkasan bulanan, grafik, quick actions
/transactions       → List + filter + infinite scroll
/transactions/new   → Form transaksi (modal di mobile, page di desktop)
/categories         → CRUD kategori (icon + color picker)
/budgets            → Budget per kategori + progress
/accounts           → CRUD akun + saldo
/settings           → Profile, currency, language, theme, export
/auth/login         → Email/password + register link
/auth/register      → Register + email verification
/auth/forgot-password → Reset password flow
```

### 3.2 Key Components

| Component | Variants | Notes |
|-----------|----------|-------|
| **LogRow** | detail, nilai, menu titik tiga | Dipakai di Log, Rutin, Scan, Statistik |
| **CategoryChip** | icon + label, color bg | Used in forms, filters, chips |
| **AccountSelector** | dropdown + balance preview | Header + transaction form |
| **CurrencyInput** | auto-format (IDR default), keyboard optimized | `Intl.NumberFormat` |
| **DatePicker** | native `<input type="date">` + preset chips (Today, This Week, This Month) | |
| **MonthBars** | 6 bulan, masuk vs keluar | Balok bersegmen + tabel angka, tanpa pustaka grafik |
| **HpRow** | green / yellow / red / sky / broken | Tap = ubah budget |
| **BottomNav** | BASE, DOMPET, LOG, QUEST, MENU | Hanya HP; lencana pengingat di MENU |
| **Sidebar** | Teks, tidak dilipat | Hanya laptop |
| **LocaleTabs** | ID / EN | Sidebar dan MENU |
| **ThemeTabs** | Siang / Malam / Otomatis | Sidebar dan MENU |

## 4. Forms & Validation

| Field | Validation | UX |
|-------|------------|----|
| **Amount** | Required, > 0, max 2 decimals | Live format, clear button |
| **Category** | Required (select existing or create inline) | Searchable combobox |
| **Account** | Required | Default = last used |
| **Date** | Required, ≤ today (expense), ≤ future (income) | Preset chips |
| **Note** | Optional, max 500 chars | Auto-expand textarea |
| **Recurring** | Toggle → shows frequency select | Monthly, Weekly, Custom |

**Validation Library**: Zod + React Hook Form (server + client shared schemas)

## 5. Internationalization (i18n)

### Supported Locales
| Code | Name | Flag | RTL? |
|------|------|------|------|
| `id` | Indonesia | 🇮🇩 | No |
| `en` | English | 🇺🇸 | No |
| `zh` | 中文 (简体) | 🇨🇳 | No |
| `ja` | 日本語 | 🇯🇵 | No |
| `ko` | 한국어 | 🇰🇷 | No |

### Implementation
- **Library**: `next-intl` (App Router compatible)
- **Routing**: `/[locale]/...` — locale prefix mandatory
- **Default**: `id` (Indonesia)
- **Detection**: `Accept-Language` header → cookie → default
- **Translation Files**: `messages/{locale}.json` (flat keys)
- **Currency/Number/Date**: `Intl` APIs per locale (not hardcoded)

### Key Translation Namespaces
```
common          → buttons, labels, empty states
auth            → login, register, password reset
dashboard       → summary cards, chart labels
transactions    → list, form, filters, categories
budgets         → budget cards, progress, alerts
accounts        → account types, balances
settings        → profile, preferences, danger zone
errors          → validation, toast, server errors
```

## 6. Accessibility (WCAG 2.1 AA)

- Semantic HTML (`<nav>`, `<main>`, `<section>`, `<article>`)
- Focus visible: `focus-visible:ring-2 focus-visible:ring-primary`
- Color contrast: ≥ 4.5:1 text, ≥ 3:1 UI elements
- ARIA labels on icon-only buttons
- Keyboard navigation: Tab order logical, Escape closes modals
- Screen reader: Live regions for toasts, budget alerts
- Reduced motion: `prefers-reduced-motion` disables animations

## 7. Animation & Micro-interactions

| Pemicu | Animasi |
|--------|---------|
| Koin diam | Melompat dua langkah (`animate-koin-hop`), berkedip; tap = kalimat berikutnya |
| Kursor kolom perintah | Berkedip 1 detik (`animate-koin-cursor`) |
| Perisai pecah | Teks berkedip (`animate-koin-flash`) |
| Catatan tersimpan | Koin merayakan (`celebrateKoin`) |

Gerak selalu bertahap (`steps()`), bukan mulus, dan mati saat `prefers-reduced-motion`.

## 8. Empty States & Error Handling

| Keadaan | Tampilan |
|---------|----------|
| Belum ada data | `EmptyState`: Koin + dialog + satu tombol |
| Gagal menyimpan | Toast pink berisi sebabnya |
| Offline | `public/offline.html` |
| Database tidak bisa dihubungi | `public/maintenance.html`, mencoba lagi tiap 15 detik |
| Halaman tidak ada | `src/app/not-found.tsx` |

## 9. PWA Configuration

| Property | Value |
|----------|-------|
| **Manifest** | `name`, `short_name`, `icons` (192, 512), `theme_color`, `background_color`, `display: standalone` |
| **Service Worker** | Workbox: `StaleWhileRevalidate` for assets, `NetworkFirst` for API |
| **Offline Page** | Custom `/offline` with cached dashboard snapshot |
| **Install Prompt** | Custom banner after 3 visits + 2 min engagement |

## 10. Design Tokens

Token warna ada di `src/app/globals.css` sebagai kanal RGB (`--primary: 92 224 122;`) untuk `:root` dan `.dark`,
lalu dipetakan di `tailwind.config.ts` sebagai `rgb(var(--x) / <alpha-value>)` supaya modifier opasitas berfungsi.
Token tambahan: `line`, `ink`, `cream`, `income`, `expense`, `gold`, `signal`, `segment`, `bubble`,
`cartoon.{lime,pink,sky,yellow,red,…}`, `shadow-frame*`, `shadow-hud`, `shadow-field*`, `shadow-press-*`, `font-pixel`.
Nama bayangan dan ukuran baru harus ikut didaftarkan di `cn()` (`src/lib/utils.ts`).

---

**Version**: 3.0 (Koin Quest)  
**Last Updated**: 2026-12-25
