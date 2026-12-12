# Critters title screen (Hoshino sunrise)
Kyle and Cody selected concept A on December 9, 2026, then requested the title **Critters** with no subtitle. Original AI-generated pixel-art illustrations inspired by the project's existing Drizzlet, Craglet, and Sparkin starter sprites. No third-party franchise art.

- Portrait: 852 × 1846 WebP.
- Landscape: 1672 × 941 WebP, recomposed for the original artwork's safe button area.
- Real HTML controls are styled by title-screen.css; no buttons or subtitles are painted into the images. The existing #new and #continue handlers and save schema are unchanged.
- Responsive art selection uses viewport orientation. Tall and typical landscape viewports are edge-to-edge; unusually proportioned displays use a muted art backdrop to protect the full logo and character silhouettes.

Visual and functional acceptance: real New Adventure, selection Back, saved character creation, reload and Continue, with iPhone 13 and Pixel 5 portrait, iPhone 13 landscape and desktop browser profiles.

## Animated title artwork
The original portrait and landscape illustrations remain unchanged. A transparent canvas animates only feathered blossom/leaf, cloud and grass regions of the selected image. The original title lettering, starter Critters, menu buttons and architecture remain stationary. The canvas matches the responsive image crop, caps rendering at 24 fps and 1.5 device-pixel ratio, and stops when the menu is hidden, the tab is inactive or reduced motion is enabled. No save or gameplay changes.

Motion revision: increased foliage and grass displacement by 3.2–3.8×, cloud displacement by 3.5×, shortened motion cycles, fixed image-edge strip clamping, and added a sparse airborne blossom layer. Original artwork is still untouched.
