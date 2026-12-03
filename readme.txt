=== Olo Lottie ===
Contributors: claudiovinco
Tags: lottie, animation, gutenberg, block, svg
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.4.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Visual Lottie animation editor for WordPress, with a Gutenberg block and a shortcode to embed animations on the front end.

== Description ==

Olo Lottie is a self-contained Lottie animation editor for WordPress. Create, edit and store Lottie animations directly in wp-admin, then embed them anywhere with the included Gutenberg block or the `[olo_lottie]` shortcode.

Features:

* Visual timeline editor (layers, keyframes, easing) built with a modern in-browser canvas.
* Reusable animations stored as a private custom post type.
* Gutenberg block ("Olo Lottie Player") with width, height, loop and autoplay controls.
* `[olo_lottie id="123"]` shortcode for classic editor and page builders.
* The Lottie player runtime is bundled with the plugin; no external service or CDN is contacted.

== Installation ==

1. Upload the `olo-lottie` folder to `/wp-content/plugins/`.
2. Activate the plugin through the Plugins menu in WordPress.
3. Open the "Olo Lottie" menu in wp-admin to create your first animation.
4. Embed it with the Olo Lottie block or the `[olo_lottie id="..."]` shortcode.

== Frequently Asked Questions ==

= Does this plugin call any external service? =

No. The animation editor, the player runtime and all stored data stay on your own site. No third-party or remote service is contacted.

= How do I embed an animation? =

Use the "Olo Lottie Player" block in the block editor, or the shortcode `[olo_lottie id="123"]` where 123 is the animation ID shown in the Animations list.

== Development ==

The admin editor, the block and the front-end player are built from the JavaScript/JSX sources in the `src/` directory using Vite.

* Source: `src/` (editor, block, list and player entry points).
* Build tool: Vite (see `vite.config.js` and `package.json`).
* Build: run `npm install` then `npm run build`. The compiled bundles are emitted to `build/` and are the files loaded by WordPress.

The full, human-readable source for every compiled bundle in `build/` ships inside the plugin package under `src/`.

== Changelog ==

= 1.4.1 =
* Compliance: added GPLv2 license headers and readme, explicit script footer loading, hardened admin input handling. No functional changes.

= 1.4.0 =
* Visual timeline editor, Gutenberg block and shortcode player.
