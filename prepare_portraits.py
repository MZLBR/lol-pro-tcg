from pathlib import Path
import urllib.request
import cv2
import numpy as np
from PIL import Image, ImageOps

SRC_DIR = Path("raw_players")
DST_DIR = Path("assets/players")
MODEL_PATH = Path("face_detection_yunet_2023mar.onnx")
MODEL_URL = "https://huggingface.co/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx"
TARGET_SIZE = 400
QUALITY = 82

DST_DIR.mkdir(parents=True, exist_ok=True)


def get_face_detector():
    """Télécharge le modèle YuNet (232 Ko) si besoin et initialise le détecteur OpenCV 5."""
    if not MODEL_PATH.exists():
        print("Téléchargement du modèle de détection faciale YuNet (232 Ko)...")
        urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    return cv2.FaceDetectorYN.create(str(MODEL_PATH), "", (320, 320), 0.7, 0.3, 5000)


def smart_square_crop(img: Image.Image, detector) -> Image.Image:
    """Recadre en carré centré sur le visage détecté (ou fallback centré en haut)."""
    w, h = img.size
    bgr = cv2.cvtColor(np.array(img.convert("RGB")), cv2.COLOR_RGB2BGR)

    detector.setInputSize((w, h))
    _, faces = detector.detect(bgr)

    if faces is not None and len(faces) > 0:
        # Prend le plus grand visage (le joueur au premier plan)
        x, y, fw, fh = max(faces, key=lambda f: f[2] * f[3])[:4]
        cx = x + fw / 2
        cy = y + fh * 0.65  # Légèrement sous les yeux pour inclure les épaules/maillot

        side = int(min(max(fw, fh) * 2.8, w, h))
        left = int(max(0, min(cx - side / 2, w - side)))
        top = int(max(0, min(cy - side / 2, h - side)))
        return img.crop((left, top, left + side, top + side))

    return ImageOps.fit(img, (TARGET_SIZE, TARGET_SIZE), centering=(0.5, 0.25))


def main():
    if not SRC_DIR.exists():
        SRC_DIR.mkdir()
        print("Dossier 'raw_players/' créé. Glisse tes photos dedans puis relance le script.")
        return

    detector = get_face_detector()
    exts = {".png", ".jpg", ".jpeg", ".webp"}
    count = 0

    for path in SRC_DIR.iterdir():
        if path.suffix.lower() not in exts:
            continue

        with Image.open(path) as img:
            img = ImageOps.exif_transpose(img).convert("RGBA")
            cropped = smart_square_crop(img, detector)
            resized = cropped.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS)

            out_name = path.stem.lower().strip().replace(" ", "_") + ".webp"
            out_path = DST_DIR / out_name
            resized.save(out_path, "WEBP", quality=QUALITY, method=6)
            print(f"OK -> {out_path}")
            count += 1

    print(f"\nTerminé : {count} portrait(s) généré(s) dans {DST_DIR}/")


if __name__ == "__main__":
    main()