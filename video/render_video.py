"""
Deterministic 60.0s cinematic video recorder for Villa Soleil (LinkedIn Edition).
- Launches Chromium with Playwright (prefers hardware GPU, falls back gracefully).
- Drives window.__VILLA_DIRECTOR__ frame-by-frame at exact 24 fps (1440 frames).
- Composites refined 2.25:1 cinema letterbox matte, luxury title cards & lower-thirds via PIL.
- Pipes frames directly into ffmpeg (H.264 yuv420p +faststart) muxed with villa_audio.wav (-14 LUFS).
"""
import base64
import io
import math
import os
import subprocess
import sys
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

PROJECT = Path(r"C:\Users\rajan\.gemini\antigravity\scratch\sculta-villa")
VIDEO_DIR = PROJECT / "video"
AUDIO_WAV = VIDEO_DIR / "villa_audio.wav"
OUT_MP4 = PROJECT / "Villa_Soleil_LinkedIn_60s_HD.mp4"
URL = "http://localhost:5173/"

FPS = 24
DURATION = 60.0
TOTAL_FRAMES = int(FPS * DURATION) # 1440 frames = exact 60.0s

# Fonts (Windows system luxury serif + clean modern sans)
def load_font(candidates, size):
    for c in candidates:
        p = Path(r"C:\Windows\Fonts") / c
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()

SERIF_BOLD = [ "georgiab.ttf", "palab.ttf", "timesbd.ttf" ]
SERIF_REG  = [ "georgia.ttf",  "pala.ttf",  "times.ttf" ]
SANS_REG   = [ "segoeui.ttf",  "calibri.ttf", "arial.ttf" ]
SANS_LIGHT = [ "segoeuil.ttf", "segoeui.ttf", "arial.ttf" ]

def ease_in_out_cubic(x):
    x = max(0.0, min(1.0, x))
    return 4 * x * x * x if x < 0.5 else 1 - pow(-2 * x + 2, 3) / 2

def ease_out_quint(x):
    x = max(0.0, min(1.0, x))
    return 1 - pow(1 - x, 5)

def lerp(a, b, t):
    return a + (b - a) * t

def lerp3(a, b, t):
    return [lerp(a[i], b[i], t) for i in range(3)]

def smooth_fade(t, start, end, fi=0.8, fo=0.8):
    if t < start or t > end:
        return 0.0
    a = 1.0
    if t < start + fi:
        a = ease_in_out_cubic((t - start) / fi)
    if t > end - fo:
        a = min(a, ease_in_out_cubic((end - t) / fo))
    return a

def draw_tracked_text(draw, xy, text, font, fill, tracking=4, anchor="center"):
    widths = [draw.textbbox((0, 0), ch, font=font)[2] for ch in text]
    total_w = sum(widths) + tracking * max(0, len(text) - 1)
    x, y = xy
    if anchor == "center":
        x -= total_w / 2
    elif anchor == "right":
        x -= total_w
    for ch, w in zip(text, widths):
        draw.text((x, y), ch, font=font, fill=fill)
        x += w + tracking

