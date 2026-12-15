"""Build the standalone parkour edition with no external downloads."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
game = root / 'game'


def read(name):
    return (game / name).read_text(encoding='utf8')


def build():
    body, exports = read('three.module.min.js').rsplit('export{', 1)
    names = [x.split(' as ') for x in exports.split('}')[0].split(',')]
    library = '/*' + read('LICENSE') + '*/\nconst THREE=(()=>{' + body + 'return {' + ','.join(
        x[-1] + ':' + x[0] for x in names) + '}})();'
    # Keep the campus, train and animation rig. Omit the touring runtime and vehicle packs.
    modules = """base grit surface atlas places park habitat town forest-quarter world districts
        scenery lamps interiors festival foyers tram rail station-life campus waterfront sights
        heritage bridge-walk west-architecture east-architecture grounding stream optics
        cars motion portrait/data portrait/view people actors coach conductor living""".split()
    parts = [read(name + '.js') for name in modules]
    # Build both articulated cabs, without the original train driving controls.
    parts[-2] = parts[-2].split(' const frontZ=', 1)[0] + '})();'
    rig, _ = parts[-1].split('// Bake the commuter body shell', 1)
    parts[-1] = rig.replace('  h.pose(0,0,false,cycling)', '  people.fit(h,id,color,cycling,batch);h.pose(0,0,false,cycling)') + '})();'
    scene = '\n'.join(parts + [read(name + '.js') for name in ('course', 'rush-world', 'parkour')])
    scene = scene.replace('/*GAIT_CURVES*/', read('motion/curves.json'))
    scene = scene.replace('/*GRIT*/', json.dumps(base64.b64encode((game / 'grit.ktx2').read_bytes()).decode()))
    html = read('parkour.html').replace('/*THREE*/', library).replace('/*SCENE*/', scene)
    (root / 'Play.html').write_text(html, encoding='utf8')
    target = game / 'dist'
    target.mkdir(exist_ok=True)
    (target / 'index.html').write_text(html, encoding='utf8')
    print('OK Play.html')


if __name__ == '__main__':
    build()
