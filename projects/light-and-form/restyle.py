"""Restyle a claude.ai export of the Light & Form study to the site's look.

usage: python3 restyle.py "<export>.html" index.html
Re-run on every new export: it changes the page chrome, the Arcane defaults,
the colour wheel and the compact panel, and leaves the viewer code alone.
"""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def rep(old, new):
    global s
    assert s.count(old) == 1, old[:70]
    s = s.replace(old, new)

# site fonts and stylesheet (the same ones the other project pages use)
rep('<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">',
    '<link rel="icon" href="../../assets/favicon.ico">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">\n<link href="../../css/main.css" rel="stylesheet">')

# palette: site tokens in place of the export's own colours
a = s.index(':root{\n  --bg:#eceef2'); b = s.index(':root{box-sizing')
s = s[:a] + """:root{
  --bg:#3F2855; --panel:#2B1B40; --text:#EDE3EC; --muted:#BAA2B7; --line:#5E2D6B;
  --input:#4A3263; --warm:#C24B86; --cool:#8676A0; --viewer:#241531; --chip:rgba(36,21,49,.72); --chipText:#EDE3EC;
  color-scheme:dark;
}
""" + s[b:]

s = s.replace('"Bricolage Grotesque"', '"Space Grotesk"').replace('"IBM Plex Sans"', '"Inter"')

# site navigation above the app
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
@media (min-width:860px){ .app{height:calc(100vh - 60px)} }
</style>""")

# Arcane-series defaults: cyan key, green rim, violet fill and ambient; painterly material
rep("preset:'rembrandt',lights:[],amb:.12,ambColor:ENV_AMB.room,", "preset:'painterly',lights:[],amb:.1,ambColor:'#1f1a4f',")
rep("material:'clay',color:MAT_COLORS.clay,", "material:'painterly',color:MAT_COLORS.painterly,")
rep("D('Warm key',2.4,'#ffb27a',55,25,{shadow:true,soft:1.5}),D('Magenta fill',.45,'#c04a9a',-70,-5),D('Teal rim',3,'#3fe0d0',-145,20)",
    "D('Cyan key',2.4,'#5ef2e0',55,25,{shadow:true,soft:1.5}),D('Violet fill',.5,'#9060ff',-70,-5),D('Green rim',3,'#7dffa0',-145,20)")

# colour wheel: hue and saturation on the disc, brightness on a slider; default picker
WHEEL_JS = """/* colour wheel: hue and saturation on the disc, brightness on the slider */
document.body.dataset.picker='wheel';
function hsvToHex(h,s,v){const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1));};
  const c=x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0');return '#'+c(f(5))+c(f(3))+c(f(1));}
function hexToHsv(hex){const n=parseInt(String(hex).replace('#',''),16)||0,r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
  if(d){if(mx===r)h=60*(((g-b)/d)%6);else if(mx===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4);}
  if(h<0)h+=360;return [h,mx?d/mx:0,mx];}
function makeWheel(initHex,onPick){
  const el=document.createElement('div');el.className='wheel';
  el.innerHTML='<canvas width="128" height="128" aria-label="Colour wheel"></canvas><input type="range" min="0" max="1" step="0.01" aria-label="Brightness">';
  const cv=el.querySelector('canvas'),bri=el.querySelector('input'),g=cv.getContext('2d');
  let [h,s,v]=hexToHsv(initHex||'#ffffff');
  const draw=()=>{const img=g.createImageData(128,128);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){const dx=(x+.5-64)/62,dy=(y+.5-64)/62,r=Math.hypot(dx,dy),p=(y*128+x)*4;
      if(r>1){img.data[p+3]=0;continue;}
      let a=Math.atan2(dy,dx)*180/Math.PI;if(a<0)a+=360;
      const hex=hsvToHex(a,r,v);img.data[p]=parseInt(hex.slice(1,3),16);img.data[p+1]=parseInt(hex.slice(3,5),16);img.data[p+2]=parseInt(hex.slice(5,7),16);img.data[p+3]=255;}
    g.putImageData(img,0,0);
    const ang=h*Math.PI/180,rr=s*62;g.beginPath();g.arc(64+Math.cos(ang)*rr,64+Math.sin(ang)*rr,5,0,2*Math.PI);g.lineWidth=2;g.strokeStyle='#fff';g.stroke();};
  const emit=()=>{onPick(hsvToHex(h,s,v));draw();};
  const pick=e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*128,y=(e.clientY-b.top)/b.height*128;
    const dx=(x-64)/62,dy=(y-64)/62;let a=Math.atan2(dy,dx)*180/Math.PI;if(a<0)a+=360;h=a;s=Math.min(1,Math.hypot(dx,dy));emit();};
  let drag=false;
  cv.addEventListener('pointerdown',e=>{drag=true;cv.setPointerCapture(e.pointerId);pick(e);});
  cv.addEventListener('pointermove',e=>{if(drag)pick(e);});
  cv.addEventListener('pointerup',()=>{drag=false;});
  bri.addEventListener('input',()=>{v=parseFloat(bri.value);emit();});
  bri.value=v;draw();
  return {el,set(hex){[h,s,v]=hexToHsv(hex);bri.value=v;draw();}};
}
function setPicker(v){document.body.dataset.picker=v;
  document.querySelectorAll('.pk-wheel').forEach(b=>b.setAttribute('aria-pressed',String(v==='wheel')));
  document.querySelectorAll('.pk-swatch').forEach(b=>b.setAttribute('aria-pressed',String(v==='swatch')));}
