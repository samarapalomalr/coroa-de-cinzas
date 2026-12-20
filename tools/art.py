"""Pixel art do jogo, escrita como texto. Gera js/art.js e uma prévia em PNG.

Cada sprite é uma lista de linhas; cada letra é uma cor da paleta e "." é
transparente. As linhas são completadas com "." até a largura do sprite.
"""
import json, sys
from pathlib import Path

PAL = {
 "k": "#1b1526", "w": "#f6f1e7", "s": "#f2c79a", "S": "#cf9466", "e": "#2b2235",
 "h": "#c4572d", "H": "#86331b", "b": "#3f6ccc", "B": "#273f85", "l": "#8b5a32", "L": "#5a3a1e",
 "y": "#f0c044", "Y": "#b07d1d", "g": "#aab3bf", "G": "#68707d", "r": "#d63c3c", "R": "#7d2028",
 "m": "#62c46d", "M": "#2f8a4a", "n": "#b2efb9", "p": "#7a55ad", "P": "#47326f",
 "o": "#84b23e", "O": "#4f7a22", "t": "#2f6b3a", "T": "#1d4527", "u": "#4b9a4a", "c": "#e1d6bd", "C": "#9c8f76",
 "v": "#9fd8ff", "V": "#5aa6dd", "x": "#3a3550", "X": "#24203a", "z": "#5e5878", "f": "#ff9a2e", "F": "#ffe07a",
}

def S(rows, w=16):
    out = []
    for r in rows:
        r = r.rstrip()
        if len(r) > w:
            sys.exit(f"linha maior que {w}: {r!r}")
        out.append(r.ljust(w, "."))
    while len(out) < w:
        out.append("." * w)
    return out

ART = {}

# ---------------------------------------------------------------- herói (Aria)
hero_down = [
"",
".....kkkkkk",
"....khhhhhhk",
"...khhhhhhhhk",
"...khhsssshhk",
"...khsesseshk",
"....kssssssk",
".....kSSSSk",
"....kbbyybbk",
"...kbbbbbbbbk",
"...ksbbbbbbsk",
"...kkbbllbbkk",
"....kbbbbbbk",
"....kBBkkBBk",
"....kLLk.kLLk",
"....kkk...kkk",
]
hero_down2 = hero_down[:13] + ["....kBBk.kBBk", "...kLLk...kLLk", "...kkk.....kkk"]
hero_up = hero_down[:4] + [
"...khhhhhhhhk",
"...khhhhhhhhk",
"....khhhhhhk",
".....kHHHHk",
"....kbbbbbbk",
"...kbbbbbbbbk",
"...ksbbbbbbsk",
"...kkbbllbbkk",
"....kbbbbbbk",
"....kBBkkBBk",
"....kLLk.kLLk",
"....kkk...kkk"]
hero_up2 = hero_up[:13] + hero_down2[13:]
hero_side = [
"",
"......kkkkk",
".....khhhhhk",
"....khhhhhhhk",
"....khhhhsssk",
"....khhhssesk",
"....khhhssssk",
".....khkSSSk",
".....kbbbbbk",
"....kbbbbbbbk",
"....kbbbbsbbk",
"....kbllllbbk",
".....kbbbbbk",
".....kBBkBBk",
".....kLLkLLk",
".....kkk.kkk",
]
hero_side2 = hero_side[:13] + ["....kBBk.kBBk", "....kLLk..kLLk", "....kkk...kkk"]
for k, v in dict(hero_down=hero_down, hero_down2=hero_down2, hero_up=hero_up, hero_up2=hero_up2,
                 hero_side=hero_side, hero_side2=hero_side2).items():
    ART[k] = S(v)

