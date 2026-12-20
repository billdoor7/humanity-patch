// MapLibre uses 512 px tiles. The rest of the UI uses conventional 256 px street-map zoom levels.
async function streetMap(el,point,zoom,onMove,onEnd,onPick,setMap){
  const raster=()=>{
    document.querySelector('#vectorCredit').hidden=true;
    el.replaceChildren();
    setMap(rasterMap(el,point,zoom,onMove,onEnd,onPick));
  };
  const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(new Error('Map timeout')),ms));
  if(new URLSearchParams(location.search).get('map')==='standard'){raster();return}
  let map,abandoned=false;
  function fail(){
    if(abandoned)return;
    abandoned=true;
    if(map){point=readCenter();zoom=map.getZoom()+1;map.remove()}
    raster();
  }
  function readCenter(){const c=map.getCenter();return {lat:c.lat,lon:c.lng}}
  try{
    const kit='https://unpkg.com/maplibre-gl@5.12.0/dist/maplibre-gl';
    const script=document.createElement('script');
    const lib=new Promise((ok,bad)=>{script.onload=ok;script.onerror=bad;script.src=kit+'.js';document.head.append(script)});
    const css=document.createElement('link');css.rel='stylesheet';css.href=kit+'.css';document.head.append(css);
    const styleRequest=fetch('https://tiles.openfreemap.org/styles/liberty',{credentials:'omit'}).then(r=>r.json());
    const [,style]=await Promise.race([Promise.all([lib,styleRequest]),timeout(7000)]);
    // Keep real street geometry, route numbers and labels. Recolor the city in the game's coastal palette.
    for(const layer of style.layers){
      const id=layer.id.toLowerCase(),src=layer['source-layer'];
      const p=layer.paint||(layer.paint={});
      if(layer.type==='background')p['background-color']='#f9eed1';
      if(layer.type==='fill'){
        if(src==='water')p['fill-color']='#68d3dc';
        else if(src==='building')p['fill-color']='#edb990';
        else if(/park|wood|forest|grass|garden|green|pitch|cemetery/.test(id))p['fill-color']='#a6da91';
        else if(/sand|beach/.test(id))p['fill-color']='#ffdb8c';
        else if(/residential|suburb/.test(id))p['fill-color']='#f8e9c9';
        else if(/industrial|commercial|retail/.test(id))p['fill-color']='#efcfba';
      }
      if(layer.type==='line'&&src==='transportation'&&!/rail|path|steps/.test(id)){
        if(/casing|outline/.test(id))p['line-color']='#c7ae91';
        else p['line-color']=/motorway|trunk|primary/.test(id)?'#ffc565':'#fffef6';
      }
      if(layer.type==='symbol'&&layer.layout?.['text-field']){
        p['text-halo-color']='#fffcf1';p['text-halo-width']=1.5;p['text-color']='#374859';
        if(src==='poi')layer.minzoom=Math.max(16,layer.minzoom||0);
      }
    }
    map=new maplibregl.Map({container:el,style,center:[point.lon,point.lat],zoom:zoom-1,
      attributionControl:false,minZoom:9.5,maxZoom:18,dragRotate:false,pitchWithRotate:false,
      touchPitch:false,maxPitch:0,renderWorldCopies:false,fadeDuration:0,refreshExpiredTiles:true});
    map.touchZoomRotate.disableRotation();
    const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
    const go=(p,z,instant=false)=>{
      const options={center:[p.lon,p.lat],zoom:clamp(z,10.5,19)-1};
      if(instant)map.jumpTo(options);
      else map.easeTo({...options,duration:335});
    };
    const controller={project:p=>map.project([p.lon,p.lat]),center:readCenter,zoom:()=>map.getZoom()+1,go,
      destroy:()=>map.remove()};
    setMap(controller);
    map.on('move',onMove);
    map.on('moveend',()=>{
      if(abandoned)return;
      const c=readCenter(),lat=clamp(c.lat,33.705,33.889),lon=clamp(c.lon,-118.259,-118.055);
      if(Math.abs(c.lat-lat)+Math.abs(c.lon-lon)>.000001)map.jumpTo({center:[lon,lat]});
      else onEnd();
    });
    map.on('resize',onEnd);
    map.on('click',e=>onPick({lat:e.lngLat.lat,lon:e.lngLat.lng}));
    map.on('webglcontextlost',fail);
    let ready=false;
    const finish=()=>{
      if(abandoned||ready)return;
      if(map.queryRenderedFeatures().some(f=>['transportation','water','landuse','building'].includes(f.sourceLayer))){
        ready=true;document.querySelector('#loadingMap').hidden=true;onEnd();
      }
    };
    map.on('idle',finish);
    map.on('load',finish);
    setTimeout(()=>{if(!abandoned&&!ready){finish();if(!ready)fail()}},12500);
  }catch{fail()}
}
