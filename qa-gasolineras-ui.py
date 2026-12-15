import json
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
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for profile in ['Desktop Chrome','Pixel 7']:
        ctx=browser.new_context(**pw.devices[profile],locale='es-ES')
        page=ctx.new_page()
        with page.expect_response(lambda r:'/api/gasolineras' in r.url,timeout=60000) as response:
            page.goto(SITE+'/?vista=gasolineras',wait_until='domcontentloaded',timeout=60000)
        data=response.value.json()
        assert response.value.status==200 and data['success'] and data['stations'],data
        assert data['publishedAt'][:16]==sheet.cell_value(0,1)[:16],(data['publishedAt'],sheet.cell_value(0,1))
        cols={'gasolina95':'Precio gasolina 95 E5','diesel':'Precio gasóleo A','gasolina98':'Precio gasolina 98 E5','dieselPremium':'Precio gasóleo Premium','glp':'Precio gases licuados del petróleo'}
        for station in data['stations']:
            ref=official[(station['name'],station['address'])]
            for k,c in cols.items():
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
