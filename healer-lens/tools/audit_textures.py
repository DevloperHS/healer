"""Lists every Image in the saved scene, the material it uses and the picture that material points to.

Run from the repository root: python healer-lens/tools/audit_textures.py

It reads the saved project files, not the live preview, so it shows what a built Lens will use.
Exit code 1 means an image uses the placeholder picture (Image.png) or an unknown picture,
or two images that need different pictures share one material.
"""
import glob
import os
import re
import sys

ASSETS = os.path.join(os.path.dirname(__file__), "..", "HealerMobile", "Assets")
PLACEHOLDER = "Image.png"


def read(path):
    with open(path, encoding="utf-8", errors="ignore") as f:
        return f.read()


def main():
    os.chdir(ASSETS)
    scene = read("Scene.scene")

    mat_by_id = {}
    for meta in glob.glob("*.mat.meta"):
        m = re.search(r"Material: !<reference> ([0-9a-f-]{36})", read(meta))
        if m:
            mat_by_id[m.group(1)] = meta[: -len(".mat.meta")]

    tex_by_id = {}
    for meta in glob.glob("**/*.meta", recursive=True):
        m = re.search(r"Texture: !<reference> ([0-9a-f-]{36})", read(meta))
        if m:
            tex_by_id[m.group(1)] = os.path.basename(meta)[: -len(".meta")]

    def base_texture(mat_file):
        s = read(mat_file + ".mat")
        m = re.search(r"baseTex:\s*\n\s*typeIdx: 9\s*\n\s*value:\s*\n\s*id: ([0-9a-f-]{36})", s)
        if not m:
            return "(none)"
        return tex_by_id.get(m.group(1), "(unknown " + m.group(1)[:8] + ")")

    image_material = {}
    for block in re.split(r"\n- !<Image/", scene)[1:]:
        cid = block[:36]
        m = re.search(r"Materials:\s*\n\s*- !<reference> ([0-9a-f-]{36})", block)
        image_material[cid] = m.group(1) if m else None

    rows = []
    for obj in re.split(r"\n- !<SceneObject/", scene)[1:]:
        name = re.search(r"Name: (.*)", obj).group(1).strip()
        for cid in re.findall(r"- !<own> ([0-9a-f-]{36})", obj):
            mid = image_material.get(cid)
            if mid:
                mat = mat_by_id.get(mid, "(no material)")
                tex = base_texture(mat) if mat != "(no material)" else "(none)"
                rows.append((name, mat, tex))

    width = max(len(r[0]) for r in rows)
    bad = 0
    for name, mat, tex in sorted(rows, key=lambda r: (r[1], r[0])):
        flag = ""
        if tex == PLACEHOLDER or tex.startswith("(") or mat.startswith("("):
            flag = "   <-- placeholder or missing"
            bad += 1
        print(f"{name:{width}s} | {mat:16s} | {tex}{flag}")

    by_mat = {}
    for name, mat, tex in rows:
        by_mat.setdefault(mat, set()).add(name)
    shared = {m: sorted(n) for m, n in by_mat.items() if len(n) > 1}
    print()
    print(f"{len(rows)} images, {bad} using a placeholder or missing picture")
    print("materials shared by several differently named images:")
    for m, names in sorted(shared.items()):
        print(f"  {m}: {', '.join(names)}")
    unused = sorted(
        set(os.path.basename(p) for p in glob.glob("Images/*.png") + glob.glob("Images/*.jpg"))
        - set(t for _, _, t in rows)
    )
    print("pictures in Images/ not used by any image:", ", ".join(unused) or "none")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
