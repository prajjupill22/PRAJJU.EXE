# PRAJJU.EXE — V100X FINAL / HOLOFORGE ROBUST BUILD

This package preserves the PRAJJU.EXE aesthetic while integrating a safer HOLOFORGE camera/gesture layer.

### Navigation
The left rail buttons now scroll/open their corresponding site sections.

### HOLOFORGE
- Camera permission is requested independently of the 3D renderer.
- Hand tracking loads only after camera success.
- Visible diagnostics show CAMERA / HAND TRACK / WEBGL status.
- 20 animation states.
- Open palm / pinch / index / fist / swipe gestures.
- Mouse fallback remains available.
- Tiny non-blocking web/spider detail appears rarely as a decorative easter egg.

### Deployment
Replace `index.html`, `styles.css`, `script.js` and add/replace `holo.js`. Keep the existing `assets/` folder.

Camera access requires HTTPS (GitHub Pages qualifies) or localhost.
