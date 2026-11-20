#!/usr/bin/env python3
"""
scripts/generate_bm_forexhub_pwa_icons.py

Authoritative PWA icon generation pipeline using the official BM Forex Hub Logo:
BM-ForexHub-Logo-Circle.png (636x636 RGBA master crest)

Generates:
- Standard Icons (any): 16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 256, 384, 512
- Maskable Icons (maskable): 192, 512 with safe-zone margin (80% scale centered on #0B0F14)
- Favicons: favicon.ico (16, 32, 48), favicon.png, favicon-16x16.png, favicon-32x32.png
- Apple Touch Icon: 180x180 with solid premium dark background (#0B0F14)

Outputs to:
- arcadefx/frontend/public/ (and frontend/public/icons/)
- arcadefx/admin/ (and admin/icons/)
"""

import os
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
SOURCE_LOGO_PATH = os.path.join(PROJECT_ROOT, 'arcadefx', 'frontend', 'public', 'BM-ForexHub-Logo-Circle.png')

if not os.path.exists(SOURCE_LOGO_PATH):
    # Fallback to local BM Forex directory
    SOURCE_LOGO_PATH = os.path.join(PROJECT_ROOT, 'BM Forex', 'BM-ForexHub-Logo-Circle.png')

print(f"Loading authoritative BM Forex Hub logo from: {SOURCE_LOGO_PATH}")
master_logo = Image.open(SOURCE_LOGO_PATH).convert('RGBA')
print(f"Master logo size: {master_logo.size}, mode: {master_logo.mode}")

TARGET_DIRS = [
    os.path.join(PROJECT_ROOT, 'arcadefx', 'frontend', 'public'),
    os.path.join(PROJECT_ROOT, 'arcadefx', 'admin')
]

SIZES = [16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 256, 384, 512]
DARK_BG_COLOR = (11, 15, 20, 255) # #0B0F14

for target_dir in TARGET_DIRS:
    print(f"\nProcessing target directory: {target_dir}")
    icons_dir = os.path.join(target_dir, 'icons')
    os.makedirs(icons_dir, exist_ok=True)

    # 1. Standard transparent icons
    for s in SIZES:
        resized = master_logo.resize((s, s), Image.Resampling.LANCZOS)
        out_path = os.path.join(icons_dir, f'icon-{s}x{s}.png')
        resized.save(out_path, 'PNG', optimize=True)
        print(f"  [OK] Saved {out_path} ({s}x{s})")

    # Favicon specific sizes in icons dir
    f16 = master_logo.resize((16, 16), Image.Resampling.LANCZOS)
    f16.save(os.path.join(icons_dir, 'favicon-16x16.png'), 'PNG', optimize=True)
    f32 = master_logo.resize((32, 32), Image.Resampling.LANCZOS)
    f32.save(os.path.join(icons_dir, 'favicon-32x32.png'), 'PNG', optimize=True)

    # 2. Maskable icons (80% safe zone centered on dark background)
    for s in [192, 512]:
        maskable = Image.new('RGBA', (s, s), DARK_BG_COLOR)
        inner_size = int(s * 0.80) # 10% margin on all sides for round/squircle safe area
        inner_icon = master_logo.resize((inner_size, inner_size), Image.Resampling.LANCZOS)
        offset = (s - inner_size) // 2
        maskable.paste(inner_icon, (offset, offset), inner_icon)
        maskable_path = os.path.join(icons_dir, f'maskable-icon-{s}x{s}.png')
        maskable.save(maskable_path, 'PNG', optimize=True)
        print(f"  [OK] Saved maskable {maskable_path} ({s}x{s})")

    # 3. Top-level icons for PWA & browsers
    # apple-touch-icon.png (180x180 on dark background for iOS homescreen)
    apple_icon = Image.new('RGBA', (180, 180), DARK_BG_COLOR)
    apple_inner = master_logo.resize((160, 160), Image.Resampling.LANCZOS)
    apple_icon.paste(apple_inner, (10, 10), apple_inner)
    apple_icon.save(os.path.join(target_dir, 'apple-touch-icon.png'), 'PNG', optimize=True)
    print(f"  [OK] Saved apple-touch-icon.png")

    # favicon.ico (16, 32, 48)
    master_logo.save(
        os.path.join(target_dir, 'favicon.ico'),
        format='ICO',
        sizes=[(16, 16), (32, 32), (48, 48)]
    )
    print(f"  [OK] Saved favicon.ico")

    # favicon.png (32x32)
    f32.save(os.path.join(target_dir, 'favicon.png'), 'PNG', optimize=True)
    f16.save(os.path.join(target_dir, 'favicon-16x16.png'), 'PNG', optimize=True)

    # pwa-192x192.png & pwa-512x512.png (VitePWA standard entry points)
    pwa192 = master_logo.resize((192, 192), Image.Resampling.LANCZOS)
    pwa192.save(os.path.join(target_dir, 'pwa-192x192.png'), 'PNG', optimize=True)
    pwa512 = master_logo.resize((512, 512), Image.Resampling.LANCZOS)
    pwa512.save(os.path.join(target_dir, 'pwa-512x512.png'), 'PNG', optimize=True)

    # pwa-maskable-512x512.png
    maskable_512 = Image.new('RGBA', (512, 512), DARK_BG_COLOR)
    inner_512 = master_logo.resize((410, 410), Image.Resampling.LANCZOS)
    offset_512 = (512 - 410) // 2
    maskable_512.paste(inner_512, (offset_512, offset_512), inner_512)
    maskable_512.save(os.path.join(target_dir, 'pwa-maskable-512x512.png'), 'PNG', optimize=True)
    print(f"  [OK] Saved pwa-*.png variants")

    # Ensure logo.png is exact copy of master logo
    master_logo.save(os.path.join(target_dir, 'logo.png'), 'PNG', optimize=True)
    master_logo.save(os.path.join(target_dir, 'BM-ForexHub-Logo-Circle.png'), 'PNG', optimize=True)
    print(f"  [OK] Synchronized logo.png and BM-ForexHub-Logo-Circle.png")

    # Synchronize brand directory if in frontend
    brand_dir = os.path.join(target_dir, 'brand')
    if os.path.exists(brand_dir):
        master_logo.save(os.path.join(brand_dir, 'bmforexhub-logo.png'), 'PNG', optimize=True)
        master_logo.save(os.path.join(brand_dir, 'arcadefx-logo.png'), 'PNG', optimize=True)
        master_logo.save(os.path.join(brand_dir, 'arcade-fx-badge.png'), 'PNG', optimize=True)
        master_logo.save(os.path.join(brand_dir, 'arcade-fx-mark.png'), 'PNG', optimize=True)
        print(f"  [OK] Synchronized legacy brand fallbacks in {brand_dir}")

print("\nAll BM Forex Hub PWA icons generated successfully!")
