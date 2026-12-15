import csv, io, re, json
import urllib.request
from datetime import datetime
import xlrd
from playwright.sync_api import sync_playwright,expect
SITE='https://www.utrerapp.com'
url='https://geoportalgasolineras.es/resources/files/preciosEESS_es.xls'
book=xlrd.open_workbook(file_contents=urllib.request.urlopen(url,timeout=25).read())
sheet=book.sheet_by_index(0)
headers=next(row for row in (sheet.row_values(i) for i in range(10)) if 'Municipio' in row)
official={}
for i in range(sheet.nrows):
    row=sheet.row_values(i)
    if row[headers.index('Provincia')]!='SEVILLA' or row[headers.index('Municipio')]!='UTRERA': continue
    rec=dict(zip(headers,row))
    if rec['Tipo venta']!='P' or 'PALMAR DE TROYA' in rec['Localidad'].upper(): continue
    official[(rec['Rótulo'].strip(),rec['Dirección'].strip())]=rec
raw=urllib.request.urlopen('https://preciosgasolina.es/datos/gasolineras-hoy.csv',timeout=25).read().decode('utf-8-sig')
mirror={str(r['id_ministerio']):r for r in csv.DictReader(l for l in raw.splitlines() if not l.startswith('#')) if r['municipio'].upper()=='UTRERA' and r['codigo_ine_provincia']=='41'}
mirror_cols={'gasolina95':'gasolina_95_eur_l','diesel':'gasoleo_a_eur_l','gasolina98':'gasolina_98_eur_l','dieselPremium':'gasoleo_premium_eur_l','glp':'glp_eur_l'}
from zoneinfo import ZoneInfo
dt=datetime.fromisoformat(re.search(r'Actualizado:\s*(\S+)',raw)[1]).astimezone(ZoneInfo('Europe/Madrid'))
def norm(s): return str(s).strip().upper()
official={(norm(n),norm(a)):r for (n,a),r in official.items()}
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for profile in ['Desktop Chrome','Pixel 7']:
        ctx=browser.new_context(**pw.devices[profile],locale='es-ES')
        page=ctx.new_page()
        with page.expect_response(lambda r:'/api/gasolineras' in r.url,timeout=60000) as response:
            page.goto(SITE+'/?vista=gasolineras',wait_until='domcontentloaded',timeout=60000)
        data=response.value.json()
        assert response.value.status==200 and data['success'] and data['stations'],data
        via_mirror=data.get('source')=='gasolina-hoy'
        if via_mirror:
            nums=list(map(int,re.findall(r'\d+',data['publishedAt'])))
            assert nums[:2]==[dt.day,dt.month] and nums[2]%100==dt.year%100 and nums[3:5]==[dt.hour,dt.minute],(nums,dt)
            assert {s['id'] for s in data['stations']}==set(mirror)
        print('FUENTE',data.get('source','MITECO'),data['publishedAt'],len(data['stations']),flush=True)
        cols={'gasolina95':'Precio gasolina 95 E5','diesel':'Precio gasóleo A','gasolina98':'Precio gasolina 98 E5','dieselPremium':'Precio gasóleo Premium','glp':'Precio gases licuados del petróleo'}
        for station in data['stations']:
            ref=mirror[str(station['id'])] if via_mirror else official[(norm(station['name']),norm(station['address']))]
            if via_mirror: assert station['address']==ref['direccion'] and station['name']==ref['rotulo']
            for k,c in cols.items():
                c=mirror_cols[k] if via_mirror else c
                expected=float(str(ref[c]).replace(',','.')) if ref[c] else None
                assert station['prices'][k]==expected,(station['name'],k,expected,station['prices'][k])
        for fuel,tab in [('gasolina95','Gasolina 95'),('diesel','Diésel A')]:
            page.get_by_role('button',name=tab,exact=True).click()
            ranked=sorted([s for s in data['stations'] if s['prices'][fuel]],key=lambda s:s['prices'][fuel])
            cards=page.locator('li.fuel-station')
            expect(cards).to_have_count(len(ranked))
            expect(cards.first).to_be_visible()
            assert cards.first.locator('strong').first.inner_text().replace(',','.') .startswith(format(ranked[0]['prices'][fuel],'.3f'))
            expect(page.locator('.fuel-summary')).to_contain_text(data['publishedAt'])
            print('QA',profile,tab,len(ranked),'estaciones',cards.first.inner_text().splitlines()[:5],data['publishedAt'],flush=True)
        page.get_by_role('button',name='Actualizar precios').click()
        expect(page.locator('.fuel-summary')).to_contain_text('estaciones',timeout=25000)
        page.screenshot(path='gasolineras-'+profile.replace(' ','-')+'.png')
        ctx.close()
    browser.close()