"""
rep("const root=document.getElementById('controls');", WHEEL_JS + "const root=document.getElementById('controls');")

# colour rows: wheel and native swatch both built; the picker setting shows one of them
rep("""    }else if(c.t==='color'){
      r.innerHTML='<label><span>'+c.label+'</span><input type="color" aria-label="'+c.label+'"></label>';
      const i=r.querySelector('input');i.addEventListener('input',()=>{setK(c.k,i.value);onChange(c.k);});
      syncs.push(()=>{i.value=getK(c.k);});
    }else if(c.t==='buttons'){""",
"""    }else if(c.t==='color'){
      r.innerHTML='<div class="cpick"><label><span>'+c.label+'</span><input type="color" aria-label="'+c.label+'"></label><div class="cwheel"></div></div>';
      const i=r.querySelector('input');i.addEventListener('input',()=>{setK(c.k,i.value);onChange(c.k);});
      const wh=makeWheel(getK(c.k),hex=>{setK(c.k,hex);i.value=hex;onChange(c.k);});
      r.querySelector('.cwheel').appendChild(wh.el);
      syncs.push(()=>{i.value=getK(c.k);wh.set(getK(c.k));});
    }else if(c.t==='buttons'){""")

# picker toggle at the top of the Surface section
rep("{title:'Surface',open:false,items:[",
"""{title:'Surface',open:false,items:[{t:'buttons',btns:[['Colour wheel',()=>setPicker('wheel'),()=>document.body.dataset.picker==='wheel','pk-wheel'],['Swatch',()=>setPicker('swatch'),()=>document.body.dataset.picker==='swatch','pk-swatch']]},""")

# compact control panel and colour wheel styles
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
/* colour wheel (default) or native swatch */
body[data-picker="wheel"] .cpick input[type=color]{display:none}
body[data-picker="swatch"] .cwheel{display:none}
.cwheel{margin:4px 0 2px}
.wheel{display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.wheel canvas{width:120px;height:120px;display:block;cursor:crosshair;touch-action:none}
.wheel input{width:120px;margin:0;height:16px;accent-color:var(--cool)}
</style>""", 1)

# static female head (GNM export) replaces the Nefertiti scan when female-static.json exists
import os, json
STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'female-static.json')
if os.path.exists(STATIC):
    st = json.load(open(STATIC))
    LODS_OPEN = '<script type="application/json" id="lods">'
    a0 = s.index(LODS_OPEN) + len(LODS_OPEN); a1 = s.index('</script>', a0)
    raw = json.loads(s[a0:a1]); raw['female'] = [st]
    s = s[:a0] + json.dumps(raw, separators=(',', ':')) + s[a1:]
    rep("lods:RAW.female.map(decLOD),scale:.26,offset:[.15,-.12,-1.2],target:[0,6.2,.1],dist:13,pivot:[0,10.5,1],pw:[8.5,12.5],px:[3,4.5],reshape:false,",
        "lods:[0,1,2,3].map(()=>decLOD(RAW.female[0])),scale:1,offset:[0,-1.6,0],target:[0,2.6,0],dist:10,pivot:[0,1.2,0],pw:[-100,-99],px:[100,101],reshape:false,")
    rep("credit:'Female bust: 3D scan of a copy of the Nefertiti bust, digitised by Fraunhofer IGD (CultLab3D), licensed CC BY-NC for non-commercial use. Simplified.'",
        "credit:'Female head: GNM Head (Google, Apache 2.0), identity sampled from GNM with a neutral expression. Static export, one fixed mesh.'")

open(dst, 'w', encoding='utf-8').write(s)
print('wrote', dst, len(s))
