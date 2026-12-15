# Berrio — Strawberry Juice 3D Website

Pure static site (HTML + CSS + JS). Koi build step nahi chahiye.

## Local run
```
python3 -m http.server 8000     # phir browser me http://localhost:8000
```
(Seedha index.html double-click na karein — 3D modules ke liye server chahiye.)

## GitHub par upload
```
git init
git add .
git commit -m "Berrio juice website"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

## Vercel par live
1. vercel.com → Add New → Project → apna GitHub repo import karein
2. Framework Preset: **Other** · Build Command: khali · Output Directory: khali (root)
3. Deploy — bas!

## Customize
- Brand name / text: `index.html`
- Menu items & prices: `js/main.js` → `FLAVORS`
- Colors: `css/style.css` → `:root` (`--red`)
- Contact / address / social links: footer in `index.html`
- Hero animation frames: `assets/frames/f001.webp … f192.webp`
