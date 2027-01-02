"""
Generates CC0 original Bay of Bengal coastal marine species & seabed props
and merges them cleanly with the approved CoastalFish, SeaTurtle, and MantaRay
meshes inside public/models/marine_life.glb.

Coordinate convention matching Three.js glTF exporter:
  Blender -Y  ->  Three.js +Z  (Forward swimming direction)
  Blender +Z  ->  Three.js +Y  (Up / Dorsal)
  Blender +X  ->  Three.js +X  (Right)
Vertex attribute 'Color' (COLOR_0) encodes procedural GPU swim masks (r, g, b, a).
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector

SRC_GLB = os.path.abspath("public/models/marine_life.glb")
OUT_GLB = os.path.abspath("public/models/marine_life.glb")
PREVIEW_DIR = "/Users/mdshahriarrahman/.gemini/antigravity/brain/bf0b7d34-7c1d-4eac-91b3-ce82f06e7ae6"

EXISTING_NAMES = {"CoastalFish", "SeaTurtle", "MantaRay"}


def ensure_clean_uv_and_color(obj: bpy.types.Object, uv_fn, color_fn):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data

    if "Color" not in mesh.color_attributes:
        mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    col_layer = mesh.color_attributes["Color"].data

    for poly in mesh.polygons:
        poly.use_smooth = True
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index]
            co = v.co
            u, w = uv_fn(co)
            uv_layer[loop_idx].uv = (max(0.0, min(1.0, u)), max(0.0, min(1.0, w)))
            r, g, b, a = color_fn(co)
            col_layer[loop_idx].color = (
                max(0.0, min(1.0, r)),
                max(0.0, min(1.0, g)),
                max(0.0, min(1.0, b)),
                max(0.0, min(1.0, a)),
            )


def create_fusiform_fish(
    name: str,
    length: float,
    half_w: float,
    half_h_dorsal: float,
    half_h_ventral: float,
    tail_fork_depth: float,
    tail_height: float,
    dorsal_cfg: tuple[float, float, float],
    second_dorsal: tuple[float, float, float] | None = None,
    pectoral_span: float = 0.035,
    rings: int = 20,
    radial: int = 12,
    nose_sharpness: float = 0.65,
    belly_roundness: float = 1.0,
) -> bpy.types.Object:
    """Build an anatomically proportioned fusiform fish oriented nose at -Y, tail at +Y."""
    bm = bmesh.new()
    y_min = -length * 0.5
    y_max = length * 0.5
    peduncle_end = 0.80  # t where body narrows into caudal peduncle before tail fin flare

    ring_verts = []
    for i in range(rings + 1):
        t = i / rings  # 0 nose -> 1 tail tip
        y = y_min + t * length

        if t <= peduncle_end:
            u = t / peduncle_end
            # Classic hydrodynamic teardrop profile (NACA-inspired peak at ~30% body length)
            body_prof = math.sin(min(1.0, math.pow(u, nose_sharpness)) * math.pi * 0.90)
            peduncle_taper = max(0.14, 1.0 - 0.84 * math.pow(max(0.0, (u - 0.30) / 0.70), 1.55))
            env = max(0.05 if i > 0 else 0.0, body_prof * peduncle_taper)
            rx = max(0.0008, half_w * env)
            rz_top = max(0.0012, half_h_dorsal * env)
            rz_bot = max(0.0012, half_h_ventral * env)
            z_shift = 0.0
        else:
            # Caudal fin flare (thin lateral blade spreading vertically into forked tail)
            f = (t - peduncle_end) / (1.0 - peduncle_end)  # 0..1
            rx = max(0.0004, half_w * (0.14 * (1.0 - f * 0.85)))
            spread = 0.14 + 0.86 * math.pow(f, 0.85)
            rz_top = tail_height * spread
            rz_bot = tail_height * spread * 0.96
            z_shift = 0.0

        row = []
        for j in range(radial):
            ang = (j / radial) * math.pi * 2.0
            sx = math.sin(ang)
            cz = math.cos(ang)  # +1 dorsal top, -1 ventral belly
            x = sx * rx
            z = (cz * rz_top if cz >= 0 else cz * rz_bot * belly_roundness) + z_shift

            # Carve realistic forked V-notch in the middle of caudal tail edge
            y_pos = y
            if t > peduncle_end:
                f = (t - peduncle_end) / (1.0 - peduncle_end)
                center_weight = math.pow(max(0.0, 1.0 - abs(cz)), 1.55)
                y_pos -= f * tail_fork_depth * length * center_weight

            if i == 0:
                v = bm.verts.new((0.0, y_min, 0.0))
                row.append(v)
                break
            else:
                v = bm.verts.new((x, y_pos, z))
                row.append(v)
        ring_verts.append(row)

    # Cap nose fan (row 0 has 1 apex vertex)
    apex = ring_verts[0][0]
    row1 = ring_verts[1]
    for j in range(radial):
        bm.faces.new((apex, row1[(j + 1) % radial], row1[j]))

    for i in range(1, rings):
        r0 = ring_verts[i]
        r1 = ring_verts[i + 1]
        for j in range(radial):
            jn = (j + 1) % radial
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))

    # Close tail fin trailing edge cleanly
    last_row = ring_verts[-1]
    for j in range(radial // 2):
        # Match left & right halves cleanly
        a = last_row[j]
        b = last_row[(j + 1) % radial]
        c = last_row[(radial - 1 - j) % radial]
        d = last_row[(radial - j) % radial]
        if len({a, b, c, d}) == 4:
            bm.faces.new((a, b, c, d))

    # Helper to add thin dorsal/anal/pectoral fin blades cleanly
    def add_fin_blade(pts_3d):
        vs = [bm.verts.new(p) for p in pts_3d]
        bm.faces.new(vs)

    # Primary Dorsal fin
    d_y0, d_y1, d_h = dorsal_cfg
    d_y_mid = d_y0 + (d_y1 - d_y0) * 0.42
    d_base_z = half_h_dorsal * 0.72
    add_fin_blade([
        (0.0, d_y0, d_base_z * 0.75),
        (-0.0012, d_y_mid, d_base_z + d_h),
        (-0.0010, d_y1 + (d_y1 - d_y0) * 0.25, d_base_z + d_h * 0.55),
        (0.0, d_y1, d_base_z * 0.65),
    ])

    if second_dorsal:
        sd_y0, sd_y1, sd_h = second_dorsal
        add_fin_blade([
            (0.0, sd_y0, half_h_dorsal * 0.38),
            (-0.001, sd_y0 + (sd_y1 - sd_y0) * 0.45, half_h_dorsal * 0.38 + sd_h),
            (0.0, sd_y1, half_h_dorsal * 0.32),
        ])

    # Paired swept pectoral fins
    py = y_min + length * 0.27
    pz = -half_h_ventral * 0.32
    px_base = half_w * 0.72
    for side in (-1.0, 1.0):
        add_fin_blade([
            (side * px_base, py, pz),
            (side * (px_base + pectoral_span), py + length * 0.11, pz - pectoral_span * 0.22),
            (side * (px_base + pectoral_span * 0.72), py + length * 0.15, pz - pectoral_span * 0.34),
            (side * px_base * 0.85, py + length * 0.08, pz - 0.003),
        ])

    # Small ventral anal fin
    ay = y_min + length * 0.62
    add_fin_blade([
        (0.0, ay, -half_h_ventral * 0.45),
        (0.0, ay + length * 0.09, -half_h_ventral * 0.45 - d_h * 0.52),
        (0.0, ay + length * 0.12, -half_h_ventral * 0.32),
    ])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    total_z = max(0.001, half_h_dorsal + half_h_ventral)
    ensure_clean_uv_and_color(
        obj,
        uv_fn=lambda co: (
            (co.y - y_min) / length,  # 0 nose -> 1 tail
            0.5 - max(-0.48, min(0.48, co.z / total_z)),  # 0 top dorsal -> 1 ventral belly
        ),
        color_fn=lambda co: (
            math.pow(max(0.0, (co.y - y_min) / length), 1.35),
            0.0,
            0.0,
            1.0,
        ),
    )
    return obj


def create_moon_jellyfish(name: str) -> bpy.types.Object:
    """Translucent Aurelia coastal moon jellyfish with domed umbrella bell, 4 oral arms, and fine tentacles."""
    bm = bmesh.new()

    bell_r = 0.145
    bell_h = 0.105
    rings = 14
    segs = 28

    # Outer & inner umbrella bell (double-walled subtle margin rim for clean translucent shading)
    outer_rows = []
    for i in range(rings + 1):
        t = i / rings  # 0 apex -> 1 margin
        r_ang = t * math.pi * 0.56
        r = math.sin(r_ang) * bell_r
        z = math.cos(r_ang) * bell_h - bell_h * 0.24
        row = []
        for j in range(segs):
            a = (j / segs) * math.pi * 2.0
            scallop = 1.0 + 0.032 * math.sin(a * 8.0) * math.pow(t, 2.5)
            v = bm.verts.new((math.cos(a) * r * scallop, math.sin(a) * r * scallop, z))
            if i == 0:
                row.append(v)
                break
            row.append(v)
        outer_rows.append(row)

    apex = outer_rows[0][0]
    r1 = outer_rows[1]
    for j in range(segs):
        bm.faces.new((apex, r1[j], r1[(j + 1) % segs]))

    for i in range(1, rings):
        a0 = outer_rows[i]
        a1 = outer_rows[i + 1]
        for j in range(segs):
            jn = (j + 1) % segs
            bm.faces.new((a0[j], a1[j], a1[jn], a0[jn]))

    # Track component weights by vertex pointer using a map for accurate Color masks
    v_weights: dict[int, tuple[float, float, float]] = {}
    for i, row in enumerate(outer_rows):
        t = i / rings
        for v in row:
            v_weights[id(v)] = (t, 0.0, 0.0)

    # 4 ruffled delicate inner oral arms hanging below bell center
    arm_segs = 11
    arm_len = 0.27
    for arm_idx in range(4):
        base_a = (arm_idx * math.pi * 0.5) + 0.35
        ca, sa = math.cos(base_a), math.sin(base_a)
        prev_pair = None
        for k in range(arm_segs + 1):
            u = k / arm_segs
            rad = 0.022 + 0.024 * math.sin(u * math.pi)
            sway = math.sin(u * 4.5 + arm_idx * 1.4) * 0.014 * u
            cx = ca * rad + -sa * sway
            cy = sa * rad + ca * sway
            cz = 0.028 - u * arm_len
            half_band = 0.015 * (1.0 - 0.65 * u) * (1.0 + 0.35 * math.sin(u * 14.0))
            vL = bm.verts.new((cx - sa * half_band, cy + ca * half_band, cz))
            vR = bm.verts.new((cx + sa * half_band, cy - ca * half_band, cz))
            v_weights[id(vL)] = (0.35, u, 0.5)
            v_weights[id(vR)] = (0.35, u, 0.5)
            if prev_pair is not None:
                bm.faces.new((prev_pair[0], prev_pair[1], vR, vL))
            prev_pair = (vL, vR)

    # 16 ultra-fine trailing marginal tentacles around outer umbrella skirt
    tent_count = 16
    tent_segs = 8
    margin_z = math.cos(math.pi * 0.56) * bell_h - bell_h * 0.24
    margin_r = math.sin(math.pi * 0.56) * bell_r * 0.94
    for tc in range(tent_count):
        ang = (tc / tent_count) * math.pi * 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        t_len = 0.28 + 0.08 * math.sin(tc * 2.3)
        prev_pair = None
        for k in range(tent_segs + 1):
            u = k / tent_segs
            dr = margin_r * (1.0 - 0.14 * u) + 0.012 * math.sin(u * 5.0 + tc) * u
            cx = ca * dr
            cy = sa * dr
            cz = margin_z - u * t_len
            w_t = 0.0028 * (1.0 - 0.55 * u)
            vL = bm.verts.new((cx - sa * w_t, cy + ca * w_t, cz))
            vR = bm.verts.new((cx + sa * w_t, cy - ca * w_t, cz))
            v_weights[id(vL)] = (0.85, u, 1.0)
            v_weights[id(vR)] = (0.85, u, 1.0)
            if prev_pair is not None:
                bm.faces.new((prev_pair[0], prev_pair[1], vR, vL))
            prev_pair = (vL, vR)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)

    # Re-key weights by vertex index before freeing bmesh
    idx_weights = {}
    for v in bm.verts:
        idx_weights[v.index] = v_weights.get(id(v), (0.0, 0.0, 0.0))
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    col_layer = mesh.color_attributes["Color"].data

    for poly in mesh.polygons:
        poly.use_smooth = True
        for loop_idx in poly.loop_indices:
            vi = mesh.loops[loop_idx].vertex_index
            co = mesh.vertices[vi].co
            r_bell = math.hypot(co.x, co.y) / max(0.001, bell_r)
            w_r, w_g, w_b = idx_weights.get(vi, (0.0, 0.0, 0.0))
            uv_layer[loop_idx].uv = (
                max(0.0, min(1.0, 0.5 + co.x / (bell_r * 2.2))),
                max(0.0, min(1.0, 0.5 + co.y / (bell_r * 2.2) if w_b < 0.25 else 0.1 + 0.8 * (1.0 - w_g))),
            )
            col_layer[loop_idx].color = (w_r, w_g, w_b, min(1.0, r_bell))

    return obj


def create_dolphin(name: str) -> bpy.types.Object:
    """Anatomically proportioned Indo-Pacific coastal dolphin (-Y forward snout, +Y horizontal tail flukes)."""
    bm = bmesh.new()
    length = 2.04
    y_min = -1.02
    rings = 26
    radial = 16

    ring_verts = []
    for i in range(rings + 1):
        t = i / rings  # 0 tip of rostrum -> 1 fluke trailing edge
        y = y_min + t * length

        # Lateral width & vertical height curves matching Tursiops dolphin silhouette
        if t < 0.11:
            # Slender rostrum beak transitioning smoothly into melon forehead
            u = t / 0.11
            rx = 0.012 + 0.048 * math.pow(u, 0.82)
            rz_top = 0.010 + 0.045 * math.pow(u, 0.85)
            rz_bot = 0.010 + 0.038 * math.pow(u, 0.82)
            z_off = -0.025 * (1.0 - u)
        elif t < 0.24:
            # Rounded melon brow bulge into muscular torso
            u = (t - 0.11) / 0.13
            s = u * u * (3.0 - 2.0 * u)
            rx = 0.060 + 0.105 * s
            rz_top = 0.055 + 0.145 * s
            rz_bot = 0.048 + 0.115 * s
            z_off = 0.012 * s
        elif t <= 0.84:
            # Streamlined torso tapering smoothly into vertical-oval tail peduncle
            u = (t - 0.24) / 0.60
            arch = math.sin(min(1.0, 0.35 + u * 0.65) * math.pi)
            rx = max(0.022, 0.165 * (1.0 - 0.85 * math.pow(u, 1.35)))
            rz_top = max(0.036, 0.200 * (1.0 - 0.80 * math.pow(u, 1.32)) + 0.018 * arch)
            rz_bot = max(0.034, 0.163 * (1.0 - 0.78 * math.pow(u, 1.32)))
            z_off = 0.010 * (1.0 - u)
        else:
            # Broad horizontal tail flukes spanning left-right X!
            f = (t - 0.84) / 0.16  # 0..1
            fluke_span = 0.025 + 0.31 * math.sin(min(1.0, math.pow(f, 0.62)) * math.pi * 0.62)
            rx = fluke_span
            rz_top = 0.036 * (1.0 - 0.88 * math.pow(f, 0.7))
            rz_bot = rz_top
            z_off = 0.0

        row = []
        for j in range(radial):
            ang = (j / radial) * math.pi * 2.0
            sx = math.sin(ang)
            cz = math.cos(ang)
            x = sx * rx
            z = (cz * rz_top if cz >= 0 else cz * rz_bot) + z_off
            y_pos = y
            if t > 0.84:
                f = (t - 0.84) / 0.16
                # Sweep outer fluke tips backward & form central fluke notch
                edge_sweep = math.pow(abs(sx), 1.4) * 0.09 * f
                notch = (1.0 - math.pow(abs(sx), 1.2)) * 0.045 * f
                y_pos += edge_sweep - notch
            if i == 0:
                row.append(bm.verts.new((0.0, y_min, -0.025)))
                break
            row.append(bm.verts.new((x, y_pos, z)))
        ring_verts.append(row)

    apex = ring_verts[0][0]
    for j in range(radial):
        bm.faces.new((apex, ring_verts[1][(j + 1) % radial], ring_verts[1][j]))
    for i in range(1, rings):
        r0 = ring_verts[i]
        r1 = ring_verts[i + 1]
        for j in range(radial):
            jn = (j + 1) % radial
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    last_r = ring_verts[-1]
    for j in range(radial // 2):
        a, b = last_r[j], last_r[(j + 1) % radial]
        c, d = last_r[(radial - 1 - j) % radial], last_r[(radial - j) % radial]
        if len({a, b, c, d}) == 4:
            bm.faces.new((a, b, c, d))

    # Falcate swept dorsal fin (graceful curved arc)
    d_pts = [
        (0.0, -0.11, 0.175),
        (0.0, 0.01, 0.325),
        (0.0, 0.09, 0.390),
        (0.0, 0.17, 0.382),
        (0.0, 0.13, 0.265),
        (0.0, 0.22, 0.152),
    ]
    d_vs_l = [bm.verts.new((-0.011 if k in (0, 5) else -0.004, p[1], p[2])) for k, p in enumerate(d_pts)]
    d_vs_r = [bm.verts.new((0.011 if k in (0, 5) else 0.004, p[1], p[2])) for k, p in enumerate(d_pts)]
    for k in range(len(d_pts) - 1):
        bm.faces.new((d_vs_l[k], d_vs_l[k + 1], d_vs_r[k + 1], d_vs_r[k]))
    bm.faces.new(d_vs_l)
    bm.faces.new(list(reversed(d_vs_r)))

    # Swept pectoral flippers (broader, natural rounded trailing edge)
    for side in (-1.0, 1.0):
        p_base = bm.verts.new((side * 0.130, -0.45, -0.045))
        p_lead = bm.verts.new((side * 0.320, -0.27, -0.105))
        p_tip = bm.verts.new((side * 0.380, -0.14, -0.125))
        p_rear = bm.verts.new((side * 0.230, -0.16, -0.092))
        p_trail = bm.verts.new((side * 0.140, -0.24, -0.068))
        bm.faces.new((p_base, p_lead, p_tip, p_rear, p_trail) if side > 0 else (p_trail, p_rear, p_tip, p_lead, p_base))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    ensure_clean_uv_and_color(
        obj,
        uv_fn=lambda co: (
            (co.y - y_min) / length,
            0.5 - max(-0.48, min(0.48, co.z / 0.38)),
        ),
        color_fn=lambda co: (
            math.pow(max(0.0, (co.y - (y_min + length * 0.35)) / (length * 0.65)), 1.4),
            0.0,
            0.0,
            1.0,
        ),
    )
    return obj


def create_stingray(name: str) -> bpy.types.Object:
    """Flattened diamond-disc Bay of Bengal benthic stingray with elevated eye bumps & whip tail."""
    bm = bmesh.new()
    span_half = 0.36
    body_len = 0.68
    y_nose = -0.34
    nx, ny = 22, 24

    grid = []
    for iy in range(ny + 1):
        v_norm = iy / ny  # 0 nose -> 1 rear disc
        y = y_nose + v_norm * body_len
        # Rhomboid disc wing width curve
        wing_w = span_half * math.sin(math.pow(v_norm, 0.72) * math.pi)
        if v_norm > 0.90:
            wing_w = max(wing_w, 0.025)
        row = []
        for ix in range(nx + 1):
            u_norm = (ix / nx) * 2.0 - 1.0  # -1..+1
            x = u_norm * wing_w
            r_lat = abs(u_norm)
            spine_ridge = math.exp(-math.pow(r_lat / 0.24, 2.0)) * 0.042 * math.sin(v_norm * math.pi)
            eye_l = math.exp(-(math.pow((u_norm + 0.14) / 0.09, 2.0) + math.pow((v_norm - 0.26) / 0.07, 2.0))) * 0.020
            eye_r = math.exp(-(math.pow((u_norm - 0.14) / 0.09, 2.0) + math.pow((v_norm - 0.26) / 0.07, 2.0))) * 0.020
            wing_thick = (1.0 - math.pow(r_lat, 1.8)) * 0.014 * math.sin(v_norm * math.pi)
            z = spine_ridge + wing_thick + eye_l + eye_r
            v = bm.verts.new((x, y, z))
            row.append(v)
        grid.append(row)

    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]))

    # Slender whip tail extending from rear disc (y = +0.32 .. +0.76)
    tail_rings = 10
    tail_rad = 6
    t_rows = []
    for k in range(tail_rings + 1):
        u = k / tail_rings
        ty = 0.30 + u * 0.46
        tr = 0.016 * (1.0 - 0.88 * math.pow(u, 0.7))
        tz = 0.010 * (1.0 - u) + 0.008 * math.sin(u * math.pi)
        trow = []
        for j in range(tail_rad):
            a = (j / tail_rad) * math.pi * 2.0
            trow.append(bm.verts.new((math.sin(a) * tr, ty, math.cos(a) * tr + tz)))
        t_rows.append(trow)
    for k in range(tail_rings):
        for j in range(tail_rad):
            jn = (j + 1) % tail_rad
            bm.faces.new((t_rows[k][j], t_rows[k][jn], t_rows[k + 1][jn], t_rows[k + 1][j]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    ensure_clean_uv_and_color(
        obj,
        uv_fn=lambda co: (
            0.5 + max(-0.49, min(0.49, co.x / (span_half * 2.1))),
            0.5 - max(-0.49, min(0.49, co.y / 1.15)),
        ),
        color_fn=lambda co: (
            min(1.0, abs(co.x) / span_half),  # lateral wing margin wave weight
            max(0.0, min(1.0, (co.y - y_nose) / body_len)),
            max(0.0, min(1.0, (co.y - 0.30) / 0.46)) if co.y > 0.30 else 0.0,
            1.0,
        ),
    )
    return obj


def create_sand_crab(name: str) -> bpy.types.Object:
    """Small coastal sand/swimming crab with hexagonal shell, front pincers, and 8 jointed legs."""
    bm = bmesh.new()

    # Flattened hexagonal/oval carapace
    shell_rings = 5
    shell_segs = 12
    rx, ry, rz = 0.056, 0.044, 0.022
    s_rows = []
    for i in range(shell_rings + 1):
        t = i / shell_rings
        ang = t * math.pi * 0.55
        r_scale = math.sin(ang)
        z = math.cos(ang) * rz + 0.008
        row = []
        for j in range(shell_segs):
            a = (j / shell_segs) * math.pi * 2.0
            if i == 0:
                row.append(bm.verts.new((0.0, 0.0, rz + 0.008)))
                break
            row.append(bm.verts.new((math.sin(a) * rx * r_scale, math.cos(a) * ry * r_scale, z)))
        s_rows.append(row)

    apex = s_rows[0][0]
    for j in range(shell_segs):
        bm.faces.new((apex, s_rows[1][j], s_rows[1][(j + 1) % shell_segs]))
    for i in range(1, shell_rings):
        for j in range(shell_segs):
            jn = (j + 1) % shell_segs
            bm.faces.new((s_rows[i][j], s_rows[i + 1][j], s_rows[i + 1][jn], s_rows[i][jn]))

    def add_limb_tube(pts: list[tuple[float, float, float]], r0: float, r1: float):
        rings = []
        sides = 5
        for idx, p in enumerate(pts):
            u = idx / max(1, len(pts) - 1)
            r = r0 + (r1 - r0) * u
            ring = []
            for j in range(sides):
                a = (j / sides) * math.pi * 2.0
                ring.append(bm.verts.new((p[0] + math.cos(a) * r * 0.6, p[1] + math.cos(a) * r * 0.6, p[2] + math.sin(a) * r)))
            rings.append(ring)
        for idx in range(len(rings) - 1):
            for j in range(sides):
                jn = (j + 1) % sides
                bm.faces.new((rings[idx][j], rings[idx][jn], rings[idx + 1][jn], rings[idx + 1][j]))

    # 4 pairs of walking legs arching cleanly to sand at z=0
    for side in (-1.0, 1.0):
        for leg_idx, y_off in enumerate((-0.022, -0.005, 0.012, 0.028)):
            sweep = (leg_idx - 1.2) * 0.018
            pts = [
                (side * 0.048, y_off, 0.014),
                (side * 0.082, y_off + sweep * 0.6, 0.024),
                (side * 0.104, y_off + sweep * 1.3, 0.001),
            ]
            add_limb_tube(pts, 0.005, 0.0022)

        # Curved front pincer claw (-Y)
        add_limb_tube(
            [
                (side * 0.036, -0.034, 0.012),
                (side * 0.068, -0.060, 0.016),
                (side * 0.046, -0.078, 0.014),
            ],
            0.007,
            0.006,
        )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    ensure_clean_uv_and_color(
        obj,
        uv_fn=lambda co: (0.5 + co.x / 0.22, 0.5 - co.y / 0.18),
        color_fn=lambda co: (min(1.0, max(0.0, (abs(co.x) - 0.052) / 0.055)), 0.0, 0.0, 1.0),
    )
    return obj


def create_tiger_shrimp(name: str) -> bpy.types.Object:
    """Small curved Bay of Bengal prawn/shrimp with fanned tail, rostrum & twin antennae."""
    bm = bmesh.new()
    segs = 12
    rad = 6
    rows = []
    for i in range(segs + 1):
        t = i / segs  # 0 rostrum -> 1 tail fan
        y = -0.065 + t * 0.130
        arch_z = 0.018 * math.sin(t * math.pi * 0.85)
        if t < 0.18:
            r = 0.0015 + 0.0085 * (t / 0.18)
        elif t < 0.82:
            u = (t - 0.18) / 0.64
            r = 0.010 * (1.0 - 0.56 * u)
        else:
            f = (t - 0.82) / 0.18
            r = 0.0045 + 0.012 * f
        row = []
        for j in range(rad):
            a = (j / rad) * math.pi * 2.0
            rx = r * (1.6 if t >= 0.82 else 0.85)
            rz = r * (0.28 if t >= 0.82 else 1.0)
            row.append(bm.verts.new((math.sin(a) * rx, y, math.cos(a) * rz + arch_z)))
        rows.append(row)
    for i in range(segs):
        for j in range(rad):
            jn = (j + 1) % rad
            bm.faces.new((rows[i][j], rows[i][jn], rows[i + 1][jn], rows[i + 1][j]))

    # Swept curved antennae
    for side in (-1.0, 1.0):
        prev = None
        for k in range(6):
            u = k / 5
            cx = side * (0.006 + 0.036 * math.sin(u * 1.4))
            cy = -0.056 + u * 0.125
            cz = 0.012 + 0.020 * math.sin(u * 2.2)
            v0 = bm.verts.new((cx, cy, cz))
            v1 = bm.verts.new((cx + side * 0.0015, cy, cz + 0.0015))
            if prev:
                bm.faces.new((prev[0], prev[1], v1, v0))
            prev = (v0, v1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    ensure_clean_uv_and_color(
        obj,
        uv_fn=lambda co: ((co.y + 0.065) / 0.130, 0.5 - max(-0.45, min(0.45, co.z / 0.05))),
        color_fn=lambda co: (min(1.0, max(0.0, (co.y + 0.04) / 0.11)), 0.0, 0.0, 1.0),
    )
    return obj


def create_seabed_rock(name: str) -> bpy.types.Object:
    """Natural weathered seafloor stone for sandy bottom detail."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.18)
    for v in bm.verts:
        p = v.co
        n = math.sin(p.x * 9.1 + p.y * 5.7) * 0.16 + math.cos(p.z * 11.3 - p.x * 6.4) * 0.12
        v.co.x *= 1.35 + n
        v.co.y *= 1.05 - n * 0.6
        v.co.z = max(-0.02, v.co.z * 0.52 + 0.05)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    ensure_clean_uv_and_color(
        obj,
        uv_fn=lambda co: (0.5 + co.x * 2.0, 0.5 + co.y * 2.0),
        color_fn=lambda _co: (0.0, 0.0, 0.0, 1.0),
    )
    return obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Preserve existing approved CC0 meshes (CoastalFish, SeaTurtle, MantaRay)
    if os.path.exists(SRC_GLB):
        bpy.ops.import_scene.gltf(filepath=SRC_GLB)
        for obj in list(bpy.data.objects):
            if obj.type != "MESH" or obj.name not in EXISTING_NAMES:
                bpy.data.objects.remove(obj, do_unlink=True)
        for me in list(bpy.data.meshes):
            if me.users == 0:
                bpy.data.meshes.remove(me)

    # Build Bay of Bengal depth-stratified ecosystem meshes
    create_fusiform_fish(
        name="Sardine",
        length=0.16,
        half_w=0.011,
        half_h_dorsal=0.018,
        half_h_ventral=0.019,
        tail_fork_depth=0.12,
        tail_height=0.024,
        dorsal_cfg=(-0.018, 0.012, 0.018),
        pectoral_span=0.020,
        rings=16,
        radial=10,
        nose_sharpness=0.58,
    )

    create_fusiform_fish(
        name="IndianMackerel",
        length=0.33,
        half_w=0.028,
        half_h_dorsal=0.044,
        half_h_ventral=0.046,
        tail_fork_depth=0.15,
        tail_height=0.064,
        dorsal_cfg=(-0.032, 0.025, 0.044),
        second_dorsal=(0.045, 0.088, 0.024),
        pectoral_span=0.046,
        rings=20,
        radial=12,
        nose_sharpness=0.62,
    )

    create_moon_jellyfish("MoonJellyfish")
    create_dolphin("Dolphin")

    create_fusiform_fish(
        name="Barracuda",
        length=1.08,
        half_w=0.048,
        half_h_dorsal=0.068,
        half_h_ventral=0.068,
        tail_fork_depth=0.13,
        tail_height=0.115,
        dorsal_cfg=(0.02, 0.11, 0.072),
        second_dorsal=(0.24, 0.32, 0.062),
        pectoral_span=0.082,
        rings=22,
        radial=12,
        nose_sharpness=0.50,
    )

    create_stingray("Stingray")

    create_fusiform_fish(
        name="Lizardfish",
        length=0.29,
        half_w=0.030,
        half_h_dorsal=0.024,
        half_h_ventral=0.018,
        tail_fork_depth=0.09,
        tail_height=0.034,
        dorsal_cfg=(-0.025, 0.025, 0.030),
        pectoral_span=0.048,
        rings=18,
        radial=12,
        nose_sharpness=0.54,
        belly_roundness=0.72,
    )

    create_sand_crab("SandCrab")
    create_tiger_shrimp("TigerShrimp")
    create_seabed_rock("SeabedRock")

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_apply=True,
        export_attributes=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
    )

    print("Exported unified ecosystem GLB:", OUT_GLB)
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            print(f"  - {obj.name}: {len(obj.data.vertices)} verts, {len(obj.data.polygons)} polys")


if __name__ == "__main__":
    main()