def get_overlay(t, W, H):
    """Returns RGBA overlay image with subtle cinema bars, vignette & editorial typography."""
    scale = W / 1280.0
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)

    # Subtle 2.22:1 luxury architectural cinema bars
    bar_h = int(H * 0.072)
    draw.rectangle([0, 0, W, bar_h], fill=(8, 10, 13, 255))
    draw.rectangle([0, H - bar_h, W, H], fill=(8, 10, 13, 255))

    # Very subtle fade from black at opening (0–1.0s) and fade to black at end (58.6–60.0s)
    if t < 1.0:
        a = int((1.0 - ease_out_quint(t / 1.0)) * 255)
        draw.rectangle([0, 0, W, H], fill=(6, 8, 11, a))
        return ov
    if t > 58.6:
        a = int(ease_in_out_cubic((t - 58.6) / 1.4) * 255)
        draw.rectangle([0, 0, W, H], fill=(6, 8, 11, a))

    # Short soft cross-flash dips between mood leaps (Midday -> Golden Hour @ 24s, Golden -> Twilight @ 40s)
    for cut_t in (24.0, 40.0):
        d = abs(t - cut_t)
        if d < 0.45:
            a = int((1.0 - d / 0.45) ** 2 * 165)
            draw.rectangle([0, bar_h, W, H - bar_h], fill=(10, 12, 16, a))

    # Act 1: Opening Title Card (1.1 – 7.4 s)
    op_a = smooth_fade(t, 1.1, 7.4, 1.0, 1.1)
    if op_a > 0.01:
        f_kick = load_font(SANS_REG, int(13 * scale))
        f_title = load_font(SERIF_BOLD, int(68 * scale))
        f_sub = load_font(SANS_LIGHT, int(17 * scale))
        # Subtle scrim behind centered text for razor-sharp readability
        draw.rectangle([0, int(H * 0.35), W, int(H * 0.65)], fill=(6, 10, 16, int(118 * op_a)))
        gold = (232, 218, 194, int(255 * op_a))
        white = (248, 245, 240, int(255 * op_a))
        muted = (232, 228, 220, int(225 * op_a))
        draw_tracked_text(draw, (W / 2, int(H * 0.385)), "CÔTE D'AZUR  ·  INTERACTIVE 3D ARCHITECTURE", f_kick, gold, tracking=int(4 * scale))
        draw_tracked_text(draw, (W / 2, int(H * 0.43)), "Villa Soleil", f_title, white, tracking=int(2 * scale))
        # Delicate gold hairline
        line_half = int(95 * scale * op_a)
        ly = int(H * 0.562)
        draw.line([(W / 2 - line_half, ly), (W / 2 + line_half, ly)], fill=gold, width=max(1, int(1.5 * scale)))
        draw_tracked_text(draw, (W / 2, int(H * 0.585)), "Modeled in Pure-Rust Sculta  ·  Rendered Live in Three.js", f_sub, muted, tracking=int(1.2 * scale))

    # Lower-thirds across Acts 2–7
    lower_thirds = [
        (8.8,  15.2, "INFINITY POOL", "Planar live reflections  ·  Voronoi sunlight caustics  ·  Baja shelf"),
        (16.8, 23.2, "INTERACTIVE ARCHITECTURE", "43 watertight Sculta solids  ·  Cedar soffits  ·  Live sliding glass"),
        (25.0, 31.4, "ROOFTOP HYDRO-SPA", "Slatted teak deck  ·  Fluted cedar tub  ·  Volumetric steam"),
        (32.8, 39.2, "LIVING ESTATE", "Rayleigh/Mie physical sky  ·  Drifting clouds  ·  Grand tourer"),
        (41.0, 48.0, "TWILIGHT AMBIANCE", "Volumetric GLSL fire  ·  Rising embers  ·  Selective Bloom"),
        (49.6, 54.4, "BUILT FOR THE WEB", "416 KB GLB  ·  3 lighting moods  ·  Live booking flow"),
    ]
    for st, en, heading, sub in lower_thirds:
        a = smooth_fade(t, st, en, 0.7, 0.8)
        if a <= 0.01:
            continue
        f_h = load_font(SERIF_BOLD, int(30 * scale))
        f_s = load_font(SANS_REG, int(14 * scale))
        lx = int(68 * scale)
        ly = int(H - bar_h - 92 * scale)
        # Soft dark backing pill
        tw = max(draw.textbbox((0, 0), heading, font=f_h)[2], draw.textbbox((0, 0), sub, font=f_s)[2])
        pad = int(18 * scale)
        draw.rounded_rectangle(
            [lx - pad, ly - int(10 * scale), lx + tw + int(32 * scale), ly + int(62 * scale)],
            radius=int(10 * scale),
            fill=(10, 14, 18, int(125 * a))
        )
        # Vertical champagne accent bar
        draw.rectangle([lx - pad, ly - int(2 * scale), lx - pad + max(2, int(3 * scale)), ly + int(54 * scale)], fill=(232, 218, 194, int(255 * a)))
        draw.text((lx, ly - int(4 * scale)), heading, font=f_h, fill=(248, 245, 240, int(255 * a)))
        draw.text((lx, ly + int(34 * scale)), sub, font=f_s, fill=(224, 218, 206, int(235 * a)))

    # Act 8: Refined End Card / LinkedIn CTA (54.8 – 60.0 s)
    ec_a = smooth_fade(t, 54.8, 60.0, 1.0, 0.2)
    if ec_a > 0.01:
        draw.rectangle([0, bar_h, W, H - bar_h], fill=(8, 12, 18, int(148 * ec_a)))
        f_kick = load_font(SANS_REG, int(13 * scale))
        f_title = load_font(SERIF_BOLD, int(64 * scale))
        f_mid = load_font(SANS_REG, int(18 * scale))
        f_tech = load_font(SANS_LIGHT, int(14 * scale))
        gold = (232, 218, 194, int(255 * ec_a))
        white = (248, 245, 240, int(255 * ec_a))
        muted = (220, 224, 228, int(230 * ec_a))

        draw_tracked_text(draw, (W / 2, int(H * 0.34)), "REAL-TIME 3D WEB ARCHITECTURE", f_kick, gold, tracking=int(4 * scale))
        draw_tracked_text(draw, (W / 2, int(H * 0.39)), "Villa Soleil", f_title, white, tracking=int(2 * scale))
        line_half = int(110 * scale * ec_a)
        ly = int(H * 0.525)
        draw.line([(W / 2 - line_half, ly), (W / 2 + line_half, ly)], fill=gold, width=max(1, int(1.5 * scale)))
        draw_tracked_text(draw, (W / 2, int(H * 0.555)), "Interactive Tour  ·  Dynamic Sun & Weather  ·  Live Stay Booking", f_mid, white, tracking=int(1 * scale))
        draw_tracked_text(draw, (W / 2, int(H * 0.625)), "Sculta MCP (Pure Rust)   ×   Three.js   ×   Custom GLSL   ×   Vite", f_tech, muted, tracking=int(1.6 * scale))

    return ov

