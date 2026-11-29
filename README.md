# Vision Infinity Architect — website

A static website: plain HTML, CSS and JavaScript, with no frameworks. It is hosted free on GitHub Pages.

Everything you will normally change lives in **one file**: `_data/site.json`.
After any change, double-click **`build.bat`** to rebuild the pages.

---

## Folder map

| Folder / file | What it is | Upload to GitHub? |
|---|---|---|
| `index.html`, `work.html`, `studio.html`, `contact.html`, `videos.html`, `404.html` | Finished pages (generated) | Yes |
| `projects/<slug>/index.html` | One finished page per project (generated) | Yes |
| `images/` | Optimised web photos (generated) | Yes |
| `assets/` | Design: CSS, JavaScript, icons | Yes |
| `sitemap.xml`, `robots.txt`, `CNAME` | For Google and your domain (generated) | Yes |
| `_data/site.json` | **The one file to edit**: projects, phones, emails, text | Yes (safe, not published) |
| `_build/` | Build script and page templates | Yes (safe, not published) |
| `build.bat` | Double-click to rebuild | Yes |
| `_photos/` | **Your original photos** (full size) | **No** |
| `source-from-wix/` | Photos downloaded from the old Wix site | **No** |
| `design-brief.md`, `current-site-review.md`, `final-concept.md`, `final-critique.md` | Design notes | No |

GitHub Pages does not publish folders that start with `_`, so `_data` and `_build` are safe to upload.

---

## Add photos to an existing project

1. Find the project's **slug**, the short name in its web address. For example, Balbeer's Residence is `balbeers-residence`. You can see every slug in `_data/site.json` (`"slug": ...`).
2. Put your photos (JPG or PNG; any size) into:

   ```
   _photos/<slug>/
   ```

   For example: `_photos/balbeers-residence/front-view-evening.jpg`.

   - Use simple lowercase names with hyphens, like `living-room.jpg`.
   - iPhone HEIC photos: convert them to JPG first, using Photos → Export, or any online converter.
   - Prefer photos taken straight on, in daylight, with vertical lines kept vertical.
   - You can also drop photos into `projects/<slug>/`. The build moves them to `_photos/<slug>/` automatically.
3. Open `_data/site.json` and find the project. Add one line per photo to its `"photos"` list:

   ```json
   "photos": [
     { "file": "front-view-evening.jpg", "kind": "Site photo", "alt": "Front of the house at dusk, warm light in the stone-clad balconies." },
     { "file": "wix-w05.jpg", "kind": "Render", "alt": "..." }
   ]
   ```

   - The **first photo is the cover**, so put the best one first.
   - `kind` is shown as a small label. Use one of: `Site photo`, `Render`, `Drawing`, `3D model`, `Video still`.
   - `alt` describes the photo for blind visitors and for Google. Describe the *space*, e.g. "Double-height living room with a timber screen".
   - If you forget a photo, the build still adds it automatically and reminds you to write the `alt`.
4. Double-click **`build.bat`**.
5. When a project has good real photos:
   - Set `"photoQuality": "strong"`.
   - Set `"featured": true` to show it on the homepage (up to 6 are shown).
   - Give it `"hero": 1` … `4` to put it in the homepage slideshow.

**Project pages adapt to any number of photos.**

| Photos | What the page shows |
|---|---|
| 0 | A drawing-sheet card saying "Photographs coming soon" |
| 1 | A single cover |
| 2–30+ | The cover, then a repeating rhythm: full width → two side by side → offset |

Optional extras per photo:

- **Crop:** `"crop": [x, y, width, height]` in pixels of the original.
- **Blur:** `"blur": [[x, y, width, height]]` blurs a number plate or a face.
- **Colour correction:** `"correct": true` or `false` turns the gentle correction on or off. It is on by default for site photos.

## Add a new project

Copy an existing project block in `_data/site.json` (from `{` to `},`), paste it where you want it in the list, and change:

