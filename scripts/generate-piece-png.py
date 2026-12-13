from pathlib import Path
import copy, base64, xml.etree.ElementTree as ET
import cairosvg
NS='http://www.w3.org/2000/svg'
ET.register_namespace('',NS)
sets='staunty alpha anarchy cardinal cburnett chicago fantasy governor_bw livius signature merida'.split()
ids=[c+p for c in 'wb' for p in 'rnbqkp']
out=Path('pieces/png');out.mkdir(exist_ok=True)
for name in sets:
    source=ET.parse(f'pieces/{name}.svg').getroot()
    sprite=ET.Element(f'{{{NS}}}svg',width='40',height='40')
    for id in ids:
        piece=next(e for e in source.iter() if e.get('id')==id)
        svg=ET.Element(f'{{{NS}}}svg',width='512',height='512',viewBox=source.get('viewBox','0 0 40 40'))
        for d in source.findall(f'{{{NS}}}defs'): svg.append(copy.deepcopy(d))
        svg.append(copy.deepcopy(piece))
        png=cairosvg.svg2png(bytestring=ET.tostring(svg),output_width=512,output_height=512)
        folder=out/name;folder.mkdir(exist_ok=True)
        (folder/f'{id}.png').write_bytes(png)
        g=ET.SubElement(sprite,f'{{{NS}}}g',id=id)
        ET.SubElement(g,f'{{{NS}}}image',width='40',height='40',href='data:image/png;base64,'+base64.b64encode(png).decode())
    ET.ElementTree(sprite).write(out/f'{name}.svg',encoding='utf-8')
print('Generated 132 PNG pieces and 11 sprites')
