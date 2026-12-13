from pathlib import Path
import base64, copy, xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
NS='http://www.w3.org/2000/svg'
ET.register_namespace('',NS)
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page()
    for name in ['cardinal','fantasy']:
        source=ET.parse(f'pieces/{name}.svg').getroot()
        sprite=ET.Element(f'{{{NS}}}svg',width='40',height='40')
        for id in [c+k for c in 'wb' for k in 'rnbqkp']:
            svg=ET.Element(f'{{{NS}}}svg',width='512',height='512',viewBox='0 0 40 40')
            for d in source.findall(f'{{{NS}}}defs'): svg.append(copy.deepcopy(d))
            svg.append(copy.deepcopy(next(e for e in source.iter() if e.get('id')==id)))
            data=page.evaluate("""async svg => {
                const img=new Image();
                img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
                await img.decode();
                const c=document.createElement('canvas'); c.width=c.height=512;
                c.getContext('2d').drawImage(img,0,0,512,512);
                return c.toDataURL('image/png').split(',')[1];
            }""",ET.tostring(svg,encoding='unicode'))
            Path(f'pieces/png/{name}/{id}.png').write_bytes(base64.b64decode(data))
            g=ET.SubElement(sprite,f'{{{NS}}}g',id=id)
            ET.SubElement(g,f'{{{NS}}}image',width='40',height='40',href='data:image/png;base64,'+data)
        ET.ElementTree(sprite).write(f'pieces/png/{name}.svg',encoding='utf-8')
    browser.close()