def shot_params(t):
    """Exact 8-act camera, mood, doors, and car choreography."""
    if t < 8.0:
        # Act 1: Sweeping aerial reveal over mountains down toward villa (Midday)
        u = ease_in_out_cubic(t / 8.0)
        return dict(
            pos=lerp3([26.0, 22.0, 56.0], [0.4, 12.2, 45.0], u),
            target=lerp3([0.0, 3.8, -6.0], [0.0, 2.8, 2.0], u),
            mood="midday",
            doorsOpen=False,
            carProgress=lerp(0.10, 0.24, t / 8.0),
            skipEnvBake=True,
        )
    elif t < 16.0:
        # Act 2: Low silky dolly skimming across the infinity pool (Midday)
        u = ease_in_out_cubic((t - 8.0) / 8.0)
        return dict(
            pos=lerp3([-11.2, 2.45, 22.8], [7.8, 2.75, 21.6], u),
            target=lerp3([0.8, 1.45, 6.2], [-1.2, 1.75, 5.8], u),
            mood="midday",
            doorsOpen=False,
            carProgress=lerp(0.24, 0.34, (t - 8.0) / 8.0),
            skipEnvBake=True,
        )
    elif t < 24.0:
        # Act 3: Dining loggia glide + live sliding glass doors opening! (Midday)
        u = ease_in_out_cubic((t - 16.0) / 8.0)
        return dict(
            pos=lerp3([-16.8, 2.55, 8.8], [-3.0, 2.35, 9.6], u),
            target=lerp3([-8.4, 1.55, 1.0], [-4.8, 1.65, 1.2], u),
            mood="midday",
            doorsOpen=(t >= 17.8),
            carProgress=lerp(0.34, 0.40, (t - 16.0) / 8.0),
            skipEnvBake=True,
        )
    elif t < 32.0:
        # Act 4: Rising crane into Rooftop Hydro-Spa (Golden Hour!)
        u = ease_in_out_cubic((t - 24.0) / 8.0)
        return dict(
            pos=lerp3([5.6, 7.6, 8.4], [2.4, 6.15, 5.15], u),
            target=lerp3([0.0, 4.75, 2.15], [-0.15, 4.88, 2.15], u),
            mood="sunset",
            doorsOpen=True,
            carProgress=lerp(0.26, 0.36, (t - 24.0) / 8.0),
            skipEnvBake=(t > 24.1),
        )
    elif t < 40.0:
        # Act 5: Lateral tracking shot following the Riviera Grand Tourer Spyder (Golden Hour!)
        u = (t - 32.0) / 8.0
        eu = ease_in_out_cubic(u)
        car_p = lerp(0.28, 0.56, u)
        return dict(
            pos=lerp3([-24.0, 3.25, 34.8], [13.5, 3.55, 36.6], eu),
            target=lerp3([-26.0, 1.15, 26.8], [10.0, 1.35, 28.4], eu),
            mood="sunset",
            doorsOpen=True,
            carProgress=car_p,
            trackCar=True,
            skipEnvBake=True,
        )
    elif t < 49.0:
        # Act 6: Intimate slow orbit around fire-pit sofa & volumetric GLSL fire (Twilight!)
        u = ease_in_out_cubic((t - 40.0) / 9.0)
        ang = lerp(0.45, 1.25, u)
        cx, cz = 15.6, 15.0
        rad = lerp(5.8, 4.9, u)
        return dict(
            pos=[cx + math.sin(ang) * rad, lerp(3.15, 2.25, u), cz + math.cos(ang) * rad],
            target=[15.35, 0.62, 14.55],
            mood="night",
            doorsOpen=True,
            carProgress=lerp(0.56, 0.68, u),
            skipEnvBake=(t > 40.1),
        )
    elif t < 55.0:
        # Act 7: Grand dramatic night pullback revealing entire glowing estate (Twilight)
        u = ease_in_out_cubic((t - 49.0) / 6.0)
        return dict(
            pos=lerp3([12.0, 7.6, 26.5], [0.0, 14.0, 46.5], u),
            target=lerp3([2.0, 2.2, 6.0], [0.0, 2.6, 4.0], u),
            mood="night",
            doorsOpen=True,
            carProgress=lerp(0.32, 0.44, u),
            skipEnvBake=True,
        )
    else:
        # Act 8: Serene end-card lingering drift (Twilight)
        u = (t - 55.0) / 5.0
        return dict(
            pos=lerp3([0.0, 14.0, 46.5], [-2.8, 13.4, 49.0], u),
            target=lerp3([0.0, 2.6, 4.0], [0.0, 2.5, 3.8], u),
            mood="night",
            doorsOpen=True,
            carProgress=lerp(0.44, 0.52, u),
            skipEnvBake=True,
        )

