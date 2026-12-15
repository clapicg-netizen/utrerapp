from datetime import datetime, timedelta
from hashlib import sha256
from http.server import BaseHTTPRequestHandler
import json
import math
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import xlrd

ZONE = ZoneInfo("Europe/Madrid")
SHEET = "https://geoportalgasolineras.es/resources/files/preciosEESS_es.xls"
REST = "https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroMunicipio/6152"
FUELS = {"gasolina95": "Precio gasolina 95 E5", "diesel": "Precio gasóleo A",
         "gasolina98": "Precio gasolina 98 E5", "dieselPremium": "Precio gasóleo Premium",
         "glp": "Precio gases licuados del petróleo"}
last_good = None


def number(value):
    try:
        n = float(str(value).replace(",", "."))
        return n if math.isfinite(n) else None
    except (ValueError, TypeError):
        return None


def download(url, timeout):
    with urlopen(Request(url, headers={"User-Agent": "UtrerApp-Gasolineras/1.0"}), timeout=timeout) as response:
        payload = response.read(16 * 1024 * 1024 + 1)
    if len(payload) > 16 * 1024 * 1024:
        raise ValueError("Tamaño de fuente inesperado")
    return payload


def published(value):
    for fmt in ("%d/%m/%Y %H:%M", "%d/%m/%Y %H:%M:%S"):
        try:
            stamp = datetime.strptime(value.strip(), fmt).replace(tzinfo=ZONE)
        except ValueError:
            continue
        age = datetime.now(ZONE) - stamp
        if -timedelta(minutes=10) <= age <= timedelta(days=1):
            return stamp
    raise ValueError("Fecha oficial ausente o fuera de vigencia")


def station(row):
    loc = str(row["Localidad"]).strip()
    if (str(row["Provincia"]).upper().strip() != "SEVILLA"
            or str(row["Municipio"]).strip().upper() != "UTRERA"
            or "PALMAR DE TROYA" in loc.upper() or str(row["Tipo venta"]).strip() != "P"):
        return None
    prices = {fuel: number(row.get(column)) for fuel, column in FUELS.items()}
    prices = {fuel: n if n is not None and n > 0 else None for fuel, n in prices.items()}
    if not any(prices.values()):
        return None
    address = str(row["Dirección"]).strip()
    key = "|".join(str(row.get(k, "")) for k in ("Dirección", "Margen", "Longitud", "Latitud"))
    return {"id": str(row.get("IDEESS") or sha256(key.encode()).hexdigest()[:20]),
            "name": str(row["Rótulo"]).strip(), "address": address, "locality": loc,
            "hours": str(row.get("Horario", "")).strip(), "lat": number(row["Latitud"]),
            "lon": number(row["Longitud"]), "prices": prices}


def from_sheet():
    book = xlrd.open_workbook(file_contents=download(SHEET, 5), on_demand=True)
    try:
        sheet = book.sheet_by_index(0)
        prefix = [sheet.row_values(i) for i in range(min(16, sheet.nrows))]
        stamp = published(next(row[1] for row in prefix if row[0] == "Fecha:"))
        index = next(i for i, row in enumerate(prefix) if "Municipio" in row and "Dirección" in row)
        headers = prefix[index]
        province = headers.index("Provincia")
        municipality = headers.index("Municipio")
        stations = []
        for i in range(index + 1, sheet.nrows):
            if sheet.cell_value(i, province) == "SEVILLA" and sheet.cell_value(i, municipality) == "UTRERA":
                item = station(dict(zip(headers, sheet.row_values(i))))
                if item:
                    stations.append(item)
        return stamp, stations
    finally:
        book.release_resources()


def from_rest():
    data = json.loads(download(REST, 3).decode("utf-8-sig"))
    if data.get("ResultadoConsulta") != "OK":
        raise ValueError("Consulta REST incompleta")
    stamp = published(data["Fecha"])
    stations = []
    for row in data["ListaEESSPrecio"]:
        if str(row.get("IDMunicipio")) != "6152":
            continue
        fields = {"Tipo venta": row.get("Tipo Venta"), "Longitud": row.get("Longitud (WGS84)")}
        for source, target in zip(("Precio Gasolina 95 E5","Precio Gasoleo A","Precio Gasolina 98 E5","Precio Gasoleo Premium","Precio Gases licuados del petróleo"), FUELS.values()):
            fields[target] = row.get(source)
        item = station({**row, **fields})
        if item:
            stations.append(item)
    return stamp, stations


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        global last_good
        now = datetime.now(ZONE)
        if not last_good or now - last_good[0] >= timedelta(minutes=5):
            for source in (from_sheet, from_rest):
                try:
                    stamp, stations = source()
                    if not stations:
                        raise ValueError("Sin estaciones públicas válidas")
                    last_good = (now, stamp, stations)
                    break
                except Exception as error:
                    print("Gasolineras", source.__name__, type(error).__name__, flush=True)
        if last_good and now - last_good[1] < timedelta(days=1):
            result = {"success": True, "publishedAt": last_good[1].strftime("%d/%m/%Y %H:%M"),
                      "stations": last_good[2]}
            self.send_response(200)
            self.send_header("Cache-Control", "public, max-age=0, s-maxage=120")
        else:
            result = {"success": False, "error": "Sin datos oficiales recientes"}
            self.send_response(503)
            self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(result, ensure_ascii=False).encode("utf-8"))
