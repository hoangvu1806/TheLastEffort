from pathlib import Path
from bs4 import BeautifulSoup
import json
root=Path(__file__).parent
titles=[]
sections=[]
for phase,file in enumerate(['Phase-1-Wiki','Track-3-Wiki']):
    doc=BeautifulSoup((root.parent/'download_slides'/'downloads'/(file+'.html')).read_text(encoding='utf8'),'html.parser')
    for h in doc.select('article h2[id^="d"]'):
        day=int(h['id'][1:])
        assert day==len(titles)+1
        titles.append(h.get_text(strip=True).split(' · ')[1])
        nodes=[]
        for n in h.find_next_siblings():
            if n.name=='h2':break
            if 'outline' not in n.get('class',[]):nodes.append(str(n))
        article=BeautifulSoup(''.join(nodes),'html.parser')
        for a in article.select('a'):
            a.name='sup'
        for tag in article.find_all(True):
            assert tag.name in 'h3 h4 p strong em pre code li ol ul table tr th td thead tbody br div span sub sup b i blockquote details summary hr'.split(),tag.name
            tag.attrs={}
        print(day,len(article.text),len(article.select('h3')))
        sections.append([n.get_text(strip=True) for n in article.select('h3')])
        (root/'data/wiki'/f'{day}.html').write_text(str(article),encoding='utf8')
(root/'data/titles.json').write_text(json.dumps(titles,ensure_ascii=False,indent=2),encoding='utf8')
(root/'data/sections.json').write_text(json.dumps(sections,ensure_ascii=False,indent=2),encoding='utf8')
