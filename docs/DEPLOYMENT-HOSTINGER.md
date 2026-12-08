# Deployment on Hostinger

The app is a Node.js server (`next build` with `output: "standalone"`). It cannot be uploaded as a static site to plain shared hosting. Two supported routes:

| | A. Hostinger "Node.js web app" (Business / Cloud web hosting) | B. Hostinger VPS (KVM) |
|---|---|---|
| Effort | lowest — managed in hPanel | moderate — you manage Linux |
| Control | limited (managed Node versions, resources) | full (PM2, Nginx, cron, logs) |
| SSL | automatic (hPanel) | Let's Encrypt via Certbot |
| Recommended when | plan already includes Node.js apps | traffic grows, or plan lacks Node.js support |

> I could not inspect the hotel's Hostinger account. Check in hPanel which plan is active: if "Node.js" appears under *Websites → Add website*, use route A; otherwise use a VPS (route B). Hostinger's panel labels change regularly — follow the current hPanel wording.

**Important:** `NEXT_PUBLIC_*` variables are embedded at **build** time. They must be set wherever `npm run build` runs, then rebuild after any change.

## Route A — Node.js web app (hPanel)

1. Push this repository to GitHub (private).
2. hPanel → *Websites* → *Add website* → *Node.js app* → connect the GitHub repository (or upload a zip of the project without `node_modules` and `.next`).
3. Settings:
   * Node.js version: **22.x** (minimum 20.9)
   * Install: `npm ci` · Build: `npm run build` · Start: `npm start`
   * Environment variables: everything from `.env.example` (at least `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Attach the domain, enable SSL in hPanel (*Security → SSL*), force HTTPS.
5. Redeploy after each push (or enable auto-deploy if offered).

## Route B — VPS (Ubuntu 24.04)

```bash
# as root, once
apt update && apt install -y nginx git
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs
npm i -g pm2
adduser --disabled-password hotel && su - hotel

# as "hotel"
git clone <your-private-repo-url> app && cd app
cp .env.example .env.production && nano .env.production   # fill values
npm ci && npm run build                                    # builds + assembles .next/standalone
cd .next/standalone
set -a; . ../../.env.production; set +a
pm2 start ecosystem.config.cjs --update-env && pm2 save
pm2 startup   # run the printed command as root
```

`/etc/nginx/sites-available/hotel`:

```nginx
server {
  server_name your-domain.dz www.your-domain.dz;
  client_max_body_size 5m;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

```bash
ln -s /etc/nginx/sites-available/hotel /etc/nginx/sites-enabled/ && nginx -t && systemctl reload nginx
apt install -y certbot python3-certbot-nginx && certbot --nginx -d your-domain.dz -d www.your-domain.dz
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable
```

Update: `git pull && npm ci && npm run build && cd .next/standalone && set -a && . ../../.env.production && set +a && pm2 reload ecosystem.config.cjs --update-env`.

Keep **one** instance (`instances: 1`): the anti-spam rate limiter is in memory.

## Domain & DNS

* Domain at Hostinger: hPanel → *Domains* → DNS: route A is configured automatically; for a VPS create `A @ → VPS IP` and `CNAME www → your-domain.dz`.
* Domain elsewhere: point the nameservers to Hostinger, or create the same A/CNAME records at the registrar.

## After go-live

1. Set `NEXT_PUBLIC_SITE_URL` to the final `https://` domain and rebuild (sitemap, canonical URLs, Open Graph).
2. Supabase → Authentication → URL configuration → Site URL = the domain.
3. Submit `https://your-domain/sitemap.xml` in Google Search Console.
4. Send a test booking request and check the dashboard + notification e-mail.
5. E-mail: create e.g. `reservations@your-domain` in Hostinger e-mail and use `smtp.hostinger.com:465` for `SMTP_*`.
