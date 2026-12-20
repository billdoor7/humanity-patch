// Shared by the map and the dependency-free Node tests.
(() => {
  'use strict';

  // IDs are permanent save keys, independent of a mission's position on the map.
  const paths = ['fix', 'follow', 'fix', 'report', 'fix', 'follow',
                 'fix', 'report', 'fix', 'follow', 'fix', 'report'];
  const isId = id => Number.isInteger(id) && id >= 0 && id < paths.length;
  const fresh = () => ({ week: 1, xp: 0, statuses: paths.map(() => 'new'), releases: [] });

  // Each status has a single lifetime XP value. Reopening a mission, shipping
  // a release, or advancing a week cannot award the same action twice.
  function points(id, status) {
    if (status === 'new') return 0;
    if (status === 'found') return 5;
    if (paths[id] === 'fix') return status === 'done' ? 20 : NaN;
    const tracked = paths[id] === 'report' ? 15 : 5;
    if (status === 'waiting' || status === 'ready') return tracked;
    return status === 'done' ? tracked + 20 : NaN;
  }

  function valid(state) {
    if (!state || typeof state !== 'object' || Array.isArray(state)) return false;
    const { week, xp, statuses, releases } = state;
    if (!Number.isInteger(week) || week < 1 || !Array.isArray(statuses) ||
        statuses.length !== paths.length || !Array.isArray(releases) ||
        releases.length >= paths.length) return false;
    let total = 0, advanced = 0;
    for (let id = 0; id < paths.length; id++) {
      total += points(id, statuses[id]);
      if (paths[id] !== 'fix' && ['ready', 'done'].includes(statuses[id])) advanced++;
    }
    // Any invalid status contributes NaN, which never equals the saved XP.
    if (total !== xp || week > advanced + 1 || (week === 1 && advanced)) return false;

    const shipped = new Set();
    let lastWeek = 1;
    for (const [i, release] of releases.entries()) {
      if (!release || typeof release !== 'object' || Array.isArray(release) ||
          !Number.isInteger(release.week) || release.week < lastWeek || release.week > week ||
          release.version !== 'v0.' + (i + 1) || !Array.isArray(release.ids) ||
          release.ids.length < (i ? 1 : 2) || release.ids.length > paths.length) return false;
      for (const id of release.ids) {
        if (!isId(id) || statuses[id] !== 'done' || shipped.has(id) ||
            (release.week === 1 && paths[id] !== 'fix')) return false;
        shipped.add(id);
      }
      lastWeek = release.week;
    }
    return true;
  }

  function stats({ xp, statuses, releases, week }) {
    const count = (status, path) => statuses.filter((s, id) =>
      s === status && (!path || paths[id] === path)).length;
    const tracked = path => ['waiting', 'ready', 'done'].reduce((n, s) => n + count(s, path), 0);
    const discovered = paths.length - count('new');
    const fixed = count('done', 'fix'), done = count('done'), verified = done - fixed;
    const followed = tracked('follow'), reported = tracked('report');
    const shipped = new Set(releases.flatMap(r => r.ids));
    const unshipped = statuses.flatMap((s, id) => s === 'done' && !shipped.has(id) ? [id] : []);
    const level = 1 + Math.floor(xp / 50);
    const badge = (name, detail, earned) => ({ name, detail, earned });
    return {
      level, into: xp % 50, title: level >= 5 ? 'Neighborhood Intern' : 'Concerned Citizen',
      discovered, fixed, followed, reported, waiting: count('waiting'), ready: count('ready'),
      verified, done, unshipped, canShip: done >= 2 && unshipped.length > 0,
      patches: [
        badge('Coastal Guardian', 'Make a hotfix and verify a repair.', fixed > 0 && verified > 0),
        badge('Civic Scout', 'Discover all 12 missions.', discovered === paths.length),
        badge('Release Captain', 'Ship all 12 fixes in your patch notes.', shipped.size === paths.length)
      ],
      achievements: [
        badge('Sharp Eyes', 'Discover your first bug.', discovered > 0),
        badge('Quick Fix', 'Complete a hotfix.', fixed > 0),
        badge('On the Case', 'Follow an existing ticket.', followed > 0),
        badge('Bug Reporter', 'File a simulated report.', reported > 0),
        badge('Time Traveler', 'Advance the demo by a week.', week > 1),
        badge('Double Check', 'Verify your first repair.', verified > 0),
        badge('Ship It', 'Ship a Long Beach release.', releases.length > 0),
        badge('Halfway Home', 'Resolve six missions.', done >= 6),
        badge('Local Talent', 'Reach level 5.', level >= 5),
        badge('Clean Sweep', 'Resolve all 12 missions.', done === paths.length)
      ]
    };
  }

  function apply(state, id, action) {
    if (!valid(state)) return false;
    const { statuses, releases } = state;
    if (id === null && action === 'advance') {
      if (!statuses.includes('waiting')) return false;
      statuses.forEach((s, i) => { if (s === 'waiting') statuses[i] = 'ready'; });
      state.week++;
      return true;
    }
    if (id === null && action === 'ship') {
      const { canShip, unshipped } = stats(state);
      if (!canShip) return false;
      releases.push({ week: state.week, ids: unshipped, version: 'v0.' + (releases.length + 1) });
      return true;
    }
    if (!isId(id)) return false;
    const before = statuses[id];
    let after;
    if (before === 'new' && action === 'discover') after = 'found';
    else if (before === 'found' && action === paths[id]) after = action === 'fix' ? 'done' : 'waiting';
    else if (before === 'ready' && action === 'verify') after = 'done';
    else return false;
    statuses[id] = after;
    state.xp += points(id, after) - points(id, before);
    return true;
  }

  globalThis.Game = Object.freeze({ fresh, apply, stats, valid });
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.Game;
})();
