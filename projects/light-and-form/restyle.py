"""Restyle a claude.ai export of the Light & Form study to the site's look.

usage: python3 restyle.py "<export>.html" index.html
Re-run on every new export: it only changes the page chrome, not the viewer code.
"""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def rep(old, new):
    global s
    assert s.count(old) == 1, old[:60]
    s = s.replace(old, new)

# site fonts and stylesheet (the same ones the other project pages use)
rep('<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">',
    '<link rel="icon" href="../../assets/favicon.ico">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">\n<link href="../../css/main.css" rel="stylesheet">')

# palette: site tokens (bg-deep, bg-base, accent, mauve text) in place of the export's own colours
a = s.index(':root{\n  --bg:#eceef2'); b = s.index(':root{box-sizing')
s = s[:a] + """:root{
  --bg:#3F2855; --panel:#2B1B40; --text:#EDE3EC; --muted:#BAA2B7; --line:#5E2D6B;
  --input:#4A3263; --warm:#C24B86; --cool:#8676A0; --viewer:#241531; --chip:rgba(36,21,49,.72); --chipText:#EDE3EC;
  color-scheme:dark;
}
""" + s[b:]

# typography: site faces
s = s.replace('"Bricolage Grotesque"', '"Space Grotesk"').replace('"IBM Plex Sans"', '"Inter"')

# site navigation above the app, and the app fills the rest of the screen
rep('<body>\n<div class="app">',
"""<body>
<nav class="site-nav">
  <div class="wrap">
    <a class="brand" href="../../index.html">yaroslav<span class="dot">.</span>lab</a>
    <ul>
      <li><a href="../../index.html">Specimens</a></li>
      <li><a href="../../bio.html">Bio</a></li>
      <li><a href="../../gallery.html">Gallery</a></li>
      <li><a href="../../graph.html">Graph</a></li>
      <li><a href="https://corvie.ai" target="_blank" rel="noopener">Blog</a></li>
      <li><a href="https://github.com/YaroslavRy">GitHub</a></li>
    </ul>
  </div>
</nav>
<div class="app">""")
rep('@media (prefers-reduced-motion:reduce){*{transition:none!important}}\n</style>',
"""@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* site chrome: nav takes its height from the page, the viewer and panel fill the rest */
@media (min-width:860px){ .app{height:calc(100vh - 60px)} }
header h1{font-size:24px}
</style>""")

# Arcane-series defaults: gold key, violet fill, teal rim, violet ambient; painterly material
rep("preset:'rembrandt',lights:[],amb:.12,ambColor:ENV_AMB.room,", "preset:'painterly',lights:[],amb:.1,ambColor:'#2b1f4d',")
rep("material:'clay',color:MAT_COLORS.clay,", "material:'painterly',color:MAT_COLORS.painterly,")
rep("D('Warm key',2.4,'#ffb27a',55,25,{shadow:true,soft:1.5}),D('Magenta fill',.45,'#c04a9a',-70,-5),D('Teal rim',3,'#3fe0d0',-145,20)",
    "D('Gold key',2.4,'#ffc46b',55,25,{shadow:true,soft:1.5}),D('Violet fill',.45,'#7a4fd6',-70,-5),D('Teal rim',3,'#2fd6c8',-145,20)")

# compact control panel: smaller type, tighter rows
s = s.replace('</style>', """/* compact control panel */
body{font-size:12.5px}
.panel{padding:8px 10px 24px}
header h1{font-size:19px;margin:0 0 2px}
header p{font-size:12px;margin:0 0 6px}
details.sec{padding:2px 0}
details.sec>summary{font-size:14px;padding:5px 0}
details.sec>summary::after{font-size:16px}
details.grp{margin:4px 0;padding-left:8px}
details.grp>summary{font-size:12.5px;padding:3px 0}
.row{padding:3px 0}
.row label{font-size:12px}
.row output{font-size:11.5px}
input[type=range]{margin:3px 0 0;height:16px}
select{font-size:12px;padding:5px 6px}
.btns button{font:500 12px "Inter",system-ui,sans-serif;padding:5px}
.note{font-size:11.5px;margin:1px 0 4px}
.sub{font-size:11.5px;margin:6px 0 1px}
.pill{font-size:10px;padding:1px 6px}
.chip{font-size:11px;padding:6px 9px}
</style>""", 1)
open(dst, 'w', encoding='utf-8').write(s)
print('wrote', dst, len(s))