# ---------------------------------------------------------------- inimigos
ART["slime"] = S([
"", "", "", "",
"......kkkk",
"....kkmmmmkk",
"...kmnnmmmmmk",
"..kmnmmmmmmmmk",
"..kmmkwmmkwmmk",
".kmmmkkmmkkmmmk",
".kmmmmmmmmmmmmk",
".kMmmmmmmmmmmMk",
"..kMMMMMMMMMMk",
"...kkkkkkkkkk",
])
ART["bat"] = S([
"", "", "",
".k............k",
".kk....kk....kk",
".kpk..kppk..kpk",
".kppkkprrpkkppk",
".kpppppppppppppk",
"..kPpppwwpppPk",
"...kPPpppppPk",
"....kkPPPPPk",
"......kkkk",
])
ART["goblin"] = S([
"",
"......kkkk",
".kk..koooook.kk",
".kok.koooooookok",
"..kokooyooyookk",
"...kooookkooook",
"....kooowwook",
".....kOooooOk",
"....kllkOOkllk",
"...kollllllllok",
"...kokllllllkok",
"...kk.kLLLLk.kk",
"......kllllk",
".....kOk..kOk",
".....kOk..kOk",
"....kkk....kkk",
])
ART["skeleton"] = S([
"",
".....kkkkkk",
"....kwwwwwwk",
"...kwwwwwwwwk",
"...kwkkwwkkwk",
"...kwkrwwkrwk",
"....kwwkkwwk",
".....kwkwkwk",
"......kkkkk",
"....kwkwwwkwk",
"...kw.kwwwk.wk",
"...kw.kwkwk.wk",
"......kwwwk",
".....kwk.kwk",
".....kwk.kwk",
"....kkk...kkk",
])
ART["ghost"] = S([
"",
"......kkkk",
"....kkvvvvkk",
"...kvvvvvvvvk",
"..kvvvvvvvvvvk",
"..kvvkkvvkkvvk",
"..kvvkekvkekvk",
"..kvvvvvvvvvvk",
"..kvvvvkkvvvvk",
"..kvvvvkkvvvvk",
"..kVvvvvvvvvVk",
"..kVVvvvvvvVVk",
"..kVVVVvvVVVVk",
"..kVkkVVkkVVVk",
"..kk..kk..kkk",
])
# lobo (chefe da floresta) 24x16
ART["wolf"] = S([
"",
"",
"..kk",
"..kPk",
"..kPPkk",
".kPPPPPkkkkkkkkkkk",
"kPrPPPPPPPPPPPPPPPkk",
"kPPPPPPPPPPPPPPPPPPPk.kk",
".kwPkPPPPPPPPPPPPPPPPkPk",
"..kwkPPPPPPPPPPPPPPPPPk",
"...k.kPPPPPPPPPPPPPPPk",
".....kPPkkPPk..kPPkPPk",
".....kPPk.kPk..kPk.kPk",
".....kPk..kPk..kPk.kPk",
".....kkk..kkk..kkk.kkk",
], 24)
# rei lich (chefe final) 24x24
ART["lich"] = S([
"",
"......y.....y.....y",
"......yy...yyy...yy",
"......yyyyyyyyyyyyy",
"......kkkkkkkkkkkkk",
".....kwwwwwwwwwwwwwk",
".....kwwkkkwwwkkkwwk",
".....kwwkrkwwwkrkwwk",
".....kwwkkkwwwkkkwwk",
"......kwwwwwkwwwwwk",
".......kwkwkwkwkwk",
"....kkkkpppppppppkkkk",
"...kpppppppypppppppppk",
"..kppPpppppypppppppPppk",
"..kpPPppppPyPppppppPPpk",
".kwkPPppppPPPppppppPPkwk",
".kwkPPPpppPPPpppppPPPkwk",
"..k.kPPPppPPPppppPPPk.k",
"....kPPPPPPPPPPPPPPPk",
"....kPPPPPPPPPPPPPPPk",
"...kPPPPPPPPPPPPPPPPPk",
"...kPPkPPPkPPPPkPPPkPk",
"...kkk.kkk.kkkk.kkk.kk",
], 24)

# ---------------------------------------------------------------- NPCs (mesma base, outras cores)
ART["npc"] = ART["hero_down"]
ART["elder_beard"] = S([
"", "", "", "", "", "", "",
"....kwwwwwwk",
".....kwwwwk",
"......kwwk",
])

