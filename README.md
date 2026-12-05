# Veronika's España ♡

A Vite + React website built from the supplied source. It includes the petal-falling crossroads, the Spain memory site, the photo gallery, the letter, the reply desk, and the open-when capsule.

## 1. Add your photos

The app is configured for **96 JPEG photos** and looks for these exact paths:

```text
public/images/img1.jpeg
public/images/img2.jpeg
...
public/images/img96.jpeg
```

Copy the contents of your existing pictures folder into `public/images/`. Keep the filenames `img1.jpeg` through `img96.jpeg`. If your files use `.jpg` instead, open `src/App.jsx` and change the `SITE.imageName` setting from ``img${i}.jpeg`` to ``img${i}.jpg``. If you have a different number of photos, update `SITE.photoCount` as well.

The `public/images` directory is intentionally empty in this package; your original photos were not part of the uploaded source file.

## 2. Personalize the site

Open `src/App.jsx` and edit the configuration near the top:

- `SITE.senderName`: the name shown as the sender.
- `GARDEN.url`: defaults to `/Garden.html`.
- `REPLY.web3formsKey`: optional Web3Forms access key (recommended for sending messages to your inbox).
- `REPLY.email`: optional email address for FormSubmit and the email fallback.
- `REPLY.whatsapp`: optional WhatsApp number, digits only, including country code.

The site can be previewed without configuring a reply provider. In that case messages remain saved in the visitor's browser capsule and can be handed off using the available manual fallback.

**Important:** Only put the public form access key intended for browser use in `web3formsKey`. Never put an email password, private API secret, or other server credential in frontend code.

## 3. Garden page

A small working starter page is included at `public/Garden.html`, so the Flower Field door works immediately. Replace it with your own `Garden.html` if you already have a finished flower-field page.

## 4. Run locally

Use Node.js 18 or newer:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

Create and test the production build:

```bash
npm run build
npm run preview
```

The deployable site is generated in the `dist/` folder.

## 5. Deploy

### Netlify

Import the project repository into Netlify. The included `netlify.toml` sets:

- Build command: `npm run build`
- Publish directory: `dist`

### Vercel

Import the project into Vercel. The included `vercel.json` configures Vite, `npm run build`, and `dist`.

### Any static host

Run `npm run build`, then upload the **contents of `dist/`** to your static hosting provider. Make sure the `images/` directory and `Garden.html` are included in the deployed output.

## Project structure

```text
veronika-espana/
├── public/
│   ├── Garden.html
│   └── images/             # add img1.jpeg ... img96.jpeg here
├── src/
│   ├── App.jsx             # complete supplied application and styles
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
├── netlify.toml
└── vercel.json
```
