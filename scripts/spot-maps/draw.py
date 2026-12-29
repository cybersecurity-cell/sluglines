"""Draws public/spots/maps/<slug>.svg, one street map per pickup spot (D-140).

The old site used Google aerials with the lines drawn on them. Those are not ours
to publish, so these maps are drawn from open data instead: Overture Maps
Foundation, theme files from OpenStreetMap and others. The page credits both.

Run from the repository root:

    pip install pyarrow shapely
    node scripts/spot-maps/pins.mjs > /tmp/pins.json
    python scripts/spot-maps/draw.py fetch /tmp/overture
    python scripts/spot-maps/draw.py draw /tmp/overture /tmp/pins.json

`fetch` reads about 200 MB from Overture's public bucket. `draw` needs no network.
"""
import json
import math
import os
import re
import sys
from html import escape

RELEASE = '2026-12-16.0'
REGION = (-77.62, 38.10, -76.98, 38.97)
LAYERS = {
    'segment': ('transportation', ['geometry', 'subtype', 'class', 'names', 'routes', 'road_flags', 'subclass', 'bbox']),
    'building': ('buildings', ['geometry', 'names', 'bbox']),
    'land_use': ('base', ['geometry', 'class', 'names', 'bbox']),
    'water': ('base', ['geometry', 'class', 'names', 'bbox']),
    'infrastructure': ('base', ['geometry', 'class', 'names', 'bbox']),
}
W, H = 720, 540
OUT = 'public/spots/maps'
INK, GREEN = '#17202A', '#2E7D46'


