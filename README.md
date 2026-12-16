# D2Q website

Website of D2Q, the Driven Dissipative Quantum System group, Department of Physics, IIT Hyderabad.
Plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Pages

```
index.html                        About D2Q: live hero, the group, research themes, projects, publications, joining, contact
team.html                         Team leader, current members, former members (every person opens their own page)
teaching.html                     Courses and lecture notes
people/archak-purkayastha.html    Archak Purkayastha's personal page
people/member-1.html … member-6   Current members' pages (placeholders)
people/former-1.html … former-3   Former members' pages (placeholders)
assets/css/site.css               Shared styles
assets/js/viz.js                  The live 3D scenes (WebGL2, no libraries)
assets/js/home.js                 Coupling slider, coherence readout and "Prepare again" on the home page
assets/img/                       Portrait and favicon
.nojekyll                         Tells GitHub Pages to serve the files as they are
```

## Upload to GitHub, keeping the folders

The `assets` and `people` folders must be in the repository next to `index.html`. Without `assets`, images and the 3D scenes do not show.

- **In the browser:** open the repository, click **Add file → Upload files**, and drag in the **contents** of this folder (`index.html`, `team.html`, `teaching.html`, `assets`, `people`, `.nojekyll`, `README.md`). Dragging keeps the subfolders; picking files with the file chooser does not. Commit.
- **With git:** from inside this folder, run:
  ```
  git init
  git add .
  git commit -m "D2Q website"
  git branch -M main
  git remote add origin https://github.com/<your-username>/<repo>.git
  git push -u origin main
  ```

Then open **Settings → Pages**, set **Source** to *Deploy from a branch*, and choose `main` and `/ (root)`. After a minute or two the site is live at `https://<your-username>.github.io/<repo>/`. If an old version still shows, hard-refresh with Ctrl+Shift+R.

If the repository still has the earlier `research.html` and `group.html`, delete them; nothing links to them any more.

## Adding or editing a team member

1. Copy one of the files in `people/` (for example `member-1.html`), rename it after the person (for example `people/jane-doe.html`), and fill in the name, role, text and email.
2. In `team.html`, edit that person's card. Each card is an `<li class="person">` containing `<a href="people/…html">`. Point the link at the new file and change the name, role and topic.
3. For a photo, put the image in `assets/img/` and replace `<div class="photo" …>Photo</div>` with:
   `<img class="photo" src="assets/img/jane.jpg" alt="Jane Doe" style="object-fit:cover">`.
   On the person's own page, use `src="../assets/img/jane.jpg"` instead.
4. To move someone to former members, move their row to the `Former members` list in `team.html` and update their page.

## 3D scenes

Any `<div class="viz" data-kind="…"></div>` inside a positioned container with a height becomes a live scene. Available kinds: `wigner`, `collision`, `memory`, `engine`, `bloch`, `lattice`, `density`, `chain`, `band`. The scenes pause while off screen, and they hold a still frame for visitors who have reduced motion switched on.

## Still to fill in

- Member names, photos and pages; former members
- Ongoing project titles (home page)
- Selected publications (home page)
- Years for the two postdoctoral positions (Archak's page)
- Course codes, terms and links (teaching page)
