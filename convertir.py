import os, re, json, zipfile
import xml.etree.ElementTree as ET

carpeta = "word_blocks"
lineas = []

for archivo in sorted(os.listdir(carpeta)):
    ruta = os.path.join(carpeta, archivo)
    if archivo.endswith(".docx"):
        with zipfile.ZipFile(ruta) as z:
            xml = ET.fromstring(z.read("word/document.xml"))
            for p in xml.iter():
                if p.tag.endswith("}p"):
                    texto = "".join(t.text for t in p.iter() if t.tag.endswith("}t") and t.text)
                    if texto.strip():
                        lineas.append(texto.strip())

print("Total líneas leídas:", len(lineas))
print("Muestra primeras 5 líneas:", lineas[:5])
secretos, actual = [], None
for l in lineas:
    l_limpia = l.replace("**", "").strip()
    m = re.match(r"^(?:Curiosidad|Secreto|#)?\s*(\d{1,4})[\.\-\:\)]\s*(.+)$", l_limpia, re.IGNORECASE)
    if m and 1 <= int(m.group(1)) <= 1000:
        if actual:
            secretos.append(actual)
        num = int(m.group(1))
        actual = {"id": num, "block": ((num - 1) // 100) + 1, "title": m.group(2).strip(), "body": ""}
    elif actual and not l_limpia.upper().startswith(("BLOQUE ", "CAPÍTULO ", "1.000 ", "CURIOSIDADES ")):
        actual["body"] = (actual["body"] + "\n" + l_limpia).strip()
if actual:
    secretos.append(actual)

secretos.sort(key=lambda x: x["id"])
with open("data.js", "r", encoding="utf-8") as f:
    contenido_actual = f.read()

parte_diccionario = contenido_actual[contenido_actual.index("const DICTIONARY ="):]
parte_bloques = contenido_actual[:contenido_actual.index("const SECRETS =")]

with open("data.js", "w", encoding="utf-8") as f:
    f.write(parte_bloques + "const SECRETS = " + json.dumps(secretos, ensure_ascii=False, indent=2) + ";\n\n" + parte_diccionario)

print(f"Listo: {len(secretos)} secretos cargados en data.js")