def fetch(folder):
    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.fs as fs
    import pyarrow.parquet as pq

    os.makedirs(folder, exist_ok=True)
    options = {'anonymous': True, 'region': 'us-west-2'}
    if os.environ.get('HTTPS_PROXY'):
        options['proxy_options'] = os.environ['HTTPS_PROXY']
    if os.environ.get('SSL_CERT_FILE'):
        options['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
    bucket = fs.S3FileSystem(**options)
    x0, y0, x1, y1 = REGION
    inside = (
        (pc.field('bbox', 'xmin') < x1) & (pc.field('bbox', 'xmax') > x0)
        & (pc.field('bbox', 'ymin') < y1) & (pc.field('bbox', 'ymax') > y0)
    )
    for layer, (theme, columns) in LAYERS.items():
        path = f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={layer}/'
        table = ds.dataset(path, filesystem=bucket, format='parquet').to_table(filter=inside, columns=columns)
        pq.write_table(table, f'{folder}/{layer}.parquet')
        print(layer, table.num_rows)


def name_of(row):
    return ((row.get('names') or {}).get('primary') or '').strip()


# ---- drawing ---------------------------------------------------------------

ROAD_WIDTH_M = {
    'motorway': 13, 'trunk': 12, 'primary': 12, 'secondary': 11, 'tertiary': 9,
    'residential': 7.5, 'unclassified': 7.5, 'living_street': 6, 'service': 4.5, 'pedestrian': 5,
}
BIG_ROADS = {'motorway', 'trunk'}
GREEN_LAND = {'park', 'grass', 'garden', 'recreation_ground', 'nature_reserve', 'golf_course', 'cemetery', 'meadow', 'national_park', 'dog_park', 'pitch', 'playground', 'plaza'}
STATIONS = {'subway_station', 'railway_station', 'light_rail_station'}
SHORT = [
    (r'\bNorthwest\b', 'NW'), (r'\bSouthwest\b', 'SW'), (r'\bSoutheast\b', 'SE'), (r'\bNortheast\b', 'NE'),
    (r'\bStreet\b', 'St'), (r'\bAvenue\b', 'Ave'), (r'\bRoad\b', 'Rd'), (r'\bDrive\b', 'Dr'),
    (r'\bBoulevard\b', 'Blvd'), (r'\bParkway\b', 'Pkwy'), (r'\bHighway\b', 'Hwy'), (r'\bCircle\b', 'Cir'),
    (r'\bCourt\b', 'Ct'), (r'\bLane\b', 'Ln'), (r'\bPlace\b', 'Pl'), (r'^North\b', 'N'), (r'^South\b', 'S'),
    (r'\bMemorial\b', 'Mem.'),
]


def shorten(name):
    for pattern, short in SHORT:
        name = re.sub(pattern, short, name)
    return name


def draw(folder, pins_file):
    import pyarrow.compute as pc
    import pyarrow.parquet as pq
    import shapely
    from shapely import affinity, ops
    from shapely.geometry import LineString, Point, box

    layers = {name: pq.read_table(f'{folder}/{name}.parquet') for name in LAYERS}
    os.makedirs(OUT, exist_ok=True)

    for spot in json.load(open(pins_file)):
        pins = spot['pins']
        lat0 = (min(p['lat'] for p in pins) + max(p['lat'] for p in pins)) / 2
        lng0 = (min(p['lng'] for p in pins) + max(p['lng'] for p in pins)) / 2
        lat0, lng0 = spot.get('centre', (lat0, lng0))
        kx, ky = 111320 * math.cos(math.radians(lat0)), 110950
        spread = max(
            (max(p['lng'] for p in pins) - min(p['lng'] for p in pins)) * kx,
            (max(p['lat'] for p in pins) - min(p['lat'] for p in pins)) * ky * W / H,
        )
        metres = max(spot.get('metres', 420), spread * 1.5)  # width of the map on the ground
        scale = W / metres
        mx, my = metres / kx, metres * H / W / ky
        x0, x1, y0, y1 = lng0 - mx / 2, lng0 + mx / 2, lat0 - my / 2, lat0 + my / 2
        frame = box(-20, -20, W + 20, H + 20)

        def near(layer):
            bbox = layers[layer]['bbox']
            f = pc.struct_field
            keep = pc.and_(
                pc.and_(pc.less(f(bbox, 'xmin'), x1), pc.greater(f(bbox, 'xmax'), x0)),
                pc.and_(pc.less(f(bbox, 'ymin'), y1), pc.greater(f(bbox, 'ymax'), y0)),
            )
            for row in layers[layer].filter(keep).to_pylist():
                shape = shapely.from_wkb(row['geometry'])
                shape = affinity.affine_transform(shape, [kx * scale, 0, 0, -ky * scale, W / 2 - lng0 * kx * scale, H / 2 + lat0 * ky * scale])
                if shape.geom_type != 'Point':
                    if not shape.is_valid:
                        shape = shape.buffer(0)
                    shape = shape.intersection(frame).simplify(0.7)
                elif not frame.contains(shape):
                    continue
                if not shape.is_empty:
                    yield row, shape

        def path(shape):
            parts = getattr(shape, 'geoms', [shape])
            out = []
            for part in parts:
                if part.geom_type == 'Polygon':
                    rings = [part.exterior, *part.interiors]
                elif part.geom_type == 'LineString':
                    rings = [part]
                else:
                    continue
                for ring in rings:
                    pts = [f'{x:.0f} {y:.0f}' for x, y in ring.coords]
                    out.append('M' + 'L'.join(pts[:-1] if ring.is_ring else pts) + ('Z' if ring.is_ring else ''))
            return ''.join(out)

        def areas(shapes, fill, extra=''):
            d = ''.join(path(s) for s in shapes if s.geom_type in ('Polygon', 'MultiPolygon', 'GeometryCollection') and s.area > 6)
            return f'<path fill="{fill}"{extra} d="{d}"/>' if d else ''

        svg = [f'<rect width="{W}" height="{H}" fill="#F4F2EC"/>']
        svg.append(areas([s for r, s in near('land_use') if r['class'] in GREEN_LAND], '#DCE9D3'))
        svg.append(areas([s for r, s in near('water') if r['class'] != 'swimming_pool'], '#C5DDEA'))
        infra = list(near('infrastructure'))
        lots = [s for r, s in infra if r['class'] == 'parking']
        svg.append(areas(lots, '#E2E3E6', ' stroke="#C9CBD0" stroke-width="1"'))
        buildings = list(near('building'))
        svg.append(areas([s for _, s in buildings], '#D9CFC1', ' stroke="#C4B8A7" stroke-width="1"'))

        # Roads: a casing pass then a fill pass, small roads first.
        roads, paths_, rails = [], [], []
        for row, shape in near('segment'):
            lines = [g for g in getattr(shape, 'geoms', [shape]) if g.geom_type == 'LineString']
            if row['subtype'] == 'rail':
                rails += lines
            elif row['class'] in ('footway', 'steps', 'path', 'cycleway') and row['subtype'] == 'road':
                paths_ += lines
            elif row['class'] in ROAD_WIDTH_M:
                flags = {v for f in (row.get('road_flags') or []) for v in (f.get('values') or [])}
                if 'is_tunnel' in flags:
                    continue
                aisle = row.get('subclass') in ('parking_aisle', 'driveway')
                roads.append((row['class'], name_of(row), 'link' if row.get('subclass') == 'link' else 'aisle' if aisle else '', lines))
        order = list(ROAD_WIDTH_M)[::-1]
        roads.sort(key=lambda r: order.index(r[0]))

        def strokes(lines, colour, width, extra=''):
            d = ''.join(path(line) for line in lines)
            return f'<path fill="none" stroke="{colour}" stroke-width="{width:.1f}" stroke-linecap="round" stroke-linejoin="round"{extra} d="{d}"/>' if d else ''

        groups = {}
        for cls, _, kind, lines in roads:
            groups.setdefault((cls, kind), []).extend(lines)
        if metres < 700:
            svg.append(strokes(paths_, '#CDBFA9', 1.4, ' stroke-dasharray="3 4"'))
        svg.append(strokes(rails, '#8E949C', 3))
        svg.append(strokes(rails, '#F4F2EC', 1.4, ' stroke-dasharray="7 6"'))

        def width_of(cls, kind):
            ground = {'aisle': 3.2, 'link': 5.5}.get(kind) or ROAD_WIDTH_M[cls]
            return max(ground * scale, 2 if kind == 'aisle' else 3)

        for (cls, kind), lines in groups.items():
            if kind != 'aisle':
                svg.append(strokes(lines, '#BDB7AB', width_of(cls, kind) + 2.4))
        for (cls, kind), lines in groups.items():
            svg.append(strokes(lines, '#F6D88F' if cls in BIG_ROADS else '#FFFFFF', width_of(cls, kind)))

        taken = []  # boxes no label may cross

        def free(area):
            return all(not area.intersects(t) for t in taken) and box(4, 4, W - 4, H - 4).contains(area)

        numbered = len(pins) > 1
        dots = [((p['lng'] - lng0) * kx * scale + W / 2, H / 2 - (p['lat'] - lat0) * ky * scale) for p in pins]
        # Numbers must stay readable, so pins closer than their own size are pushed apart.
        placed = [list(d) for d in dots]
        for _ in range(200):
            for i in range(len(placed)):
                for j in range(i):
                    dx, dy = placed[i][0] - placed[j][0], placed[i][1] - placed[j][1]
                    gap = math.hypot(dx, dy) or 0.01
                    if gap < 46:
                        push = (46 - gap) / 2 + 0.1
                        ux, uy = dx / gap, dy / gap
                        placed[i][0] += ux * push; placed[i][1] += uy * push
                        placed[j][0] -= ux * push; placed[j][1] -= uy * push
        for x, y in placed:
            taken.append(Point(x, y).buffer(24) if numbered else box(x - 26, y - 62, x + 26, y + 8))
        taken.append(box(W - 58, 0, W, 66))
        taken.append(box(0, H - 48, 190, H))

        def text(x, y, words, size, colour, angle=0, weight=600, halo='#FFFFFF'):
            turn = f' transform="rotate({angle:.0f} {x:.0f} {y:.0f})"' if abs(angle) > 0.5 else ''
            return (f'<text x="{x:.0f}" y="{y:.0f}"{turn} font-size="{size}" font-weight="{weight}" fill="{colour}" stroke="{halo}" '
                    f'stroke-width="4" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" dominant-baseline="central">{escape(words)}</text>')

        labels = []
        by_name = {}
        for cls, name, _, lines in roads:
            if name:
                by_name.setdefault(name, (cls, []))[1].extend(lines)
        for name, (cls, lines) in sorted(by_name.items(), key=lambda i: -order.index(i[1][0])):
            words, size = shorten(name), 19 if cls != 'residential' else 17
            need = len(words) * size * 0.56 + 8
            merged = ops.linemerge(lines) if len(lines) > 1 else lines[0]
            done = False
            by_length = sorted(getattr(merged, 'geoms', [merged]), key=lambda l: -l.length)
            # Straight stretches first; a bend only where the road has nothing straighter.
            for bend, line in [(6, l) for l in by_length] + [(15, l) for l in by_length]:
                if line.length < need or done:
                    continue
                for k in (0.5, 0.35, 0.65, 0.2, 0.8, 0.12, 0.88):
                    mid = line.length * k
                    if mid < need / 2 or mid > line.length - need / 2:
                        continue
                    a, b, c = line.interpolate(mid - need / 2), line.interpolate(mid + need / 2), line.interpolate(mid)
                    if LineString([a, b]).distance(c) > bend:
                        continue
                    angle = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
                    angle = angle - 180 if angle > 90 else angle + 180 if angle < -90 else angle
                    area = affinity.rotate(box(c.x - need / 2, c.y - size * 0.6, c.x + need / 2, c.y + size * 0.6), angle, origin=(c.x, c.y))
                    if free(area):
                        taken.append(area)
                        labels.append(text(c.x, c.y, words, size, '#4A4F57', angle))
                        done = True
                        break

        icons = []
        seen = []
        for row, shape in infra:
            if row['class'] not in STATIONS:
                continue
            c = shape.centroid
            name = name_of(row)
            if not name or name in seen or not (30 < c.x < W - 30 and 30 < c.y < H - 30):
                continue
            seen.append(name)
            words = name if 'station' in name.lower() or 'center' in name.lower() else f'{name} station'
            area = box(c.x - len(words) * 4.9 - 6, c.y - 12, c.x + len(words) * 4.9 + 6, c.y + 42)
            if free(area):
                taken.append(area)
                icons.append(f'<circle cx="{c.x:.0f}" cy="{c.y:.0f}" r="12" fill="#1F4E79"/>' + text(c.x, c.y + 1, 'M' if 'subway' in row['class'] else 'T', 15, '#FFFFFF', weight=700, halo='none') + text(c.x, c.y + 28, words, 17, '#1F4E79'))
        for row, shape in infra:
            if row['class'] == 'bus_stop' and metres < 900:
                c = shape.centroid
                area = box(c.x - 9, c.y - 9, c.x + 9, c.y + 9)
                if free(area):
                    taken.append(area)
                    icons.append(f'<use href="#b" x="{c.x:.0f}" y="{c.y:.0f}"/>')
        for lot in sorted(lots, key=lambda s: -s.area)[:5]:
            if lot.area < 5000:
                continue
            c = lot.representative_point()
            for dx, dy in ((0, 0), (0, 60), (0, -60), (70, 0), (-70, 0)):
                area = box(c.x + dx - 13, c.y + dy - 13, c.x + dx + 13, c.y + dy + 13)
                if lot.contains(area.centroid) and free(area):
                    taken.append(area)
                    icons.append(f'<rect x="{c.x + dx - 11:.0f}" y="{c.y + dy - 11:.0f}" width="22" height="22" rx="4" fill="#6B7280"/>' + text(c.x + dx, c.y + dy + 1, 'P', 16, '#FFFFFF', weight=700, halo='none'))
                    break
        for row, shape in sorted(buildings, key=lambda b: -b[1].area):
            words = name_of(row)
            if not words or shape.area < 1400 or len(words) > 34:
                continue
            c = shape.representative_point()
            half = len(words) * 4.1 + 4
            area = box(c.x - half, c.y - 11, c.x + half, c.y + 11)
            if free(area):
                taken.append(area)
                labels.append(text(c.x, c.y, words, 15, '#6A5B45', weight=500, halo='#F4F2EC'))

        marks = []
        for i, ((x, y), (tx, ty)) in enumerate(zip(placed, dots)):
            if numbered:
                if math.hypot(x - tx, y - ty) > 6:
                    marks.append(f'<path d="M{x:.0f} {y:.0f}L{tx:.0f} {ty:.0f}" stroke="{GREEN}" stroke-width="3"/><circle cx="{tx:.0f}" cy="{ty:.0f}" r="5" fill="{GREEN}" stroke="#fff" stroke-width="1.5"/>')
        for i, ((x, y), (tx, ty)) in enumerate(zip(placed, dots)):
            if numbered:
                marks.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="20" fill="{GREEN}" stroke="#fff" stroke-width="3"/>' + text(x, y + 1, str(pins[i]['number']), 23, '#FFFFFF', weight=700, halo='none'))
            else:
                marks.append(f'<g transform="translate({tx:.0f} {ty:.0f})"><path d="M0 0C-7-14-23-22-23-38a23 23 0 0 1 46 0C23-22 7-14 0 0Z" fill="{GREEN}" stroke="#fff" stroke-width="3"/>'
                             '<path d="M-13-34h3l3-8h14l3 8h3v9h-4v3h-4v-3h-10v3h-4v-3h-4z" fill="#fff"/><path d="M-6-34l2-5h8l2 5z" fill="#2E7D46"/></g>')

        feet = next(f for f in (1000, 500, 200, 100) if f * 0.3048 * scale < 170)
        step = feet * 0.3048
        svg += labels + icons + marks
        svg.append(f'<g><rect x="8" y="{H - 40}" width="{step * scale + 20:.0f}" height="32" rx="4" fill="#fff" fill-opacity=".9"/><path d="M18 {H - 18}v5h{step * scale:.0f}v-5" fill="none" stroke="{INK}" stroke-width="2"/>'
                   f'<text x="{18 + step * scale / 2:.0f}" y="{H - 22}" font-size="15" font-weight="600" fill="{INK}" text-anchor="middle">{feet:,} ft</text></g>')
        svg.append(f'<g transform="translate({W - 32} 34)"><circle r="21" fill="#fff" fill-opacity=".9"/><path d="M0-16l7 14h-14z" fill="{INK}"/><text y="13" font-size="14" font-weight="700" fill="{INK}" text-anchor="middle">N</text></g>')
        bus = '<defs><g id="b"><rect x="-8" y="-8" width="16" height="16" rx="3" fill="#1D6FA5"/><path d="M-5-5h10v8h-10zM-4 5h2M2 5h2" fill="#fff" stroke="#fff" stroke-width="1.6"/><path d="M-3.5-3.5h7v3h-7z" fill="#1D6FA5"/></g></defs>'
        with open(f'{OUT}/{spot["slug"]}.svg', 'w') as out:
            out.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Outfit,Segoe UI,Helvetica,Arial,sans-serif">'
                      + bus + ''.join(svg) + '</svg>\n')
        print(spot['slug'], round(metres), os.path.getsize(f'{OUT}/{spot["slug"]}.svg') // 1024, 'KB')


if __name__ == '__main__':
    fetch(sys.argv[2]) if sys.argv[1] == 'fetch' else draw(sys.argv[2], sys.argv[3])