# ---------------------------------------------------------------- objetos e peças do cenário
ART["tree"] = S([
"......kkkk",
"....kktuttkk",
"...kttuuutttk",
"..kttuuttttttk",
"..ktuutttttTtk",
".kttuttttttTTtk",
".ktttttttttTTtk",
".kttTttttttTTtk",
"..kTTttttTTTTk",
"..kkTTTTTTTTkk",
"....kkkkkkkk",
"......klLk",
"......klLk",
"......klLk",
".....kllLLk",
"......kkkk",
])
ART["chest"] = S([
"", "", "", "",
"...kkkkkkkkkk",
"..klllllllllLk",
"..klYYYYYYYYLk",
"..kkkkkyykkkkk",
"..klllkyykllLk",
"..klllkkkklllk",
"..klllllllllLk",
"..kYYYYYYYYYYk",
"..kkkkkkkkkkkk",
])
ART["chest_open"] = S([
"", "",
"...kkkkkkkkkk",
"..kLLLLLLLLLLk",
"..kXXXXXXXXXXk",
"..kXXyyXXyXXXk",
"..kkkkkkkkkkkk",
"..klllllllllLk",
"..klllllllllLk",
"..klllllllllLk",
"..klllllllllLk",
"..kYYYYYYYYYYk",
"..kkkkkkkkkkkk",
])
ART["sign"] = S([
"", "",
"..kkkkkkkkkkkk",
"..kllllllllllk",
"..klkkllkkkllk",
"..kllllllllllk",
"..klkkkkllkklk",
"..kllllllllllk",
"..kkkkkllkkkkk",
"......klLk",
"......klLk",
"......klLk",
"......klLk",
".....kkkkkk",
])
ART["torch"] = S([
"",
".......F",
"......FfF",
".....FfffF",
".....ffFff",
"......fff",
".....kkkkk",
".....kYyYk",
"......klk",
"......klk",
"......kLk",
"......kkk",
])
ART["crystal"] = S([
"",
".......kk",
"......kvVk",
".....kvwvVk",
"....kvwvvvVk",
"....kvvvvvVk",
"...kvwvvvvvVk",
"...kvvvvvvvVk",
"....kvvvvvVk",
"....kVvvvVVk",
".....kVvVVk",
"......kVVk",
".......kk",
])
ART["well"] = S([
"..kkkkkkkkkkkk",
"..kllllllllllk",
"..kLkkkkkkkkLk",
"...kl......lk",
"...kl......lk",
"..kkkkkkkkkkkk",
".kgggggggggggGk",
".kgGkgGgkgGgkGk",
".kGGGGGGGGGGGGk",
".kgvVvvVvvVvvgk",
".kgVVVVVVVVVVgk",
".kgggggggggggGk",
".kGkgGgkGgkgGGk",
"..kkkkkkkkkkkk",
])

out = {"palette": PAL, "sprites": ART}
Path("js/art.js").write_text("// gerado por tools/art.py: pixel art do jogo\nexport const ART = " + json.dumps(out, separators=(",", ":")) + ";\n")

# prévia
if "--preview" in sys.argv:
    from PIL import Image
    names = list(ART)
    cell = 26 * 6
    im = Image.new("RGB", (cell * 6, cell * ((len(names) + 5) // 6)), "#3b4a3b")
    for i, n in enumerate(names):
        rows = ART[n]; w = len(rows[0])
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch == "." : continue
                col = PAL[ch]
                c = tuple(int(col[j:j+2], 16) for j in (1, 3, 5))
                for dy in range(5):
                    for dx in range(5):
                        im.putpixel(((i % 6) * cell + 4 + x * 5 + dx, (i // 6) * cell + 4 + y * 5 + dy), c)
    im.save("/tmp/art_preview.png")
    print("prévia em /tmp/art_preview.png", len(names), "sprites")
