---
name: art-assets
description: Guidelines for generating and sizing 2D game art assets in assets/ without wasting image-gen quota or bloating load times.
---

# Game Art & Asset Sizing Rules

1. **Minimize Image-Generation Calls (Quota First):**
   - Check existing `assets/` before generating anything; reuse, flip/mirror, crop, or composite existing sprites first.
   - Generate **one style anchor** and confirm visual direction before generating any batch.
   - Never regenerate an asset just to resize, crop, remove background, or recolor it—do those locally.
   - Use **inline SVG or Canvas shapes** for tiny UI icons (`<= 64px` display: coins, drops, stars, badges, checkmarks, simple tiles) instead of image-gen.
   - Use **CSS/Canvas filters** (`hue-rotate()`, `saturate()`, `brightness()`, `grayscale()`, `sepia()`) for stage variants, enemy recolors, golden/shiny versions, and locked states instead of generating separate sprites.

2. **Use Sprite Sheets for Multi-Asset Sets (4x–16x Fewer Calls):**
   - Do **not** generate separate renders for small UI icons, crops, items, or unit tokens (`<= 96px` in-game).
   - Pack multiple related assets into **one strict grid image** (e.g., 2x2, 3x3, or 4x4) with equal cells, generous padding, no text, no borders, and no grid lines.
   - **NPC expressions:** generate **one 2x2 expression sheet per NPC** (`neutral`, `happy`, `thinking`, `excited`) instead of 4 separate calls.
   - Consume sheets either directly at runtime (CSS `background-size`/`background-position` or Canvas `drawImage(img, sx, sy, sw, sh, ...)`) or slice locally with `tools/slice-sheet.html`.
   - Default prompt template for grid sheets:
     > "Flat 2D game sprite sheet, strict {R}x{C} grid, equal cell sizes, generous margins, no text, no borders, no grid lines, solid transparent background (or pure #FF00FF magenta for cutout). Row 1: ... Row 2: ..."

3. **Target Resolution Caps in `assets/`:**
   - **Tiny unit/projectile sprites** (`<= 64px` display): max `128×128`
   - **Character, ship, and castle sprites** (`64–160px` display): max `256×256`
   - **Boss sprites** (`> 160px` display): max `384×384`
   - **Battlefield / biome backgrounds**: max `1280×720`

4. **Format & Optimization:**
   - Use `.png` only when alpha transparency is needed; use `.jpg` (quality ~82) for opaque backgrounds and framed portraits.
   - Always downscale oversized generated images before committing to `assets/`.