```json
{
  "slug": "new-house-lucknow",
  "title": "New House",
  "category": "Residential",
  "type": "Residence",
  "location": "Lucknow, U.P.",
  "status": "",
  "featured": false,
  "hero": 0,
  "photoQuality": "strong",
  "summary": "One sentence that appears on cards.",
  "description": ["First paragraph.", "Second paragraph."],
  "video": { "id": "YOUTUBE_ID", "duration": "1:20", "title": "New House — walkthrough" },
  "photos": [ { "file": "front.jpg", "kind": "Site photo", "alt": "..." } ]
}
```

- **`slug`:** lowercase letters, numbers and hyphens only. It becomes the address `/projects/new-house-lucknow/`.
- **`category`:** one of `Residential`, `Commercial`, `Healthcare`, `Hospitality`, `Concepts`. The Work page filters use these.
- **`status`:** e.g. `In progress` or `Concept`. Leave `""` to hide it.
- **`video`:** use `null` if there is no video. The YouTube ID is the part after `watch?v=` in the video link.
  - To get a nice thumbnail, save the video's thumbnail as `_photos/<slug>/video-still.jpg`.
- Put the photos in `_photos/new-house-lucknow/`, then double-click **`build.bat`**.

To remove a project, delete its block and rebuild. Its page is removed automatically.

## Change contact details, text, the architect's details

Everything is in `_data/site.json`. **Any value left as `""` is simply hidden on the website.** Nothing like "[name]" ever appears to visitors.

- **Phones, emails, socials, address:** the `"site"` section. Remove the address lines to hide the address and map.
- **Years of experience, founding year:** `"yearsExperience"` and `"foundedYear"`. They are hidden while empty.
- **The architect:** the `"architect"` section, with name, role, qualifications, bio, portrait and team. The whole block hides if `name` is empty.
- **Services and the "Experience across" list:** `"services"` and `"experience"`.
- **Longer page text** (the home statement, the studio page and so on): edit the templates in `_build/templates/`, e.g. `home.html` or `studio.html`. Keep anything in `{{double braces}}` as it is.

Lines starting with `_EDIT` in `site.json` are notes for you. They never appear on the site.

## Set the domain (important)

1. In `_data/site.json`, set `"domain"` to the exact domain, without `https://`. For example: `"domain": "www.visioninfinityarchitect.com"`.
2. Double-click `build.bat`. This writes the `CNAME` file, all canonical links, the sitemap and the social-share tags.

## Publish on GitHub Pages

1. Create a repository on GitHub (e.g. `vision-infinity-architect`).
2. Upload everything **except** `_photos/`, `source-from-wix/`, `design-brief.md` and `current-site-review.md`.
   - The included `.gitignore` already skips these if you use Git or GitHub Desktop.
3. On GitHub, go to **Settings → Pages**. Set **Source** to "Deploy from a branch", **Branch** to `main`, and the folder to `/ (root)`.
4. Set up the custom domain:
   - **Custom domain:** enter the same domain as in `site.json`.
   - **DNS:** at the domain registrar, add the records GitHub shows you (a `CNAME` for `www`, and `A` records for the bare domain).
   - **HTTPS:** tick **Enforce HTTPS** once it becomes available.
5. After later changes: run `build.bat`. It copies the finished website into the GitHub Desktop folder set as `"publishTo"` in `site.json`. Then open GitHub Desktop, commit and push.

## Requirements

Windows with PowerShell, which is built in, is enough. The build uses Windows' own image tools, with nothing to install.

The site itself needs nothing on the server.

## Good to know

- **Design:** "Blueprint After Dark". The site is black, with white type and one lime accent. The home page has a live 3D wireframe drawing, and project frames carry real dimension lines. Visitors who ask their device for reduced motion get a calm, static version.
- **Press `G`** on a desktop keyboard to show the 12-column design grid.
- **Forms:** both forms open **WhatsApp** with a neatly written message to +91 98187 76654. Nothing is stored on the website.
  - The general enquiry.
  - The plot brief on the Contact page. It draws the plot live as visitors type the size and pick the road side, and adds the area in sq ft, m² and gaj.
- **Coordinates:** "Ayodhya — N 26.79° E 82.20°" are the city's coordinates. Change or clear them with `"coordinates"` in `site.json`.
- **Videos:** these load from YouTube only when someone presses play (privacy-friendly `youtube-nocookie.com`). That keeps the site fast.
- **The interactive map:** this loads only when someone clicks "Load interactive map".
