El-Bendary Pharmacies — albendary
رعاية من القلب ♥
Official website, store, and pharmacy operating system for El-Bendary Pharmacies.

Built on MoSTa® — Let's Live The Future Now

Live: https://www.bendaryph.com
Hotline: 01200400094
Catalog: 22,254 products live in Neon
Branches: 12 active — 11 + Hacienda North Coast
Coming soon: Alexandria / New Cairo / Sharm El Sheikh

DevOps By (MoSTa® | Let's Live The Future Now)
Verified By Meta

What is this?
One repo, two experiences — fully separated:

For Customers
Store + search by Arabic / English name, active ingredient, or barcode
Offers — real Bendary offer images only
Branches + Hotline + WhatsApp
Prescription upload + Track order
BenDa ChaT — one small floating button only
Blog / Articles + Drug Dictionary — 80,000+ items / 3,000+ symptoms & treatments
No prices — only أضف للسلة
No SKU, no AD SPACE, no system words, no install popups
For Staff (hidden from customers)
POS + Invoices + Paymob (Card / Wallet) + Cash
Full price / discount / total / pack / stock
Inventory + Shortage Notebook + Expiry + Vendors + Purchase Orders
CRM + Campaigns + Loyalty
Omni-Channel Call Center — WhatsApp + Facebook Messenger + Instagram + Website + Phone
HR + Careers + Recruitment
Reports — Sales / Inventory / Purchase / Branch / Team — Real-Time
Email sending from department addresses via Resend API
Roles: Manager / Pharmacist / Delivery / Accountant — No Admin role

Super Control — full permissions (emails, branches, WhatsApp, roles, finance):

haithamelbendary@bendaryph.com
mostafa.abdelkader@bendaryph.com
mostafaelmourabea@gmail.com
haithamelbendary44@gmail.com
Department emails:

Department	Email
CEO	ceo@bendaryph.com
Sales	sales@bendaryph.com
Purchase	purchase@bendaryph.com
HR	hr@bendaryph.com
Accounting	account.dep@bendaryph.com
IT	it@bendaryph.com
Customer Care	care@bendaryph.com
Info	info@bendaryph.com
Plus 200 team emails: admin@bendaryph.com + admin_1@bendaryph.com → admin_200@bendaryph.com

Tech Stack
Layer	Technology
Frontend	Next.js 16 + React 19 + Tailwind CSS 4 + shadcn
Backend	Next.js API Routes — app/api/.../route.ts
Database	Neon Postgres + Prisma
Hosting	Vercel — www.bendaryph.com
Channels	Meta — WhatsApp / Facebook / Instagram Webhooks
Payments	Paymob
Email	Resend — send from @bendaryph.com department addresses
Ads	Google AdSense — ca-pub-4636972501598327
Old System	PharmaSyst — stock sync / legacy data
Project Structure
/
├── app/
│   ├── page.tsx                  # Main entry — imports components/bendary-app
│   ├── layout.tsx                # <head> — AdSense script once, fonts, metadata
│   └── api/
│       ├── health/route.ts       # DB + products count check
│       ├── products/route.ts     # Customer-safe search (no price)
│       ├── send-email/route.ts   # Send from @bendaryph.com via Resend
│       ├── whatsapp-webhook/route.ts
│       └── meta-webhook/route.ts
├── components/
│   └── bendary-app.tsx           # Main app — customer + staff views
├── lib/
│   └── prisma.ts
├── prisma/
│   └── schema.prisma
├── public/
│   ├── robots.txt
│   └── sitemap.xml
├── .env.example                  # Names only — no real values
├── package.json                  # ONE valid JSON object
└── vercel.json
Production rule: Vercel deploys Production from main only. Any other branch = Preview, never the live site.

Quick Start
git clone https://github.com/ELMOURABEA/albendary.git
cd albendary
pnpm install
cp .env.example .env.local
# Fill .env.local — see Environment Variables below
npx prisma db push
npx prisma generate
pnpm dev
Open http://localhost:3000

Environment Variables
Set in Vercel → Settings → Environment Variables. Never commit real values.

# Database — Neon
DATABASE_URL=
DIRECT_URL=

# Site
SITE_URL=https://www.bendaryph.com
MOSTA_TENANT_ID=bendaryph

# Meta — WhatsApp / Facebook / Instagram
META_APP_ID=
META_APP_SECRET=
META_VERIFY_TOKEN=
META_META_VERIFY_TOKEN=
META_PIXEL_ID=
WHATSAPP_PHONE_ID=
WHATSAPP_ACCESS_TOKEN=

# Payments
PAYMOB_API_KEY=
PAYMOB_HMAC=

# Email — Resend
RESEND_API_KEY=

# Ads — AdSense is in app/layout.tsx, not in .env
# PharmaSyst — legacy sync
PHARMASYST_URL=
PHARMASYST_API_KEY=
AdSense script lives once in app/layout.tsx:
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4636972501598327" crossorigin="anonymous"></script>
Never duplicate it in components or pages.

API
Endpoint	What it does
GET /api/health	{ ok, neon, tables, products } — real count, no -1 fallback
GET /api/products?q=&limit=	Customer-safe search — name / active ingredient / barcode — no price
POST /api/send-email	Send from @bendaryph.com — Super Control can send from any department, staff only from their own
GET/POST /api/whatsapp-webhook	Meta WhatsApp verify + events
GET/POST /api/meta-webhook	Meta Facebook / Instagram verify + events
Test:

curl https://www.bendaryph.com/api/health
curl "https://www.bendaryph.com/api/products?q=paracetamol&limit=5"
Database — Neon
Catalog source: mosta_pharm_full_products_catalog3 (staging) → products (live)

Table	Key fields
products	id, name_ar, name_en, active_ingredient, category, barcode TEXT UNIQUE, price NUMERIC (staff only), stock, pack, unit
staging_catalog	Raw import — all TEXT first, then cleaned
branches	code, name_ar, name_en, address, phone, status
orders	order_no, customer_name, customer_phone, branch_code, channel, status
order_items	order_id, product_id, product_name, barcode, qty
messages	channel, sender_phone, sender_name, branch_code, body, wa_message_id
staff_approvals	email UNIQUE, role, is_super_control, is_approved
whatsapp_numbers	phone UNIQUE, branch_code, is_active
Counts after import:

Staging: 22,258
Products: 22,254 (4 duplicate barcodes skipped)
With barcode: 12,707
Without barcode: 7,176 — needs review
Categories: 61
Branches: 15 (12 active + 3 coming soon)
Staff: 200 team + 8 departments + 4 Super Control
Rules:

barcode is TEXT, never BIGINT — keeps leading 0 / 622...
Customer API uses products_customer view — no price column
Staff API uses full products table
Deployment — Vercel
Push to main — Vercel auto-deploys Production
Vercel → Domains → Add www.bendaryph.com + bendaryph.com
DNS: A @ → Vercel IP + CNAME www → cname.vercel-dns.com
Vercel → Env Vars → Add all above → Redeploy without Build Cache
If the site shows old / fallback products:

Check https://www.bendaryph.com/api/health — must say products: 22254
If it says products: -1 or productsError, DATABASE_URL points to a different / empty DB
Check Vercel → Deployments → Production commit == GitHub main HEAD
Preview URLs like albendary-xxxx.vercel.app are frozen old builds — never the live site
Branches
12 active:

Code	Branch
BEN-01	Mohandeseen — 69 Shahab St
BEN-02	Galaa (Mawqaf)
BEN-03	Galaa (Green Palace)
BEN-04	Galaa (Amn Markazi)
BEN-05	Borsa
BEN-06	Ashraf
BEN-07	Kafr Essam
BEN-08	Saeed St
BEN-09	Maared
BEN-10	Alex Agricultural Rd
BEN-11	Mohafza
BEN-12	Hacienda North Coast
Coming soon — address announced at opening:

BEN-13 Alexandria
BEN-14 New Cairo
BEN-15 Sharm El Sheikh
Never publish invented branch addresses. Coming-soon branches show يُعلن العنوان عند الافتتاح only.

SEO
public/robots.txt + public/sitemap.xml live
Google Search Console → Add https://www.bendaryph.com → Submit sitemap
Homepage must render real products — never stay on جارٍ التحميل… forever. On API failure, show an error + retry, not infinite loading.
Invoice Format (Fixed)
Pharmacy name + Date / Time + Branch + Invoice No. + Customer No. / Name

Footer:

Exchange within 14 days — Fridge / Spray and others not exchangeable

Security
No tokens, secrets, or DATABASE_URL in code, screenshots, or commits
.env* is gitignored — only .env.example (names only) is committed
Old / leaked tokens must be revoked and renewed in Meta / Neon / Paymob / Resend
Customer API never returns price, cost, or internal fields
License
Private — © 2026 MoSTa® / El-Bendary Pharmacies. All rights reserved.

No redistribution without permission.

MoSTa® | Let's Live The Future Now