def main():
    if not AUDIO_WAV.exists():
        print(f"ERROR: Missing audio file {AUDIO_WAV}", flush=True)
        sys.exit(1)

    chrome_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    with sync_playwright() as p:
        launch_args = [
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--enable-unsafe-swiftshader",
            "--use-gl=angle",
            "--use-angle=d3d11",
        ]
        try:
            browser = p.chromium.launch(
                executable_path=chrome_path if os.path.exists(chrome_path) else None,
                headless=True,
                args=launch_args,
            )
        except Exception as e:
            print(f"Fallback browser launch ({e})", flush=True)
            browser = p.chromium.launch(headless=True)

        # Render at crisp FULL HD 1920x1080 (with 4x MSAA WebGL2 + lossless PNG pipe -> zero grain!)
        W, H = 1920, 1080
        page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        page.on("pageerror", lambda err: print("PAGEERR:", err, flush=True))

        print(f"Loading {URL} ...", flush=True)
        page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("() => window.__VILLA_DIRECTOR__ && window.__VILLA_DIRECTOR__.isReady()", timeout=90000)

        page.evaluate(f"() => window.__VILLA_DIRECTOR__.start({W}, {H})")
        t0 = time.time()
        page.evaluate("""() => window.__VILLA_DIRECTOR__.renderFrame({
            t: 0, pos: [26,22,56], target: [0,3.8,-6], mood: 'midday', doorsOpen: false, carProgress: 0.1, skipEnvBake: false
        })""")
        probe_ms = (time.time() - t0) * 1000
        print(f"Warmup frame rendered in {probe_ms:.0f} ms at {W}x{H} (4x MSAA + lossless PNG)", flush=True)

        # Fallback gracefully to 1280x720 only if GPU is extremely slow (> 1400 ms/frame)
        if probe_ms > 1400:
            W, H = 1280, 720
            page.set_viewport_size({"width": W, "height": H})
            page.evaluate(f"() => window.__VILLA_DIRECTOR__.start({W}, {H})")
            print(f"Slow GPU detected — switching to crisp lossless 4x MSAA {W}x{H} @ {FPS}fps", flush=True)

        # Start ffmpeg pipe (LOSSLESS PNG input -> ultra-clean H.264 High CRF 15 + loudnorm AAC!)
        ffmpeg_cmd = [
            "ffmpeg", "-y",
            "-f", "image2pipe",
            "-vcodec", "png",
            "-framerate", str(FPS),
            "-i", "-",
            "-i", str(AUDIO_WAV),
            "-c:v", "libx264",
            "-preset", "slow",
            "-crf", "15",
            "-profile:v", "high",
            "-level", "4.2",
            "-pix_fmt", "yuv420p",
            "-color_primaries", "bt709",
            "-color_trc", "bt709",
            "-colorspace", "bt709",
            "-movflags", "+faststart",
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-c:a", "aac",
            "-b:a", "256k",
            "-ar", "48000",
            "-shortest",
            str(OUT_MP4),
        ]
        ffmpeg_log_path = VIDEO_DIR / "ffmpeg.log"
        ffmpeg_log_f = open(ffmpeg_log_path, "wb")
        ff = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=ffmpeg_log_f)

        start_wall = time.time()
        for f_idx in range(TOTAL_FRAMES):
            t_sec = f_idx / FPS
            sp = shot_params(t_sec)
            track_car = sp.pop("trackCar", False)

            if track_car:
                # Aim smoothly slightly ahead of the cruising Spyder
                car_pos = page.evaluate("() => window.__VILLA_DIRECTOR__.getCarPosition()")
                sp["target"] = [car_pos[0] + 1.8, 1.05, car_pos[2]]
                sp["pos"] = [car_pos[0] - 5.2, 2.75, car_pos[2] + 9.2]

            sp["t"] = t_sec
            data_url = page.evaluate("(cfg) => window.__VILLA_DIRECTOR__.renderFrame(cfg)", sp)
            raw_png = base64.b64decode(data_url.split(",", 1)[1])

            # Composite PIL cinematic title cards & letterbox LOSSLESSLY as PNG!
            frame_img = Image.open(io.BytesIO(raw_png)).convert("RGBA")
            ov = get_overlay(t_sec, W, H)
            composed = Image.alpha_composite(frame_img, ov).convert("RGB")
            buf = io.BytesIO()
            composed.save(buf, format="PNG", compress_level=1)
            ff.stdin.write(buf.getvalue())

            if f_idx % (FPS * 4) == 0 or f_idx == TOTAL_FRAMES - 1:
                elapsed = time.time() - start_wall
                fps_eff = (f_idx + 1) / max(elapsed, 0.001)
                eta = (TOTAL_FRAMES - f_idx - 1) / max(fps_eff, 0.01)
                print(f"Frame {f_idx+1:4d}/{TOTAL_FRAMES}  t={t_sec:5.1f}s  ({fps_eff:5.1f} fps, ETA {eta:5.1f}s)", flush=True)

        ff.stdin.close()
        ret = ff.wait()
        ffmpeg_log_f.close()
        browser.close()

        if ret != 0:
            print("FFMPEG ERROR:\n", ffmpeg_log_path.read_text(errors="ignore")[-2000:], flush=True)
            sys.exit(ret)

        size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
        print(f"\nDONE! Saved {OUT_MP4} ({size_mb:.2f} MB) in {time.time() - start_wall:.1f}s", flush=True)

if __name__ == "__main__":
    main()
