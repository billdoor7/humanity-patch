// Line icons for the controls. Game objects use a separate 20-unit pixel grid.
const outlines = {
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
  list:'M8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M8 3h8v4H8zM8 12l1 1 2-2m3 1h2m-8 5h1m4 0h3',
  book:'M3 5q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1zM12 6v15M6 9h2m-2 4h2m8-4h2m-2 4h2',
  award:'M12 2l3 1 3 .5 1.5 3 1 3-1 3-2 2-2.5 2-3 .5-3-.5-2.5-2-2-2-1-3 1-3 1.5-3 3-.5z M6.5 15 5 22l5-2 2-3 2 3 5 2-1.5-7 M9 10l2 2 4-5',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M6 18 18 6',
  check:'M4 12l5 5L20 6',locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v3m0 14v3M2 12h3m14 0h3M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  help:'M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 0-1 1.5M12 17h.01',
  tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  clock:'M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M12 7v5l3 2',
  lock:'M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  copy:'M8 8h12v13H8zM16 5V3H4v13h1'
};
function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="'+outlines[name]+'"/></svg>';
}
const sprites = {
  face:[
    '....................','.......kkkkkk.......','.....kkkkkkkkkk.....','....kkkkkbnkkkkk....','...kkbbnnnnnnnnkk...','...kbbnnbbnnnbnnk...','...knnnnntnnntnnk...','...knnnttttntttnk...','...kkttttttttttkk...','..kktkkkktkkkkttkk..','..ktkwwnkknwwnkttk..','..ktkwwnktkwwnkttk..','...ktkkktttkkkttk...','....ktoottttootk....','.....ktttkktttk.....','......kkttttkk......','....kgggkkkkgggk....','...kggghgggghgggk...','..kgghgghhhhgghggk..','..kgghgggggggghggk..'
  ],
  bin:[
    '......kkkk......','.....kwwwwk.....','..kkkkkkkkkkkk..','.kwwwwwwwwwwwwk.','.kcccccccccccck.','..kkkkkkkkkkkk..','..kwwwwwwwwcck..','..kwkwwkwwkcck..','..kwkwwkwwkcck..','..kwkwwkwwkcck..','..kwkwwkwwkcck..','..kwkwwkwwkcck..','..kwwwwwwwwcck..','...kcccccccck...','....kkkkkkkk....'
  ],
  lamp:[
    '......kkkk......','....kkwwwwkk....','...kwwyyyyyyk...','..kwwyyyyyyyyk..','..kwyyyyyyyyyk..','..kwyyyyyyyyyk..','..kyyyoyyoyyok..','...kyyyooyyok...','....kyyooyok....','.....kooook.....','.....kkkkkk.....','.....kwwcck.....','.....kkkkkk.....','.....kwwcck.....','......kkkk......'
  ],
  leaf:[
    '.............kk.','..........kkkgk.','.......kkkhhhgk.','.....kkhhhhhggk.','....khhhhhhgggk.','...khhhhhgkgggk.','..khhhhhgkggggk.','..khhhhgkgggggk.','..khhhgkgggggk..','..khhgkggggggk..','..khgkggggggk...','...gkgggggkk....','...kkkkkkk......','..kk............','.kk.............'
  ],
  sign:[
    '......kkk.......','......kbk.......','..kkkkkkkkkkk...','..kwwwwwwwwwkk..','..kwcccccccccck.','..kcccccccccck..','..kkkkkkkkkkk...','......kbk.......','...kkkkkkkkkkk..','..kwwwwwwwwwwk..','.kyyyyyyyyyyyk..','..kooooooooooK..','...kkkkkkkkkkk..','......kbk.......','......kkk.......'
  ],
  cone:[
    '......kkkk......','......koon......','.....ktoork.....','.....ktoork.....','....kwwwwwck....','....kwwwwwck....','....ktoooork....','...ktoooooork...','...kwwwwwwwck...','..kwwwwwwwwwck..','..ktoooooooork..','..ktoooooooork..','.kkkkkkkkkkkkkk.','krrrrrrrrrrrrrrk','kkkkkkkkkkkkkkkk'
  ],
  sun:['.......yy.......','.......yy.......','..yy........yy..','...y..oooo..y...','....ooyyyyoo....','....oyyyyyyo....','...oyyyyyyyyo...','yy.oyyyyyyyyo.yy','yy.oyyyyyyyyo.yy','...oyyyyyyyyo...','....oyyyyyyo....','....ooyyyyoo....','...y..oooo..y...','..yy........yy..','.......yy.......','.......yy.......'],
  star:['.......kk.......','......kyyk......','......kyyk......','.....kyyyyk.....','kkkkkkyyyykkkkkk','kwwyyyyyyyyyyyyk','.kyyyyyyyyyyyok.','..kyyyyyyyyook..','...kyyyyyyyok...','...kyyyyyyyok...','..kyyyyoyyyyok..','..kyyokkyyyook..','.kyokk..kkyoook.','.kkk......kkkkk.'],
  water:['......kk......','.....kssk.....','.....kssk.....','....kssssk....','...kssssssk...','..ksssssssdk..','..kswsssssdk..','.kswwssssssdk.','.kswsssssssdk.','.kssssssssddk.','..kssssssddk..','...kddddddk...','....kkkkkk....'],
  flowers:['....kkkk....','...krrrrk...','.kkkrrrrkkk.','krrryyyyrrrk','krrryyyyrrrk','.kkkrrrrkkk.','...krrrrk...','....kkkk....','kk...kgk....','khkk.kgk.kk.','kghhkkgkkhk.','.kkggggggk..','...kkkkkk...'],
  cups:['..kkkkkkkkkk..','.kwwwwwwwwwwk.','.kkkkkkkkkkkk.','..krrroooork..','..krrrroorrk..','..krwwwwwcrk..','...kwwwwwck...','...kwwwwwck...','...krrrrokk...','...krrrrokk...','....kwwwck....','....kkkkkk....'],
  wrappers:['.kkk...kkk.kk.','.krkkkkrrkkok.','..krrrrrrook..','...krrrrrok...','..kyyyyyyyok..','..kyyywyyyok..','..kyywwwyyok..','..kyyywyyyok..','..kyyyyyyyok..','...krrrrrok...','..krrrrrrook..','.krkkrrrkkrok.','.kk..kkk..kkk.'],
  tick:['...........kk..','..........khhk.','.........khhgk.','........khhgk..','.......khhgk...','.kk...khhgk....','khhk.khhgk.....','khhhkhhgk......','.khhhhgk.......','..khhgk........','...kgk.........','....k..........']
};
function sprite(name) {
  const pix={k:'#202c41',K:'#202c41',n:'#354260',b:'#755046',t:'#ffbe8c',w:'#fffef0',c:'#a2c6d3',r:'#ff6160',o:'#ee8b32',y:'#ffe360',g:'#269a78',h:'#9ce968',s:'#80e6ff',d:'#4ca3ec'};
  const lines=sprites[name], w=lines[0].length;
  let shape='';
  lines.forEach((line,y)=>{ for(let i=0,j;i<line.length;i=j) {
    j=i+1; while(line[j]===line[i])j++;
    if(pix[line[i]]) shape+='<path fill="'+pix[line[i]]+'" d="M'+i+' '+y+'h'+(j-i)+'v1H'+i+'z"/>';
  }});
  return '<svg viewBox="0 0 '+w+' '+lines.length+'" aria-hidden="true" shape-rendering="crispEdges">'+shape+'</svg>';
}
