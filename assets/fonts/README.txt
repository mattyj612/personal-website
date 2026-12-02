FONTS
=====

The site's fonts come from Adobe Fonts (web project "lyg2whe"). Each page
loads them with this line in its <head>:

    <link rel="stylesheet" href="https://use.typekit.net/lyg2whe.css">

They stand in for the three typefaces on the original Cargo site, which
Cargo licenses only for sites hosted on Cargo:

    Williams Caslon Text       -> Adobe Caslon Pro  (body text, headings)
    Social Condensed Variable  -> DIN 2014 Narrow   (h1 subheadings)
    Interstate                 -> DIN 2014          (small captions)

css/style.css scales them with font-size-adjust so text runs the same width
as the originals and lines break in the same places.

Adobe Fonts only serves these while the Adobe account behind the web
project has an active plan. To add or remove fonts, edit the web project at
fonts.adobe.com; the link above stays the same. No font files live in this
folder.
