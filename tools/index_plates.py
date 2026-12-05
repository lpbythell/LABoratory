"""Index the ordered images for offline and GitHub Pages viewing."""
from pathlib import Path
import json

root = Path(__file__).resolve().parents[1] / "docs/work-plates"
sections = ("01-process", "02-research", "03-finished")
manifest = {}
for project in sorted(root.iterdir()):
    if not (project / sections[0]).is_dir():
        continue
    manifest[project.name] = {
        section: [item.relative_to(root).as_posix()
                  for item in sorted((project / section).iterdir())
                  if item.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}]
        for section in sections
    }
(root / "images.js").write_text("window.workPlateImages = " + json.dumps(manifest, indent=2) + ";\n")
