"""Mapas do jogo em texto. Confere larguras e gera js/mapdata.js.

Legenda: . grama  , flores  : caminho  ~ água  = ponte  T árvore  # muro de pedra
R telhado  H parede de casa  D porta  F cerca  W poço  r pedra  f chão da cripta
X parede da cripta  i tocha  G portão da cripta  s placa  C baú  E entrada da cripta
"""
import json, sys
from pathlib import Path

MAPS = {}
MAPS["vila"] = [
"##############################",
"#TTTT,......TTT......,,TTTTTT#",
"#T.RRRRR....:.....RRRRR.....T#",
"#..HHDHH....:.....HHDHH.....T#",
"#,...:......:.......:.......T#",
"#....::::::::::::::::.......T#",
"#TT.........:.........,......:",
"#...........:..W.....::::::::.",
"#..RRRRR....:...........,....:",
"#..HHDHH....:.s...RRRRR.....T#",
"#.....:.....:.....HHDHH.....T#",
"#,,...::::::::::::::.:......T#",
"#FFFF.......:.....,,,.......T#",
"#..C........:...............T#",
"#TTTTTTTTTTTTTTTTTTTTTTTTTTTT#",
"##############################",
]
MAPS["floresta"] = [
"TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
"TTTTTTTTTTTTTTTTTTTTTTTTTTTTT##E##TTTTTT",
"TT....TTT......TTTTT.....,TTT#rf.r#TTTTT",
"TT.,....T..,.....TT.......TTT..:..TTTTTT",
"T.....r........,......T.......::..T..TTT",
"T..TT.....TT..........TT......:.....,.TT",
"T..TT..,..TT.....s.....T..TT..:........T",
":::::::::::.........:::::::::::...TT...T",
"T.....T...::::::::::::...T....r.....T..T",
"T.,.......TT.........~=~~~.........TT..T",
"TT....r...T....~~~~~~~=~~~~~~~.........T",
"TT~~~~~~~~~~~~~~~~~~~~=~~~~~~~~~~~~~~~TT",
"T~~~~~~~~~~~~~~~~~~~~~=~~~~~~~~~~~~~~~~T",
"T..........~~~~~~.....:.~~~~~~......,..T",
"T.,..TT..........,....:........TT......T",
"T....TT.....r.........:...,....TT..C...T",
"TT...........TTT......:..........r.....T",
"T......,.....TTT......:.......TTT......T",
"T..TT.................::::::::::.......T",
"T..TT....C..,....T...........,.....TT..T",
"TT.......TT......T...TTT.......T...TT..T",
"TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
]
MAPS["cripta"] = [
"XXXXXXXXXXXXXXXXXXXXXXXXXXXX",
"XXXXXXXXXXXiXXXXiXXXXXXXXXXX",
"XXXXXXXXXXXfffffffXXXXXXXXXX",
"XXXXXXXXXXXfffffffXXXXXXXXXX",
"XXXXXXXXXXXfffffffXXXXXXXXXX",
"XXXXXXXXXXXXXXfXXXXXXXXXXXXX",
"XiXXXXXXiXXXXXfXXXXXiXXXXXiX",
"XffffffffffffffffffffffffffX",
"XfXXXXXXXXfXXXXXXXfXXXXXXXfX",
"XfXXXXXXXXfXXXXXXXfXXXXXXXfX",
"XfffffffXXfXXffffffffXXffffX",
"XXXXXXXfXXfXXfXXXXXXfXXfXXXX",
"XCffffffXXfffffXXXXXfffffffX",
"XXXXXXXXXXXXXXfXXXXXXXXXXXCX",
"XiXXXXXXXXXXXXfXXXXXXXXXXXXX",
"XXXXXXXXXXXXXXfXXXXXXXXXXXXX",
"XXXXXXXXXXXXXXfXXXXXXXXXXXXX",
"XXXXXXXXXXXXXXfXXXXXXXXXXXXX",
"XXXXXXXXXXXXXXGXXXXXXXXXXXXX",
"XXXXXXXXXXXXXXXXXXXXXXXXXXXX",
]
ok = True
for k, rows in MAPS.items():
    ws = {len(r) for r in rows}
    if len(ws) != 1:
        ok = False
        for i, r in enumerate(rows):
            if len(r) != len(rows[0]):
                print(k, "linha", i, len(r), "≠", len(rows[0]), repr(r))
    print(k, "→", len(rows[0]), "x", len(rows))
if not ok:
    sys.exit(1)
Path("js/mapdata.js").write_text("// gerado por tools/maps.py\nexport const TILEMAPS = " + json.dumps(MAPS) + ";\n")
