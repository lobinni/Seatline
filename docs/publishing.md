# Publishing

How to push the repository to GitHub and build it on Vercel. The application is a static site
with a single HTML output. It reads no database, needs no connection string and requires no
server-side environment variable.

## 1. Push to GitHub

Run these from the repository root.

```bash
git init
git add .
git commit -m "Seatline: bilateral council apportionment on GenLayer"
git branch -M main
git remote add origin https://github.com/<your-account>/<your-repo>.git
git push -u origin main
```

For an existing remote, update it instead of adding a new one:

```bash
git remote set-url origin https://github.com/<your-account>/<your-repo>.git
git push -u origin main
```

Later changes:

```bash
git add .
git commit -m "Update live contract address and guides"
git push
```

Keep private keys out of the repository. Nothing in this project needs one to build or to
serve the site; writes happen only through the visitor's own wallet.

## 2. Build on Vercel

### Option A — dashboard

1. Import the GitHub repository.
2. Framework preset: **Vite**.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Install command: `npm ci`
6. Leave every environment variable empty. Do not add a database URL, a connection string or
   an ORM configuration; none is used.

### Option B — CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

When prompted: framework `Vite`, build command `npm run build`, output directory `dist`.

### Optional environment variable

| Name | Required | Purpose |
| --- | --- | --- |
| `VITE_SEATLINE_ADDRESS` | No | Overrides the contract address at build time |

Only `VITE_`-prefixed variables reach the browser bundle. A database URL would be pointless
here and must not be added.

## 3. Confirm the deployment

| Check | Expected |
| --- | --- |
| Open the site | The header shows GenLayer Studionet, chain 61999 |
| Live readout | The endpoint answers with a block number and the contract address |
| Address panel | Origin reads `Address book` |
| Records table | Shows the chain state, or the empty state for a fresh deployment |
| Network tab | Only the RPC endpoint, the Google Fonts stylesheet and the site's own assets |

## 4. Updating the contract address later

1. Edit `contracts.seatline` in `deployments/genlayer-studionet.json`.
2. Update `public/deployment.json` to match.
3. Commit and push. Vercel rebuilds on push.

No other file contains an address, so no other file needs to change. The resolution order is
documented in `deployments/README.md`.

## 5. Custom domain

Add it under the project's Domains settings. HTTPS is issued automatically. The site uses
relative asset paths, so it also works when served from a subpath.
