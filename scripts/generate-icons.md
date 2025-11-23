# Icon Generation Instructions

To generate PWA icons, you can use one of these methods:

## Option 1: Using an online tool
1. Create a 512x512px icon image (PNG format)
2. Use https://realfavicongenerator.net/ or https://www.pwabuilder.com/imageGenerator
3. Download and place the icons in the `public` folder:
   - `icon-192.png` (192x192px)
   - `icon-512.png` (512x512px)

## Option 2: Using ImageMagick (if installed)
```bash
# Create a simple colored square as placeholder
convert -size 192x192 xc:#0d1117 -pointsize 80 -fill white -gravity center -annotate +0+0 "O" public/icon-192.png
convert -size 512x512 xc:#0d1117 -pointsize 200 -fill white -gravity center -annotate +0+0 "O" public/icon-512.png
```

## Option 3: Manual creation
Create two PNG files:
- `public/icon-192.png` - 192x192 pixels
- `public/icon-512.png` - 512x512 pixels

Both should have a dark background (#0d1117) and represent your app's icon.

