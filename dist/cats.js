// Two tiny field companions, drawn on a shared 48 × 24 pixel grid.
(() => {
  const ink = '#23303e';
  const palette = {
    '#': ink, w: '#fffef4', s: '#d6e2e7', g: '#a4b6c4', p: '#ffad9f',
    k: '#474553', d: '#343746', o: '#eb8840', a: '#ffc575', n: '#df7065',
    r: '#f75556', t: '#23b6a2', y: '#ffd452', b: '#121d2c'
  };
  const faces = [
    [
      '.##...........##.',
      '.#w#.........#g#.',
      '.#pw#.......#gg#.',
      '.#ppw#######gpp#.',
      '.#ppwwwwwgggggp#.',
      '.#wwwwwwwwggggw#.',
      '#wwwwwwwwwwggwww#',
      '#wwwwwwwwwwwwwww#',
      '#wwwwwwwwwwwwwww#',
      '#wwwwwwwwwwwwwww#',
      '#wppww#wnw#wwppw#',
      '.#swwww#w#wwwws#.',
      '..#sswwwwwwwss#..',
      '...###########...'
    ],
    [
      '.##...........##.',
      '.#o#.........#k#.',
      '.#pa#.......#kk#.',
      '.#ppo#######kpp#.',
      '.#pooookkkkkoop#.',
      '.#ooaaookkkkook#.',
      '#koaaaookkkkkkkk#',
      '#kkoaaookkkkkkkk#',
      '#kkkooowwkkkkkoo#',
      '#kkkkowwwwkkkooo#',
      '#oppkw#wnw#wkppk#',
      '.#oowww#w#wwwwk#.',
      '..#kswwwwwwwsk#..',
      '...###########...'
    ]
  ];
  const bodies = [
    [
      '....#rrryrrr#....',
      '...#srrryrrrs#...',
      '...#wwwsyswww#...',
      '..#gwwwwwwwwws#..',
      '..#gswswwwswws#..',
      '..#gsw#www#wgs#..',
      '..#ssw#sws#wgs#..',
      '..#ss#ww#ww#ss#..',
      '...##www#www##...',
      '....#########....'
    ],
    [
      '....#tttyttt#....',
      '...#ktttyttto#...',
      '...#kkwsyswoo#...',
      '..#oookwwwaook#..',
      '..#okkowwwokkd#..',
      '..#kkk#www#kkd#..',
      '..#dkd#sws#kod#..',
      '..#dd#ww#ww#dd#..',
      '...##www#www##...',
      '....#########....'
    ]
  ];
  const heart = ['.r.r.', 'rwrrr', 'rrrrr', '.rrr.', '..r..'];
  const mounted = new WeakMap();

  window.makeCats = function makeCats(canvas) {
    if (mounted.has(canvas)) return mounted.get(canvas);
    const ctx = canvas.getContext('2d');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Supersample whole pixels so the pair stays sharp even at fractional CSS scales.
    canvas.width = 240;
    canvas.height = 120;
    ctx.scale(5, 5);
    const start = performance.now();
    let reaction = -Infinity;
    let timer;

    function paint(key, x, y, size = 1) {
      ctx.fillStyle = palette[key];
      ctx.fillRect(x, y, size, size);
    }
    function sprite(rows, x, y) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] !== '.') paint(row[i], x + i, y + j);
        }
      });
    }
    function tail(cat, frame) {
      const bend = [0, 1, 2, 1, 0, -1, -1, 0][frame % 8];
      const path = [[7, 20], [6, 20], [5, 20], [4, 20], [3, 19], [2, 18],
                    [2, 17], [2, 16], [2, 15], [2 + Math.sign(bend), 14], [2 + bend, 13]];
      const coat = cat ? 'kkkookkkkoo' : 'wwgsswwggww';
      const xs = path.map(([x]) => cat ? 47 - x : x);
      path.forEach(([, y], i) => paint('#', xs[i] - 1, y - 1, 3));
      path.forEach(([, y], i) => paint(coat[i], xs[i], y));
    }
    function draw(now) {
      const still = motion.matches;
      const elapsed = still ? 0 : now - start;
      ctx.clearRect(0, 0, 48, 24);
      for (let cat = 0; cat < 2; cat++) {
        const age = now - reaction - (still ? 0 : cat * 100);
        const happy = age >= 0 && age < 1400;
        const blink = (elapsed + (cat ? 1620 : 400)) % (cat ? 3900 : 3080) < 130;
        const x = cat ? 26 : 5;
        const y = happy && !still && age % 640 < 250 ? 0 : 1;
        tail(cat, Math.floor(elapsed / (cat ? 270 : 210)) + cat * 3);
        sprite(bodies[cat], x, 14);
        sprite(faces[cat], x, y);
        for (const eye of [x + 4, x + 11]) {
          if (happy) sprite(['.b.', 'b.b'], eye === x + 4 ? eye - 1 : eye, y + 7);
          else if (blink) sprite(['bb'], eye, y + 8);
          else paint('b', eye, y + 7, 2);
        }
        if (happy) sprite(heart, cat ? 43 : 0, still ? 2 : 6 - Math.floor(age / 225));
      }
    }
    function tick() {
      const now = performance.now();
      draw(now);
      if (motion.matches && now - reaction > 1500) return;
      timer = setTimeout(() => {
        if (canvas.isConnected) tick();
        else mounted.delete(canvas);
      }, motion.matches ? 1501 : 100);
    }
    function celebrate() {
      clearTimeout(timer);
      reaction = performance.now();
      tick();
    }
    mounted.set(canvas, celebrate);
    tick();
    return celebrate;
  };
})();
