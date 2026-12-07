/* Curated Lucent people — a small set of community profiles that ship with the app.
   They make the Shared feed feel lived-in: real Pinterest banners and avatars, a few wearable
   decorations, written reviews, and the wallpapers each person posted. */
(function () {
  'use strict';
  const L = window.L;
  const SITE = 'https://downloadlucent.vercel.app';
  const still = (n) => `${SITE}/walls/stills/${n}.webp`;
  const thumb = (n) => `${SITE}/walls/thumbs/${n}.webp`;
  const post = (user, n, title) => ({ key: `community:local:${user}-${n}`, title, still: n });

  const LIST = [
    {
      username: 'n4rph', name: 'narp', banner: 'n4rph-banner.jpg', avatar: 'n4rph.jpg',
      bio: 'editing loops at 3am · dark rooms, city lights', joined: 'Oct 2024', location: 'Melbourne',
      accessories: ['animalfrog'], badges: ['night', 'creator'],
      posts: [post('n4rph', 'game-elden', 'Lands Between'), post('n4rph', 'milky-way', 'Milky Way'), post('n4rph', 'nuvole-night', 'Nuvole')],
      reviews: [
        { by: 'vexert', stars: 5, text: 'The Elden loop is unreal on an ultrawide. No stutter, no tearing.' },
        { by: 'slumped', stars: 5, text: 'Nuvole is the calmest thing on my desktop. Exactly what I wanted.' },
        { by: 'lookt', stars: 4, text: 'Milky Way looks amazing. Would love a taller crop for a second monitor.' }
      ]
    },
    {
      username: 'vexert', name: 'vex', banner: 'vexert-banner.jpg', avatar: 'vexert.jpg',
      bio: 'frames, cars, cold mornings', joined: 'Jan 2025', location: 'Sydney',
      accessories: ['animalcatwings'], badges: ['gamer', 'verified'],
      posts: [post('vexert', 'game-forza', 'Sakura Drift'), post('vexert', 'game-gta5', 'Los Santos'), post('vexert', 'game-halo', 'Spartan')],
      reviews: [
        { by: 'sub2codax', stars: 5, text: 'Sakura Drift is the best Forza wallpaper on here, easily.' },
        { by: 'n4rph', stars: 5, text: 'Spartan hits different at 4K. The audio visualiser pairing is perfect.' },
        { by: 'ikigai', stars: 4, text: 'Los Santos is clean. A night version would be an instant save.' }
      ]
    },
    {
      username: 'lookt', name: 'look', banner: 'lookt-banner.jpg', avatar: 'lookt.jpg',
      bio: 'just looking', joined: 'Mar 2025', location: '',
      accessories: [], badges: ['og'],
      posts: [post('lookt', 'marina-bay', 'Marina Bay'), post('lookt', 'great-wave', 'Great Wave'), post('lookt', 'pier-sunset', 'Pier')],
      reviews: [
        { by: 'ikigai', stars: 5, text: 'The Great Wave one is timeless. It has been my wallpaper for weeks.' },
        { by: 'slumped', stars: 4, text: 'Pier sunset is so warm. Slightly soft on 5K but still lovely.' },
        { by: 'vexert', stars: 5, text: 'Marina Bay at night is ridiculous. More city stuff please.' }
      ]
    },
    {
      username: 'sub2codax', name: 'codax', banner: 'sub2codax-banner.jpg', avatar: 'sub2codax.jpg',
      bio: 'sub2codax on yt · gameplay clips and blocky sunsets', joined: 'Nov 2024', location: 'Brisbane',
      accessories: ['animalfox'], badges: ['creator', 'gamer'],
      posts: [post('sub2codax', 'game-mc', 'Blocklight'), post('sub2codax', 'game-forza6', 'Horizon'), post('sub2codax', 'game-spider', 'Miles')],
      reviews: [
        { by: 'n4rph', stars: 5, text: 'Blocklight plus the island widget is such a good combo.' },
        { by: 'lookt', stars: 4, text: 'Horizon is gorgeous. The compression on the thumb is a little rough.' },
        { by: 'vexert', stars: 5, text: 'Miles one goes hard. Instant save.' }
      ]
    },
    {
      username: 'slumped', name: 'slumped', banner: 'slumped-banner.jpg', avatar: 'slumped.jpg',
      bio: 'sleep is a setting', joined: 'Feb 2025', location: '',
      accessories: ['animalbat'], badges: ['night'],
      posts: [post('slumped', 'pastel-sky', 'Pastel Sky'), post('slumped', 'glass-chip', 'Glass Chip'), post('slumped', 'safe-landing', 'Safe Landing')],
      reviews: [
        { by: 'ikigai', stars: 5, text: 'Pastel Sky is the softest thing. Perfect for a slow morning.' },
        { by: 'n4rph', stars: 4, text: 'Glass Chip is clean and minimal. Would take a darker variant too.' },
        { by: 'sub2codax', stars: 5, text: 'Safe Landing is such a vibe. Keep posting.' }
      ]
    },
    {
      username: 'ikigai', name: 'ikigai', banner: 'ikigai-banner.jpg', avatar: 'ikigai.jpg',
      bio: 'a reason to wake up · colour, waves, quiet', joined: 'Dec 2024', location: 'Perth',
      accessories: ['animalcrown'], badges: ['artist', 'premium'],
      posts: [post('ikigai', 'rainbow-ribbons', 'Ribbons'), post('ikigai', 'scarlet-tree', 'Scarlet Tree'), post('ikigai', 'game-rdr2', 'Redemption')],
      reviews: [
        { by: 'lookt', stars: 5, text: 'Ribbons is pure colour. It makes the dock look incredible.' },
        { by: 'vexert', stars: 5, text: 'Scarlet Tree is a masterpiece. The depth is unreal.' },
        { by: 'slumped', stars: 4, text: 'Redemption is great. Would love it without the logo in the corner.' }
      ]
    }
  ];

  const BY = Object.fromEntries(LIST.map((p) => [p.username, p]));
  const AVATAR = (u) => `assets/people/${u}.jpg`;
  const BANNER = (u) => `assets/people/${u}-banner.jpg`;

  function itemFor(p, post) {
    return {
      key: post.key, source: 'community', type: 'image', title: post.title,
      thumb: thumb(post.still), preview: still(post.still), full: still(post.still),
      author: `@${p.username}`, license: 'Shared on Lucent',
      sourceUrl: `${SITE}/u/${p.username}`, communityId: post.key, person: p.username, likes: 240 + (post.title.length * 37) % 900
    };
  }

  function postsFor(username) {
    const p = BY[username]; if (!p) return [];
    return p.posts.map((x) => itemFor(p, x));
  }

  // Merge our people into the Shared feed without hiding real uploads.
  // Two of the posts stay anonymous: not every upload needs a name attached.
  const ANON = [
    ['game-gta', 'Vice'], ['game-pubg', 'Drop'], ['game-mchive', 'Hive'], ['game-mctaiga', 'Taiga']
  ].map(([n, title], i) => ({
    key: `community:local:anon-${n}`, source: 'community', type: 'image', title,
    thumb: thumb(n), preview: still(n), full: still(n), author: 'Anonymous',
    license: 'Shared on Lucent', sourceUrl: `${SITE}/explore`, communityId: `local:anon-${n}`,
    likes: 80 + i * 61
  }));

  function feedItems() {
    const out = [];
    for (const p of LIST) for (const post of p.posts) out.push(itemFor(p, post));
    return out.concat(ANON);
  }

  function stars(n) { const k = Math.max(0, Math.min(5, Math.round(n))); return '★★★★★'.slice(0, k) + '☆☆☆☆☆'.slice(0, 5 - k); }

  function open(username) {
    const p = BY[username];
    if (!p) { if (L.toast) L.toast('That profile lives on the website'); return; }
    const posts = postsFor(username);
    const rating = p.reviews.length ? p.reviews.reduce((a, r) => a + r.stars, 0) / p.reviews.length : 0;
    const m = L.modal(`<div class="fp">
      <div class="pf-card fp-card">
        <div class="banner" style="background-image:url('${BANNER(p.username)}')"></div>
        <div class="av" style="background-image:url('${AVATAR(p.username)}')"></div>
        <div class="nm">${L.esc(p.name)}</div>
        <div class="un">@${L.esc(p.username)}${p.location ? ` · ${L.esc(p.location)}` : ''}</div>
        <div class="fp-badges">${p.badges.map((b) => `<span class="tag">${b === 'verified' ? '✓ Verified' : b === 'creator' ? 'Creator' : b === 'gamer' ? 'Gamer' : b === 'artist' ? 'Artist' : b === 'night' ? 'Night owl' : b === 'premium' ? 'Premium' : 'OG'}</span>`).join('')}</div>
        <div class="bio">${L.esc(p.bio)}</div>
        <div class="pstats"><span>Joined ${L.esc(p.joined)}</span><span>${posts.length} wallpapers</span><span>${stars(rating)} ${rating.toFixed(1)}</span></div>
      </div>
      <div class="fp-cols">
        <section class="fp-sec">
          <h4>Reviews <span class="muted">${p.reviews.length}</span></h4>
          <div class="fp-reviews">${p.reviews.map((r) => { const who = BY[r.by]; return `<div class="fp-review"><div class="fp-rv-top"><button class="fp-rv-name" data-fp="${L.esc(r.by)}">${L.esc((who && who.name) || r.by)}</button><span class="fp-stars">${stars(r.stars)}</span></div><p>${L.esc(r.text)}</p></div>`; }).join('')}</div>
        </section>
        <section class="fp-sec">
          <h4>Wallpapers <span class="muted">${posts.length}</span></h4>
          <div class="fp-posts">${posts.map((it) => `<button class="fp-post" data-fp-key="${L.esc(it.key)}"><i style="background-image:url('${L.esc(it.thumb)}')"></i><b>${L.esc(it.title)}</b></button>`).join('')}</div>
        </section>
      </div>
    </div>`, { size: 'lg' });

    if (window.LucentAccessories) requestAnimationFrame(() => {
      try { window.LucentAccessories.apply(m.el.querySelector('.fp-card'), m.el.querySelector('.fp-card .av'), p.accessories, { seed: 3, nameEl: m.el.querySelector('.fp-card .nm') }); } catch {}
    });
    if (L.modal) {
      m.el.querySelectorAll('[data-fp]').forEach((b) => b.onclick = () => { m.close(); setTimeout(() => open(b.dataset.fp), 120); });
      m.el.querySelectorAll('[data-fp-key]').forEach((b) => b.onclick = async () => {
        const it = feedItems().find((x) => x.key === b.dataset.fpKey); if (!it) return;
        b.disabled = true;
        try {
          await L.api('sources:downloadApply', it, L.selectedDisplay || 'all');
          L.toast(`“${it.title}” by @${p.username} is now your wallpaper`);
        } catch (e) { L.toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'err'); b.disabled = false; }
      });
    }
  }

  L.people = { LIST, BY, AVATAR, BANNER, postsFor, feedItems, itemFor, open };
})();
