/* Lucent profile-card accessories: fairy lights, a Christmas tree, Santa hats, bows, RGB rings, flames…
   Every one of them moves. Shared by the app (profile, shop) and the website (shop preview, profile pages).
   LucentAccessories.apply(card, avatar, ids, { seed, nameEl })  draws the given accessories on a card
   LucentAccessories.LIST                                        every accessory: { id, name, slot, set, blurb }
   Card markup it expects: a positioned card element, the round avatar element inside it, and (for name
   effects) the element holding the display name. One accessory per slot is worn at a time. */
(function () {
  'use strict';
  // Image frames live next to this script: app/renderer/decor and website/assets/decor.
  const SCRIPT = [...(document.scripts || [])].find((s) => /accessories\.js/.test(s.src || ''));
  const IMG_BASE = SCRIPT ? SCRIPT.src.replace(/[^/]*$/, '') + 'decor/' : 'decor/';
  const LIST = [
    // The two originals stay exactly as they were.
    { id: 'frost', name: 'Frost', slot: 'frame', set: 'christmas', blurb: 'Frosty edges and slowly turning snowflakes' },
    { id: 'wreath', name: 'Wreath', slot: 'ring', set: 'christmas', blurb: 'Holly, berries and lights around your picture' },
    // Remade 2.5.3 set: full-card frames.
    { id: 'auroraglass', name: 'Aurora glass', slot: 'frame', set: 'frames', blurb: 'Frosted glass with a moving aurora rim' },
    { id: 'emberframe', name: 'Ember frame', slot: 'frame', set: 'frames', blurb: 'A burning rim and embers along the bottom' },
    { id: 'pixelbloom', name: 'Pixel bloom', slot: 'frame', set: 'frames', blurb: 'A pixel-art border with drifting pixels' },
    { id: 'laceframe', name: 'Soft lace', slot: 'frame', set: 'frames', blurb: 'A lace border, a bow and floating hearts' },
    { id: 'crtframe', name: 'CRT', slot: 'frame', set: 'frames', blurb: 'Scanlines, a green glow and a CRT edge' },
    { id: 'chromeframe', name: 'Liquid chrome', slot: 'frame', set: 'frames', blurb: 'A spinning chrome rim with a mirror shine' },
    { id: 'holoframe', name: 'Holo foil', slot: 'frame', set: 'frames', blurb: 'An iridescent foil edge with a moving shine' },
    { id: 'neonframe', name: 'Neon night', slot: 'frame', set: 'frames', blurb: 'A dark rim lit by cyan and magenta neon' },
    { id: 'glassframe', name: 'Frosted', slot: 'frame', set: 'frames', blurb: 'A clean frosted-glass edge with a soft glow' },
    // Round character frames cut from the game-avatar set. They float gently around the picture.
    // hx/hy is the centre of the transparent window inside each picture, and hd its width, both
    // measured from the artwork. They let the frame sit exactly around the avatar instead of guessing.
    { id: 'animalcat', name: 'Kitty', slot: 'ring', set: 'animals', img: 'animal-cat.png', hx: 0.5386, hy: 0.5587, hd: 0.4614, blurb: 'A pastel kitty ring with a little bell' },
    { id: 'animalfrog', name: 'Pond frog', slot: 'ring', set: 'animals', img: 'animal-frog.png', hx: 0.4807, hy: 0.4936, hd: 0.4600, blurb: 'A bright green frog hugging your picture' },
    { id: 'animalcatwings', name: 'Angel kitty', slot: 'ring', set: 'animals', img: 'animal-catwings.png', hx: 0.3979, hy: 0.5169, hd: 0.4143, blurb: 'A pink kitty ring with soft angel wings' },
    { id: 'animalfox', name: 'Fox nap', slot: 'ring', set: 'animals', img: 'animal-fox.png', hx: 0.3136, hy: 0.5732, hd: 0.4229, blurb: 'A sleepy fox curled around the frame' },
    { id: 'animalcatheart', name: 'Heart kitty', slot: 'ring', set: 'animals', img: 'animal-catheart.png', hx: 0.5643, hy: 0.4100, hd: 0.4586, blurb: 'A blue kitty ring with a glowing heart' },
    { id: 'animalwitch', name: 'Little witch', slot: 'ring', set: 'animals', img: 'animal-witch.png', hx: 0.5314, hy: 0.5265, hd: 0.4586, blurb: 'A witch hat, a broom and a moonlit ring' },
    { id: 'animalbat', name: 'Night bat', slot: 'ring', set: 'animals', img: 'animal-bat.png', hx: 0.3414, hy: 0.4703, hd: 0.4614, blurb: 'A dark bat ring with little red bows' },
    { id: 'animalcrown', name: 'Crowned', slot: 'ring', set: 'animals', img: 'animal-crown.png', hx: 0.3071, hy: 0.5547, hd: 0.4243, blurb: 'A crowned fox ring with bright blue wings' },
    // Remade effects.
    { id: 'sakura', name: 'Sakura drift', slot: 'fx', set: 'effects', blurb: 'Pink petals floating past, slowly' },
    { id: 'confetti', name: 'Confetti', slot: 'fx', set: 'effects', blurb: 'A shower of confetti that never stops' },
    { id: 'fireflies', name: 'Fireflies', slot: 'fx', set: 'effects', blurb: 'Warm little lights drifting around your card' },
    { id: 'vinyl', name: 'Vinyl', slot: 'corner', set: 'effects', blurb: 'A record spinning in the corner' }
  ];
  const BY = Object.fromEntries(LIST.map((a) => [a.id, a]));
  const SETS = [
    ['christmas', 'Originals', 'The two classic looks, unchanged'],
    ['frames', 'Frames', 'Six full-card borders with motion'],
    ['animals', 'Animal frames', 'Eight round character frames that float gently'],
    ['effects', 'Effects', 'Petals, confetti, fireflies and vinyl']
  ];

  const MASK_RING = '-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);-webkit-mask-composite:xor';
  const HEART = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 22'%3E%3Cpath d='M12 21.6 10.3 20C4.2 14.5.2 10.9.2 6.5.2 2.9 3 .2 6.6.2c2 0 4 1 5.4 2.5C13.4 1.2 15.4.2 17.4.2c3.6 0 6.4 2.7 6.4 6.3 0 4.4-4 8-10.1 13.5Z'/%3E%3C/svg%3E\")";
  const CSS = `
.lx-layer{position:absolute;inset:0;pointer-events:none;z-index:6;overflow:hidden;border-radius:inherit}
.lx-layer.fx{container-type:size}
.lx-over{position:absolute;inset:0;pointer-events:none;z-index:7;border-radius:inherit}
.lx-head,.lx-ring{position:absolute;pointer-events:none;z-index:8}
.lx-av{z-index:7!important}
.lx-head svg,.lx-ring svg{width:100%;height:auto;display:block;overflow:visible}
@property --lxa{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes lxTw{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes lxSpin{to{--lxa:360deg}}
@keyframes lxRot{to{transform:rotate(360deg)}}
@keyframes lxBob{50%{translate:0 calc(-4px * var(--u,1))}}
@keyframes lxSway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@keyframes lxFall{to{transform:translate(var(--dx),calc(100cqh + 24px))}}
/* fairy lights */
.lx-lights{position:absolute;left:-2%;right:-2%;top:-4px;height:calc(46px * var(--u,1))}
.lx-lights svg{width:100%;height:100%;overflow:visible}
.lx-lights .b{animation:lxChase 2.4s ease-in-out infinite}
@keyframes lxChase{0%,100%{opacity:1}50%{opacity:.3}}
/* snow, petals, stars, hearts */
.lx-snow i,.lx-sakura i,.lx-stars i{position:absolute;top:-12px;display:block;border-radius:50%}
.lx-snow i{width:var(--s);height:var(--s);background:#fff;opacity:.85;box-shadow:0 0 4px rgba(255,255,255,.8);animation:lxFall var(--d) linear infinite;animation-delay:var(--dl)}
.lx-snowcap{position:absolute;left:0;right:0;top:0;height:16px}
.lx-sakura i{width:calc(var(--s)*1.3);height:var(--s);border-radius:80% 0 80% 0;background:linear-gradient(135deg,#ffd1e4,#ff8fbf);opacity:.9;animation:lxPetal var(--d) linear infinite;animation-delay:var(--dl)}
@keyframes lxPetal{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--dx),calc(100cqh + 24px)) rotate(540deg)}}
.lx-stars i{top:var(--y);left:var(--x);width:var(--s);height:var(--s);background:#fff;animation:lxTw var(--d) ease-in-out infinite;animation-delay:var(--dl);box-shadow:0 0 6px #fff}
.lx-hearts i{position:absolute;bottom:-16px;left:var(--x);width:var(--s);height:var(--s);background:var(--c);-webkit-mask:${HEART} center/contain no-repeat;mask:${HEART} center/contain no-repeat;opacity:0;animation:lxRise var(--d) ease-in infinite;animation-delay:var(--dl)}
@keyframes lxRise{0%{transform:translate(0,0) scale(.5);opacity:0}12%{opacity:.95}50%{transform:translate(var(--dx),-50cqh) scale(1)}100%{transform:translate(calc(var(--dx) * -1),calc(-100cqh - 24px)) scale(.8);opacity:0}}
.lx-y2k svg{position:absolute;left:var(--x);top:var(--y);width:var(--s);height:var(--s);animation:lxY2k var(--d) ease-in-out infinite;animation-delay:var(--dl);filter:drop-shadow(0 0 3px rgba(190,215,255,.9))}
@keyframes lxY2k{0%,100%{transform:scale(.35) rotate(0);opacity:.25}50%{transform:scale(1) rotate(90deg);opacity:1}}
/* corners */
.lx-holly{position:absolute;width:calc(74px * var(--u,1));height:calc(74px * var(--u,1))}
.lx-holly.tl{left:-6px;top:-6px;animation:lxHolly 4s ease-in-out infinite;transform-origin:20% 20%}
.lx-holly.br{right:-6px;bottom:-6px;transform:rotate(180deg)}
.lx-holly .be{animation:lxTw 2.2s ease-in-out infinite}
@keyframes lxHolly{50%{rotate:-4deg}}
.lx-pumpkin{position:absolute;left:8px;bottom:6px;width:calc(62px * var(--u,1));filter:drop-shadow(0 6px 14px rgba(255,140,0,.45))}
.lx-pumpkin .glow{animation:lxFlick 1.8s ease-in-out infinite}
@keyframes lxFlick{0%,100%{opacity:1}40%{opacity:.6}60%{opacity:.9}}
.lx-tree{position:absolute;right:4%;bottom:3%;width:22%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}
.lx-tree .tw{animation:lxTw 1.8s ease-in-out infinite}
.lx-tree .st{transform-box:fill-box;transform-origin:center;animation:lxStar 2.6s ease-in-out infinite;filter:drop-shadow(0 0 3px #ffd34d)}
@keyframes lxStar{50%{transform:scale(1.25) rotate(14deg)}}
.lx-presents{position:absolute;left:3%;bottom:3%;width:29%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}
.lx-presents .hop{transform-box:fill-box;transform-origin:50% 100%;animation:lxHop 3.4s ease-in-out infinite}
@keyframes lxHop{0%,62%,100%{transform:none}70%{transform:translateY(-22%) rotate(-6deg)}78%{transform:none}84%{transform:translateY(-6%)}90%{transform:none}}
.lx-presents .bow{transform-box:fill-box;transform-origin:50% 90%;animation:lxSway 2.2s ease-in-out infinite}
.lx-presents .pop path{transform-box:fill-box;transform-origin:center;opacity:0;animation:lxPop 3.4s ease-out infinite}
.lx-presents .pop path+path{animation-delay:.12s}
@keyframes lxPop{0%,70%{opacity:0;transform:scale(.2)}76%{opacity:1;transform:scale(1.15)}92%,100%{opacity:0;transform:translateY(-6px) scale(.5)}}
.lx-ginger{position:absolute;right:5%;bottom:3%;width:19%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35));animation:lxBob 2.4s ease-in-out infinite}
.lx-ginger .wave{transform-box:fill-box;transform-origin:8% 70%;animation:lxWave .9s ease-in-out infinite alternate}
@keyframes lxWave{from{transform:rotate(12deg)}to{transform:rotate(-34deg)}}
/* top */
.lx-icicles{position:absolute;left:0;right:0;top:0;height:calc(40px * var(--u,1))}
.lx-icicles svg{width:100%;height:100%;overflow:visible}
.lx-icicles .dr{opacity:0;animation:lxDrip 3.8s ease-in infinite;animation-delay:var(--dl)}
.lx-icicles .gl{animation:lxTw 2.6s ease-in-out infinite;animation-delay:var(--dl)}
@keyframes lxDrip{0%,58%{transform:translateY(0);opacity:0}62%{opacity:1}100%{transform:translateY(46px);opacity:0}}
.lx-baubles{position:absolute;left:0;right:0;top:0;height:1px}
.lx-baubles span{position:absolute;top:0;width:1.2px;height:calc(var(--len) * var(--u,1));background:rgba(255,255,255,.75);transform-origin:50% 0;animation:lxSwing var(--d) ease-in-out infinite alternate;animation-delay:var(--dl)}
.lx-baubles b{position:absolute;left:50%;top:100%;width:calc(var(--z) * var(--u,1));height:calc(var(--z) * var(--u,1));margin-left:calc(var(--z) * var(--u,1) / -2);border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0 7%,var(--c) 32%,color-mix(in srgb,var(--c) 55%,#000) 100%);box-shadow:0 3px 8px rgba(0,0,0,.35)}
.lx-baubles b::before{content:'';position:absolute;left:50%;top:-3px;width:36%;height:4px;margin-left:-18%;border-radius:1px;background:#d9b44a}
@keyframes lxSwing{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
/* image rings from the round character frame set */
.lx-imgring{display:block;pointer-events:none;animation:lxImgFloat 6.4s ease-in-out infinite;transform-origin:50% 58%;filter:drop-shadow(0 10px 18px rgba(0,0,0,.4));will-change:transform}
.lx-imgring img{width:100%;height:100%;object-fit:fill;display:block;user-select:none;-webkit-user-drag:none}
.lx-imgring.lx-animalcat{animation-duration:6.2s}
.lx-imgring.lx-animalfrog{animation-duration:5.6s;animation-delay:-1.1s}
.lx-imgring.lx-animalcatwings{animation-duration:7.4s;animation-delay:-.6s}
.lx-imgring.lx-animalfox{animation-duration:6.8s;animation-delay:-2s}
.lx-imgring.lx-animalcatheart{animation-duration:5.9s;animation-delay:-.35s}
.lx-imgring.lx-animalwitch{animation-duration:8.5s;transform-origin:52% 60%}
.lx-imgring.lx-animalbat{animation-duration:5.2s;animation-delay:-1.6s}
.lx-imgring.lx-animalcrown{animation-duration:7.8s;animation-delay:-.9s}
@keyframes lxImgFloat{
  0%,100%{transform:translateY(0) rotate(-1.3deg) scale(1)}
  35%{transform:translateY(-5px) rotate(.7deg) scale(1.012)}
  70%{transform:translateY(-2px) rotate(1.5deg) scale(1.006)}
}
@media (prefers-reduced-motion: reduce){.lx-imgring{animation:none}}
.lx-mistle{position:absolute;left:50%;top:-2px;width:21%;margin-left:-10.5%;transform-origin:50% 0;animation:lxSway 3.2s ease-in-out infinite}
/* frames */
.lx-candy{position:absolute;inset:0;border-radius:inherit;padding:5px;background:repeating-linear-gradient(45deg,#e8202f 0 9px,#fff 9px 18px);background-size:25.46px 25.46px;animation:lxCandy 1.6s linear infinite;${MASK_RING}}
@keyframes lxCandy{to{background-position:25.46px 0}}
.lx-neon{position:absolute;inset:0;border-radius:inherit;padding:3px;background:conic-gradient(from var(--lxa,0deg),var(--acc,#8b7bff),#ff5fb8,#5ef0ff,var(--acc,#8b7bff));${MASK_RING};animation:lxSpin 4s linear infinite;filter:drop-shadow(0 0 8px var(--acc,#8b7bff))}
.lx-neon.glow{filter:blur(7px);opacity:.85;padding:5px}
.lx-moon{position:absolute;right:9%;top:10px;width:calc(26px * var(--u,1));aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 38% 38%,#fffbe6,#f3dd9c 60%,#d9b96a);box-shadow:0 0 18px 4px rgba(255,230,160,.45);animation:lxTw 4s ease-in-out infinite}
.lx-frost{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 18px 3px rgba(205,236,255,.5),inset 0 0 0 1.5px rgba(255,255,255,.55);animation:lxFrost 4s ease-in-out infinite}
@keyframes lxFrost{50%{box-shadow:inset 0 0 28px 7px rgba(205,236,255,.72),inset 0 0 0 1.5px rgba(255,255,255,.8)}}
.lx-flake{position:absolute;width:calc(22px * var(--u,1));height:calc(22px * var(--u,1));animation:lxRot 14s linear infinite;filter:drop-shadow(0 0 3px rgba(200,235,255,.9))}
.lx-flake svg{width:100%;height:100%;display:block}
.lx-fireglow{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 -34px 40px -22px rgba(255,96,0,.7),inset 0 0 0 1.5px rgba(255,140,40,.5);animation:lxGlow 1.4s ease-in-out infinite alternate}
@keyframes lxGlow{to{box-shadow:inset 0 -46px 52px -22px rgba(255,120,0,.85),inset 0 0 0 1.5px rgba(255,170,60,.7)}}
.lx-flames{position:absolute;left:-2%;right:-2%;bottom:-2px;height:calc(38px * var(--u,1));mix-blend-mode:screen}
.lx-flames svg{width:100%;height:100%;display:block;overflow:visible}
.lx-flames g{transform-box:fill-box;transform-origin:50% 100%;animation:lxFlame var(--d) ease-in-out infinite alternate;animation-delay:var(--dl)}
@keyframes lxFlame{0%{transform:scaleY(.72) skewX(-5deg)}50%{transform:scaleY(1.08) skewX(4deg)}100%{transform:scaleY(.86) skewX(-2deg)}}
.lx-embers i{position:absolute;bottom:4px;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;background:#ffb347;box-shadow:0 0 6px #ff7a00;opacity:0;animation:lxEmber var(--d) ease-out infinite;animation-delay:var(--dl)}
@keyframes lxEmber{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),-55cqh);opacity:0}}
/* banners */
.lx-aurora{position:absolute;left:0;right:0;top:0;height:var(--bh,120px);background:linear-gradient(115deg,transparent 10%,rgba(52,211,153,.55) 30%,rgba(56,189,248,.45) 48%,rgba(167,139,250,.55) 66%,transparent 85%);background-size:250% 100%;mix-blend-mode:screen;animation:lxAur 9s ease-in-out infinite alternate;filter:blur(6px)}
@keyframes lxAur{to{background-position:100% 0}}
.lx-bats,.lx-bfly,.lx-clouds,.lx-storm,.lx-rain{position:absolute;left:0;right:0;top:0;height:var(--bh,120px);overflow:hidden}
.lx-bats svg{position:absolute;width:calc(40px * var(--u,1));animation:lxBat var(--d) linear infinite;animation-delay:var(--dl);top:var(--y)}
@keyframes lxBat{0%{left:-40px;transform:translateY(0)}25%{transform:translateY(-8px)}50%{transform:translateY(4px)}75%{transform:translateY(-6px)}100%{left:calc(100% + 40px);transform:translateY(0)}}
.lx-bats .w{animation:lxFlap .25s ease-in-out infinite alternate;transform-origin:50% 50%}
@keyframes lxFlap{to{transform:scaleY(.4)}}
.lx-bfly svg{position:absolute;width:calc(40px * var(--u,1));top:var(--y);animation:lxFly var(--d) linear infinite;animation-delay:var(--dl)}
@keyframes lxFly{0%{left:-34px;transform:translateY(0) rotate(10deg)}25%{transform:translateY(-12px) rotate(-6deg)}50%{transform:translateY(6px) rotate(12deg)}75%{transform:translateY(-9px) rotate(-4deg)}100%{left:calc(100% + 34px);transform:translateY(0) rotate(10deg)}}
.lx-bfly .wl,.lx-bfly .wr{transform-box:fill-box;animation:lxWing .28s ease-in-out infinite alternate}
.lx-bfly .wl{transform-origin:100% 50%}.lx-bfly .wr{transform-origin:0 50%}
@keyframes lxWing{to{transform:scaleX(.3)}}
.lx-clouds{background:linear-gradient(120deg,rgba(255,182,214,.5),rgba(196,176,255,.42),rgba(150,215,255,.5));mix-blend-mode:soft-light}
.lx-clouds2{position:absolute;left:0;right:0;top:0;height:var(--bh,120px);overflow:hidden}
.lx-clouds2 svg{position:absolute;top:var(--y);width:var(--w);opacity:var(--o);animation:lxDrift var(--d) linear infinite;animation-delay:var(--dl);filter:drop-shadow(0 2px 6px rgba(255,255,255,.4))}
@keyframes lxDrift{from{left:calc(var(--w) * -1)}to{left:100%}}
.lx-storm{background:linear-gradient(rgba(18,22,44,.45),rgba(18,22,44,.12))}
.lx-storm .fl{position:absolute;inset:0;background:rgba(214,226,255,.9);mix-blend-mode:screen;opacity:0;animation:lxFlash 5.2s linear infinite;animation-delay:var(--dl,0s)}
.lx-storm svg{position:absolute;top:0;height:100%;width:auto;opacity:0;animation:lxFlash 5.2s linear infinite;animation-delay:var(--dl,0s);filter:drop-shadow(0 0 4px #9fc2ff) drop-shadow(0 0 10px #6f9dff)}
@keyframes lxFlash{0%,1%{opacity:0}1.5%{opacity:.85}3%{opacity:.1}4%{opacity:1}7%,100%{opacity:0}}
.lx-storm .fl{animation-name:lxFlashBg}
@keyframes lxFlashBg{0%,1%{opacity:0}1.5%{opacity:.35}3%{opacity:.05}4%{opacity:.45}8%,100%{opacity:0}}
.lx-rain{background:rgba(0,18,8,.5)}
.lx-rain span{position:absolute;top:0;left:var(--x);writing-mode:vertical-rl;text-orientation:upright;font:700 calc(9px * var(--u,1))/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;background:linear-gradient(rgba(61,255,138,0),#3dff8a 75%,#eaffef);-webkit-background-clip:text;background-clip:text;color:transparent;animation:lxCode var(--d) linear infinite;animation-delay:var(--dl);text-shadow:none;filter:drop-shadow(0 0 3px rgba(61,255,138,.6))}
@keyframes lxCode{from{transform:translateY(-100%)}to{transform:translateY(var(--bh,120px))}}
/* head */
.lx-crown{filter:drop-shadow(0 3px 6px rgba(0,0,0,.4))}
.lx-crown .gem{animation:lxTw 1.8s ease-in-out infinite}
.lx-halo{animation:lxBob 3s ease-in-out infinite}
.lx-halo .gl{animation:lxTw 2.4s ease-in-out infinite}
.lx-santa .pom{transform-box:fill-box;transform-origin:20% 0;animation:lxSway 2.6s ease-in-out infinite}
.lx-catears .er{transform-box:fill-box;transform-origin:50% 100%;animation:lxFlick2 4.2s ease-in-out infinite}
@keyframes lxFlick2{0%,80%,100%{transform:none}84%{transform:rotate(-12deg)}88%{transform:rotate(4deg)}92%{transform:none}}
.lx-antlers .ant{transform-box:fill-box;transform-origin:50% 100%;animation:lxSway2 3.2s ease-in-out infinite}
@keyframes lxSway2{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
.lx-antlers .bell{transform-box:fill-box;transform-origin:50% 0;animation:lxBell 1.3s ease-in-out infinite}
@keyframes lxBell{0%,100%{transform:rotate(16deg)}50%{transform:rotate(-16deg)}}
.lx-bow{animation:lxBob 2.8s ease-in-out infinite}
.lx-bow .tails path{transform-box:fill-box;transform-origin:50% 0;animation:lxSway2 2.4s ease-in-out infinite}
.lx-bow .tails path+path{animation-delay:-1.2s}
.lx-bunny .flop{transform-box:fill-box;transform-origin:50% 100%;animation:lxFlop 3.6s ease-in-out infinite}
@keyframes lxFlop{0%,66%,100%{transform:none}72%{transform:rotate(16deg)}78%{transform:rotate(-5deg)}84%{transform:rotate(9deg)}90%{transform:none}}
.lx-flowercrown{animation:lxBob 3.2s ease-in-out infinite}
.lx-flowercrown .fw{transform-box:fill-box;transform-origin:center;animation:lxSway2 2.8s ease-in-out infinite;animation-delay:var(--dl)}
.lx-headset .rg{animation:lxRgbS 3s linear infinite}
.lx-headset .mic{animation:lxTw 1.2s steps(2) infinite}
@keyframes lxRgbS{0%,100%{stroke:#ff3b9a}20%{stroke:#ffb23b}40%{stroke:#3bff8a}60%{stroke:#3bd8ff}80%{stroke:#8a5cff}}
/* rings */
.lx-wreath .tw{animation:lxTw 1.6s ease-in-out infinite}
.lx-globe{position:absolute;left:7%;top:2%;width:86%;height:86%;border-radius:50%;overflow:hidden;container-type:size}
.lx-globe i{position:absolute;top:-8px;display:block;width:var(--s);height:var(--s);border-radius:50%;background:#fff;opacity:.9;box-shadow:0 0 3px #fff;animation:lxSwirl var(--d) linear infinite;animation-delay:var(--dl)}
@keyframes lxSwirl{0%{transform:translate(0,0)}33%{transform:translate(var(--dx),33cqh)}66%{transform:translate(calc(var(--dx) * -1),66cqh)}100%{transform:translate(0,calc(100cqh + 10px))}}
.lx-globe-glass{position:absolute;inset:0}
.lx-rgb{position:absolute;inset:0;border-radius:50%;padding:calc(4px * var(--u,1));background:conic-gradient(from var(--lxa,0deg),#ff0040,#ffbf00,#3dff5a,#00e1ff,#7a5cff,#ff00c8,#ff0040);${MASK_RING};animation:lxSpin 2.6s linear infinite}
.lx-rgb.blur{filter:blur(calc(7px * var(--u,1)));opacity:.75;padding:calc(6px * var(--u,1))}
.lx-orbit .sp{transform-origin:50px 50px;animation:lxRot 12s linear infinite}
.lx-orbit .sp2{transform-origin:50px 50px;animation:lxRot 7s linear infinite reverse}
/* name */
.lx-spark{position:absolute!important;display:block!important;width:14px;height:14px;animation:lxSpk 1.6s ease-in-out infinite;animation-delay:var(--dl);z-index:8;pointer-events:none}
.lx-spark svg{width:100%;height:100%}
@keyframes lxSpk{0%,100%{opacity:1;transform:scale(1) rotate(0)}50%{opacity:.25;transform:scale(.55) rotate(45deg)}}
.lx-nm-glitch{animation:lxGlitch 3s steps(1) infinite!important;text-shadow:.6px 0 rgba(255,42,109,.55),-.6px 0 rgba(5,217,232,.55)!important}
@keyframes lxGlitch{0%,84%,100%{transform:none}86%{text-shadow:-2px 0 #ff2a6d,2px 0 #05d9e8;transform:translate(1px,0) skewX(-8deg)}88%{text-shadow:2px 0 #ff2a6d,-2px 0 #05d9e8;transform:translate(-2px,1px)}90%{text-shadow:-1px 0 #ff2a6d,1px 0 #05d9e8;transform:translate(1px,-1px) skewX(5deg)}92%{transform:none}95%{text-shadow:3px 0 #ff2a6d,-3px 0 #05d9e8;transform:translate(-1px,0)}97%{transform:none}}
.lx-nm-rainbow{background:linear-gradient(90deg,#ff5f6d,#ffc371,#47e891,#3ec7ff,#a66bff,#ff5fb8,#ff5f6d)!important;background-size:200% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;animation:lxRainbow 4s linear infinite!important}
@keyframes lxRainbow{to{background-position:200% 0}}
.lx-nm-gold{background:linear-gradient(100deg,#b8860b 0%,#f5d061 25%,#fff4c2 35%,#f5d061 45%,#b8860b 70%,#f5d061 100%)!important;background-size:220% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;animation:lxGold 3.2s linear infinite!important;filter:drop-shadow(0 0 6px rgba(255,200,60,.35))}
@keyframes lxGold{from{background-position:220% 0}to{background-position:0 0}}
@media (prefers-reduced-motion:reduce){.lx-layer *,.lx-over,.lx-over *,.lx-head,.lx-head *,.lx-ring,.lx-ring *,.lx-spark,[class*="lx-nm-"]{animation:none!important}}
`;

  // 2.5.2 accessory finish. A softer, glossier, more dimensional look across the whole collection.
  // Frost and Wreath are deliberately left alone — they keep the exact classic treatment people know.
  const POLISH = `
.lx-head svg{filter:drop-shadow(0 7px 12px rgba(0,0,0,.5)) saturate(1.12)}
.lx-lights .b{filter:drop-shadow(0 0 4px currentColor) drop-shadow(0 0 10px currentColor)}
.lx-lights svg{filter:drop-shadow(0 2px 5px rgba(0,0,0,.45))}
.lx-snow i{background:radial-gradient(circle at 35% 30%,#fff,#dfefff 65%,#b9dcff);box-shadow:0 0 7px rgba(210,235,255,.95)}
.lx-sakura i{background:linear-gradient(140deg,#ffe3ee,#ff9dc4 55%,#f26ea6);box-shadow:0 2px 6px rgba(242,110,166,.35)}
.lx-hearts i{filter:drop-shadow(0 0 6px color-mix(in srgb,var(--c) 65%,transparent))}
.lx-y2k svg{filter:drop-shadow(0 0 5px rgba(200,225,255,1)) drop-shadow(0 0 14px rgba(140,190,255,.7))}
.lx-tree{filter:drop-shadow(0 8px 18px rgba(0,0,0,.5)) drop-shadow(0 0 16px rgba(80,220,140,.2))}
.lx-tree .tw{filter:drop-shadow(0 0 5px currentColor)}
.lx-presents .hop{filter:drop-shadow(0 0 5px rgba(255,190,90,.5))}
.lx-ginger{filter:drop-shadow(0 8px 16px rgba(0,0,0,.5))}
.lx-pumpkin{filter:drop-shadow(0 8px 22px rgba(255,140,0,.6))}
.lx-pumpkin .glow{filter:drop-shadow(0 0 8px #ffb347)}
.lx-icicles svg{filter:drop-shadow(0 2px 6px rgba(200,235,255,.55))}
.lx-baubles b{box-shadow:0 4px 12px rgba(0,0,0,.45),inset -3px -4px 8px rgba(0,0,0,.28),inset 2px 2px 5px rgba(255,255,255,.6)}
.lx-mistle{filter:drop-shadow(0 4px 8px rgba(0,0,0,.4))}
.lx-candy{padding:6px;background:repeating-linear-gradient(48deg,#e11d2e 0 8px,#fff 8px 16px);box-shadow:inset 0 0 14px rgba(0,0,0,.25);animation:lxCandy 2.4s linear infinite}
.lx-neon{background:conic-gradient(from var(--lxa,0deg),var(--acc,#8b7bff),#ff5fb8,#5ef0ff,#a6ff8a,var(--acc,#8b7bff));filter:drop-shadow(0 0 10px color-mix(in srgb,var(--acc,#8b7bff) 80%,transparent));animation-duration:5s}
.lx-flames{filter:drop-shadow(0 0 10px rgba(255,110,20,.55))}
.lx-fireglow{box-shadow:inset 0 -30px 44px -20px rgba(255,110,0,.8),inset 0 0 22px rgba(255,80,0,.25),inset 0 0 0 1.5px rgba(255,150,50,.55)}
.lx-aurora{background:linear-gradient(112deg,transparent 6%,rgba(52,255,190,.62) 24%,rgba(90,190,255,.5) 42%,rgba(180,140,255,.62) 60%,rgba(255,120,220,.35) 74%,transparent 92%);background-size:260% 100%;filter:blur(7px) saturate(1.25);animation-duration:7.5s}
.lx-clouds{background:linear-gradient(120deg,rgba(255,190,220,.55),rgba(198,180,255,.48),rgba(150,220,255,.55));filter:saturate(1.15)}
.lx-clouds2 svg{filter:drop-shadow(0 3px 10px rgba(255,255,255,.55))}
.lx-storm{background:linear-gradient(rgba(14,18,40,.58),rgba(24,30,58,.2))}
.lx-rain span{filter:drop-shadow(0 0 4px rgba(61,255,138,.8)) brightness(1.15)}
.lx-bfly svg{filter:drop-shadow(0 0 6px rgba(255,190,240,.5))}
.lx-bats svg{filter:drop-shadow(0 0 6px rgba(150,120,255,.4))}
.lx-crown .gem{filter:drop-shadow(0 0 4px currentColor)}
.lx-halo .gl{filter:drop-shadow(0 0 8px rgba(255,235,170,.85))}
.lx-rgb{background:conic-gradient(from var(--lxa,0deg),#ff2d6f,#ffb02e,#5cff8a,#28e0ff,#8a6bff,#ff4fd8,#ff2d6f);filter:drop-shadow(0 0 10px rgba(150,120,255,.6));animation-duration:3.2s}
.lx-rgb.blur{filter:blur(calc(9px * var(--u,1)));opacity:.85}
.lx-orbit .sp,.lx-orbit .sp2{filter:drop-shadow(0 0 4px rgba(160,200,255,.7))}
.lx-globe{box-shadow:inset 0 0 24px rgba(180,220,255,.32)}
.lx-spark{filter:drop-shadow(0 0 6px rgba(255,245,200,.9))}
.lx-nm-rainbow{background:linear-gradient(90deg,#ff4d6d,#ffb84d,#7dff9b,#48d5ff,#a98bff,#ff6cc7,#ff4d6d)!important}
.lx-nm-gold{background:linear-gradient(100deg,#8a5b06 0%,#f4cf62 22%,#fffbe0 34%,#f4cf62 46%,#8a5b06 68%,#f4cf62 100%)!important;filter:drop-shadow(0 0 8px rgba(255,205,75,.45))!important}

.lx-confetti i{position:absolute;top:-12%;left:var(--x);width:calc(5px * var(--u,1));height:calc(9px * var(--u,1));background:var(--c);border-radius:1px;opacity:.95;animation:lxConfetti var(--d) linear infinite;animation-delay:var(--dl)}
@keyframes lxConfetti{to{transform:translate(var(--dx),110vh) rotate(720deg)}}
.lx-bubbles i{position:absolute;bottom:-10%;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;border:1px solid rgba(255,255,255,.75);background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.9),rgba(160,220,255,.18) 55%,transparent 70%);box-shadow:0 0 8px rgba(160,220,255,.35);animation:lxBubble var(--d) linear infinite;animation-delay:var(--dl)}
@keyframes lxBubble{to{transform:translate(var(--dx),-115vh) scale(1.15);opacity:0}}
.lx-vinyl{position:absolute;right:calc(12px * var(--u));bottom:calc(10px * var(--u));width:calc(62px * var(--u));height:calc(62px * var(--u));animation:lxRotate 7s linear infinite;filter:drop-shadow(0 5px 10px rgba(0,0,0,.5))}
@keyframes lxRotate{to{transform:rotate(360deg)}}
.lx-pixelheart{position:absolute;right:calc(12px * var(--u));top:calc(10px * var(--u));width:calc(36px * var(--u));height:calc(32px * var(--u));animation:lxBeat 1.6s ease-in-out infinite;filter:drop-shadow(0 0 8px rgba(255,45,110,.7))}
@keyframes lxBeat{0%,100%{transform:scale(1)}14%{transform:scale(1.18)}28%{transform:scale(1)}42%{transform:scale(1.12)}}
.lx-head.lx-wings{z-index:6}
.lx-wings{filter:drop-shadow(0 7px 16px rgba(0,0,0,.55)) saturate(1.05);opacity:.96}
.lx-nm-chrome{background:linear-gradient(180deg,#f8fbff 0%,#c9d6ee 30%,#6c7894 48%,#eef6ff 58%,#ffffff 72%,#95a6c4 100%)!important;background-size:100% 200%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;filter:drop-shadow(0 1px 0 rgba(255,255,255,.65)) drop-shadow(0 3px 4px rgba(0,0,0,.35))}
.lx-nm-holo{background:linear-gradient(100deg,#ff5fb8,#ffd36b,#5ef0ff,#a6ff8a,#a98bff,#ff5fb8)!important;background-size:250% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;animation:lxRainbow 3.2s linear infinite!important;filter:drop-shadow(0 0 10px rgba(120,220,255,.45))}

.lx-plasma{position:absolute;inset:0;background:radial-gradient(circle at 22% 30%,rgba(255,0,180,.5),transparent 45%),radial-gradient(circle at 78% 70%,rgba(0,220,255,.45),transparent 45%),radial-gradient(circle at 60% 20%,rgba(140,80,255,.5),transparent 50%);filter:blur(10px) saturate(1.3);mix-blend-mode:screen;animation:lxPlasma 8s ease-in-out infinite alternate}
@keyframes lxPlasma{to{transform:scale(1.28) rotate(8deg);filter:blur(16px) hue-rotate(38deg)}}
.lx-fireflies i{position:absolute;left:var(--x);top:var(--y);width:var(--s);height:var(--s);border-radius:50%;background:#ffe9a3;box-shadow:0 0 8px #ffd36b;animation:lxFly var(--d) ease-in-out infinite alternate;animation-delay:var(--dl);opacity:.9}
@keyframes lxFly{to{transform:translate(var(--dx),var(--dy));opacity:.25}}

.lx-pack{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:9;overflow:hidden}
.lx-auroraglass{background:linear-gradient(145deg,rgba(120,255,235,.035),rgba(130,90,255,.045));box-shadow:inset 0 0 0 1.5px rgba(180,255,255,.65),inset 0 0 0 5px rgba(90,180,255,.10),inset 0 0 34px rgba(90,255,230,.12)}
.lx-auroraglass::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:2px;background:conic-gradient(from var(--lxa,0deg),#5ef0ff,#a6ff8a,#ff9de2,#7c5cff,#5ef0ff);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:lxSpin 7s linear infinite;opacity:.85}
.lx-emberframe{box-shadow:inset 0 -34px 55px -18px rgba(255,80,0,.62),inset 0 0 0 1.5px rgba(255,140,40,.8),inset 0 0 24px rgba(255,90,0,.2)}
.lx-emberframe::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:2px;background:conic-gradient(from var(--lxa,0deg),#ff3b00,#ffb347,#ff5e00,#7a1c00,#ff3b00);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:lxSpin 4s linear infinite;opacity:.9}
.lx-pixelbloom{box-shadow:inset 0 0 0 3px #ff9ed2,inset 0 0 0 6px #7c5cff,inset 0 0 0 9px #5ef0ff,inset 0 0 0 11px #1a1030,0 0 22px rgba(255,120,220,.4)}
.lx-pixelbloom::after{content:"";position:absolute;inset:0;border-radius:inherit;background:repeating-linear-gradient(90deg,rgba(255,255,255,.08) 0 4px,transparent 4px 8px),repeating-linear-gradient(0deg,rgba(255,255,255,.06) 0 4px,transparent 4px 8px);mix-blend-mode:screen;opacity:.6}
.lx-laceframe{border:7px double rgba(255,246,250,.88);box-shadow:inset 0 0 0 2px rgba(255,180,210,.8),inset 0 0 0 5px rgba(255,255,255,.18),inset 0 0 28px rgba(255,150,200,.22),0 0 24px rgba(255,150,200,.25)}
.lx-laceframe::before{content:"";position:absolute;inset:0;border-radius:inherit;background:repeating-radial-gradient(circle at 0 0,rgba(255,255,255,.12) 0 3px,transparent 3px 9px);opacity:.55}
.lx-lace-bow{position:absolute;left:50%;top:-26px;translate:-50% 0;width:76px;display:block;filter:drop-shadow(0 5px 10px rgba(0,0,0,.35))}
.lx-crtframe{background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 2px,transparent 2px 4px);box-shadow:inset 0 0 0 2px rgba(80,255,170,.55),inset 0 0 36px rgba(0,255,150,.2),inset 0 0 90px rgba(0,255,150,.08)}
.lx-crtframe::after{content:"";position:absolute;left:0;right:0;height:34%;background:linear-gradient(180deg,transparent,rgba(120,255,190,.12),transparent);animation:lxScan 3.4s linear infinite}
@keyframes lxScan{0%{top:-35%}100%{top:105%}}
.lx-chromeframe{padding:3px;background:conic-gradient(from var(--lxa,0deg),#fff,#6c7894,#eef6ff,#95a6c4,#fff,#5f6b85,#fff);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:lxSpin 5.5s linear infinite;filter:drop-shadow(0 0 8px rgba(210,230,255,.55))}
.lx-holoframe{padding:3px;background:conic-gradient(from var(--lxa,0deg),#ff8ec7,#ffd36b,#a6ff8a,#5ef0ff,#a98bff,#ff8ec7);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:lxSpin 6s linear infinite;filter:drop-shadow(0 0 10px rgba(255,160,220,.45))}
.lx-holoframe::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.5) 46%,transparent 62%);background-size:220% 100%;animation:lxFoil 4.2s ease-in-out infinite;mix-blend-mode:screen;pointer-events:none}
@keyframes lxFoil{0%,100%{background-position:140% 0}50%{background-position:-40% 0}}
.lx-neonframe{background:radial-gradient(120% 120% at 50% 0%,rgba(0,0,0,0),rgba(0,0,0,.42));box-shadow:inset 0 0 0 2px rgba(90,240,255,.85),inset 0 0 0 5px rgba(255,80,200,.35),inset 0 0 26px rgba(90,240,255,.18),inset 0 0 60px rgba(255,80,200,.12),0 0 18px rgba(90,240,255,.4)}
.lx-neonframe::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:2px;background:conic-gradient(from var(--lxa,0deg),#5ef0ff,#ff5fc8,#5ef0ff);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:lxSpin 5s linear infinite;opacity:.9}
.lx-glassframe{border:1.5px solid rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),inset 0 0 26px rgba(255,255,255,.12),0 0 24px rgba(180,220,255,.28);background:linear-gradient(140deg,rgba(255,255,255,.14),rgba(255,255,255,.02) 42%,rgba(255,255,255,.10))}
.lx-glassframe::before{content:"";position:absolute;left:8%;right:8%;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.9),transparent)}
.lx-glassframe::after{content:"";position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(transparent,rgba(255,255,255,.06));border-radius:inherit}
`;
  function ensureCSS(doc) {
    if (doc.getElementById('lx-css')) return;
    const s = doc.createElement('style'); s.id = 'lx-css'; s.textContent = CSS + POLISH; doc.head.appendChild(s);
  }

  // Seeded random, so the same card always looks the same.
  function rng(seed) { let x = seed || 7; return () => { x = (x * 16807) % 2147483647; return (x & 0xffff) / 0xffff; }; }
  let UID = 0; const uid = (p) => `${p}${(UID += 1).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const f1 = (v) => v.toFixed(1);

  // ---------------------------------------------------------------- art
  function lights(w) {
    const n = Math.max(8, Math.round(w / 34));
    const cols = ['#ff3b3b', '#ffd23f', '#2ee66b', '#3fa8ff', '#ff6bd6'];
    let wire = 'M0 8'; const bulbs = [];
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * 400; const x1 = ((i + 1) / n) * 400; const mx = (x0 + x1) / 2;
      wire += ` Q${f1(mx)} 26 ${f1(x1)} 8`;
      const c = cols[i % cols.length]; const d = `${((i * 0.37) % 2.4).toFixed(2)}s`;
      bulbs.push(`<g transform="translate(${f1(mx)} 17)"><rect x="-2.6" y="0" width="5.2" height="4" rx="1" fill="#3a4a3a"/><ellipse class="b" style="animation-delay:${d}" cx="0" cy="10" rx="4.4" ry="6.6" fill="${c}"/><ellipse cx="-1.4" cy="8" rx="1.2" ry="2.2" fill="#fff" opacity=".55"/><circle class="b" style="animation-delay:${d}" cx="0" cy="10" r="11" fill="${c}" opacity=".22"/></g>`);
    }
    return `<div class="lx-lights"><svg viewBox="0 0 400 46" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#2c3a2c" stroke-width="1.6"/>${bulbs.join('')}</svg></div>`;
  }
  function particles(kind, seed) {
    const r = rng(seed); const n = { stars: 34, snow: 40, sakura: 18, hearts: 14, confetti: 34, bubbles: 22, fireflies: 18 }[kind] || 18; let h = '';
    const hc = ['#ff4d8d', '#ff8fb8', '#ff2e63', '#ffc2d6', '#ff6fa5'];
    for (let i = 0; i < n; i++) {
      if (kind === 'stars') h += `<i style="--x:${f1(r() * 100)}%;--y:${f1(r() * 100)}%;--s:${f1(1 + r() * 2)}px;--d:${f1(1.6 + r() * 3)}s;--dl:-${f1(r() * 4)}s"></i>`;
      else if (kind === 'hearts') h += `<i style="--x:${f1(4 + r() * 88)}%;--s:${f1(8 + r() * 10)}px;--c:${hc[i % hc.length]};--d:${f1(5 + r() * 4)}s;--dl:-${f1(r() * 9)}s;--dx:${((r() - 0.5) * 40).toFixed(0)}px"></i>`;
      else if (kind === 'confetti') { const cc = ['#ff4d6d','#ffd166','#4cc9f0','#a6ff8a','#c9a8ff','#ff9ed2']; h += `<i style="--x:${f1(r() * 100)}%;--c:${cc[i % cc.length]};--d:${f1(3.5 + r() * 4)}s;--dl:-${f1(r() * 8)}s;--dx:${((r() - 0.5) * 100).toFixed(0)}px"></i>`; }
      else if (kind === 'bubbles') h += `<i style="--x:${f1(r() * 100)}%;--s:${f1(5 + r() * 16)}px;--d:${f1(6 + r() * 7)}s;--dl:-${f1(r() * 10)}s;--dx:${((r() - 0.5) * 40).toFixed(0)}px"></i>`;
      else if (kind === 'fireflies') h += `<i style="--x:${f1(r() * 100)}%;--y:${f1(r() * 100)}%;--s:${f1(2 + r() * 3)}px;--d:${f1(4 + r() * 4)}s;--dl:-${f1(r() * 8)}s;--dx:${((r() - 0.5) * 50).toFixed(0)}px;--dy:${((r() - 0.5) * 50).toFixed(0)}px"></i>`;
      else h += `<i style="left:${f1(r() * 100)}%;--s:${f1(kind === 'snow' ? 2 + r() * 4 : 6 + r() * 6)}px;--d:${f1(kind === 'snow' ? 6 + r() * 7 : 7 + r() * 6)}s;--dl:-${f1(r() * 12)}s;--dx:${((r() - 0.5) * 60).toFixed(0)}px"></i>`;
    }
    return `<div class="lx-layer fx lx-${kind}">${h}${kind === 'snow' ? '<svg class="lx-snowcap" viewBox="0 0 400 16" preserveAspectRatio="none"><path d="M0 0H400V7c-14 6-24-2-38 3s-22 7-36 1-26 5-40 2-20-6-36-1-26 6-40 1-22-4-38 1-24 6-40 2-22-6-38-1-24 5-40 1-20-5-34-1V0Z" fill="#fff" opacity=".95"/></svg>' : ''}</div>`;
  }
  function y2k(seed) {
    const r = rng(seed + 11); const g = uid('lxc'); let h = '';
    for (let i = 0; i < 10; i++) {
      h += `<svg viewBox="0 0 24 24" style="--x:${f1(4 + r() * 86)}%;--y:${f1(4 + r() * 86)}%;--s:${f1(9 + r() * 12)}px;--d:${f1(2.2 + r() * 2.6)}s;--dl:-${f1(r() * 4)}s"><path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0Z" fill="url(#${g})"/></svg>`;
    }
    const defs = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c7d2ea"/><stop offset=".55" stop-color="#8e9ab6"/><stop offset=".8" stop-color="#f4f7ff"/><stop offset="1" stop-color="#aab6d3"/></linearGradient></defs></svg>`;
    return `<div class="lx-layer lx-y2k">${defs}${h}</div>`;
  }
  const HOLLY = '<svg class="lx-holly X" viewBox="0 0 80 80"><path d="M10 34c6-2 10-8 9-14 5 3 10 2 13-2 0 6 4 10 9 11-5 3-6 9-3 14-6-1-11 2-12 8-3-5-9-7-14-5 2-6 0-10-2-12Z" fill="#1f8a3a" stroke="#0f5c25" stroke-width="1.5"/><path d="M34 12c5 3 11 2 14-3 1 6 6 9 12 9-4 4-4 10 0 14-6 0-10 4-11 10-4-4-10-5-14-1 0-6-4-10-9-11 4-4 5-12 8-18Z" fill="#26a046" stroke="#0f5c25" stroke-width="1.5"/><circle class="be" cx="36" cy="34" r="6" fill="#e3262f"/><circle cx="45" cy="40" r="5.4" fill="#cf1f2a"/><circle class="be" style="animation-delay:.8s" cx="33" cy="44" r="5" fill="#e3262f"/><circle cx="34.5" cy="32" r="1.6" fill="#fff" opacity=".7"/><circle cx="43.5" cy="38.4" r="1.4" fill="#fff" opacity=".6"/></svg>';
  const PUMPKIN = '<svg class="lx-pumpkin" viewBox="0 0 64 60"><path d="M30 8c0-5 4-7 7-6-3 2-3 5-2 8Z" fill="#3c6b1e"/><ellipse cx="20" cy="36" rx="14" ry="20" fill="#e8731a"/><ellipse cx="44" cy="36" rx="14" ry="20" fill="#e8731a"/><ellipse cx="32" cy="36" rx="14" ry="21" fill="#f58a24"/><path d="M32 15v42M20 17c-3 12-3 26 0 38M44 17c3 12 3 26 0 38" stroke="#c75d10" stroke-width="1.4" fill="none" opacity=".6"/><g class="glow" fill="#ffd34d"><path d="M19 30l6-6 5 7Z"/><path d="M34 31l5-7 6 6Z"/><path d="M17 41c4 6 26 6 30 0l-4 5-3-3-3 4-3-4-3 4-3-4-3 3Z"/></g></svg>';
  const TREE = '<svg class="lx-tree" viewBox="0 0 64 84"><rect x="28" y="68" width="8" height="12" rx="1.5" fill="#7a4a24"/><path d="M4 72 32 38 60 72Z" fill="#1d7a3c"/><path d="M32 38 60 72H32Z" fill="#000" opacity=".13"/><path d="M9 55 32 22 55 55Z" fill="#228f48"/><path d="M32 22 55 55H32Z" fill="#000" opacity=".13"/><path d="M15 37 32 10 49 37Z" fill="#2aa556"/><path d="M32 10 49 37H32Z" fill="#000" opacity=".13"/><path d="M11 65c12 6 29 6 41-3M16 48c10 5 22 4 32-3M20 32c8 3 16 3 24-2" fill="none" stroke="#ffd36b" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>'
    + [[18, 66, 3, '#e5383b', 0], [44, 64, 3, '#3fa8ff', 0.5], [25, 50, 2.6, '#ffd23f', 1], [40, 49, 2.6, '#ff6bd6', 0.3], [30, 34, 2.3, '#e5383b', 1.3], [52, 70, 2.3, '#ffd23f', 0.8], [34, 60, 2.4, '#ff6bd6', 1.6], [12, 70, 2, '#3fa8ff', 1.1], [36, 41, 2, '#3fa8ff', 0.2]].map(([x, y, rr, c, d]) => `<g class="tw" style="animation-delay:${d}s"><circle cx="${x}" cy="${y}" r="${rr}" fill="${c}"/><circle cx="${x - rr / 3}" cy="${y - rr / 3}" r="${f1(rr / 3)}" fill="#fff" opacity=".7"/></g>`).join('')
    + '<path class="st" d="M32 0l2.6 5.6 6 .6-4.6 4 1.4 6-5.4-3.2-5.4 3.2 1.4-6-4.6-4 6-.6Z" fill="#ffd34d"/></svg>';
  const PRESENTS = '<svg class="lx-presents" viewBox="0 0 84 64"><rect x="4" y="30" width="40" height="32" rx="3" fill="#d72638"/><path d="M4 33h40v4H4Z" fill="#000" opacity=".12"/><rect x="2" y="24" width="44" height="9" rx="2" fill="#ee4455"/><rect x="21" y="24" width="6" height="38" fill="#ffd23f"/><g class="bow"><path d="M24 24c-6-10-16-10-14-3 1 4 8 4 14 3Z" fill="#ffd23f"/><path d="M24 24c6-10 16-10 14-3-1 4-8 4-14 3Z" fill="#ffc300"/><circle cx="24" cy="23" r="3" fill="#f5b700"/></g><g class="hop"><rect x="50" y="40" width="28" height="22" rx="2.5" fill="#2ec4b6"/><rect x="48" y="34" width="32" height="8" rx="2" fill="#45d9cb"/><rect x="61" y="34" width="6" height="28" fill="#fff"/><path d="M64 34c-4-7-11-7-10-2 1 3 6 3 10 2ZM64 34c4-7 11-7 10-2-1 3-6 3-10 2Z" fill="#fff"/></g><g class="pop"><path d="M58 16l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#fff3b0"/><path d="M73 21l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#fff"/></g></svg>';
  const GINGER = '<svg class="lx-ginger" viewBox="0 0 60 74"><g fill="#b8682a"><circle cx="30" cy="14" r="11"/><path d="M19 26h22c3 0 5 2 5 5v13c0 2-1 3-3 3h-1l5 18c1 4-4 6-6 2l-8-15h-6l-8 15c-2 4-7 2-6-2l5-18h-1c-2 0-3-1-3-3V31c0-3 2-5 5-5Z"/><path d="M19 30 7 36c-4 2-2 7 2 6l12-5Z"/><path class="wave" d="M41 31l12-8c4-2 6 3 3 5l-13 9Z"/></g><circle cx="26" cy="12" r="1.8" fill="#3b1f0e"/><circle cx="34" cy="12" r="1.8" fill="#3b1f0e"/><circle cx="23" cy="16.5" r="1.7" fill="#ff8a8a" opacity=".55"/><circle cx="37" cy="16.5" r="1.7" fill="#ff8a8a" opacity=".55"/><path d="M25.5 17.5q4.5 3.6 9 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M26 26l4 2 4-2v4l-4-2-4 2Z" fill="#e5383b"/><circle cx="30" cy="35" r="2.2" fill="#e5383b"/><circle cx="30" cy="42" r="2.2" fill="#2ec46b"/><path d="M8 38l2 2 2-2M48 26l1.5 2.4 2.2-1.6M21 62l2 2 2-2M35 62l2 2 2-2" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function icicles(w, seed) {
    const r = rng(seed + 5); const n = Math.max(10, Math.round(w / 15)); let ice = ''; let drips = ''; let gl = '';
    for (let i = 0; i < n; i++) {
      const x = 6 + (i + 0.5) * (388 / n) + (r() - 0.5) * 6; const hw = 4 + r() * 4; const len = 12 + ((i * 7) % 5) * 5 + r() * 6;
      ice += `<path d="M${f1(x - hw)} 6L${f1(x)} ${f1(len)}L${f1(x + hw)} 6Z" fill="#e6f6ff"/><path d="M${f1(x - hw / 3)} 7L${f1(x)} ${f1(len - 4)}" stroke="#fff" stroke-width="1.2" opacity=".9"/>`;
      if (i % 3 === 1) gl += `<circle class="gl" style="--dl:-${f1(r() * 2.6)}s" cx="${f1(x)}" cy="${f1(len * 0.55)}" r="1.4" fill="#fff"/>`;
      if (i % 4 === 2) drips += `<circle class="dr" style="--dl:-${f1(r() * 3.8)}s" cx="${f1(x)}" cy="${f1(len + 1)}" r="1.6" fill="#cfefff"/>`;
    }
    return `<div class="lx-layer"><div class="lx-icicles"><svg viewBox="0 0 400 40" preserveAspectRatio="none"><path d="M0 0H400V7c-12 4-22-1-34 2s-20 4-32 0-22 3-34 1-18-4-32 0-22 4-34 1-20-3-34 1-22 3-34 0-20-3-34 1-22 3-34 0-18-3-32 0-22 2-36-1Z" fill="#fff"/>${ice}${gl}${drips}</svg></div></div>`;
  }
  function baubles(seed) {
    const r = rng(seed + 9);
    const cols = ['#e63946', '#ffd166', '#4cc9f0', '#b388ff', '#06d6a0', '#ff7eb6'];
    const xs = [9, 24, 40, 60, 76, 91]; const lens = [16, 30, 12, 24, 34, 14];
    return `<div class="lx-baubles">${xs.map((x, i) => `<span style="left:${x}%;--len:${lens[i]}px;--z:${(13 + r() * 5).toFixed(0)}px;--c:${cols[i]};--d:${f1(2.2 + r() * 1.4)}s;--dl:-${f1(r() * 2)}s"><b></b></span>`).join('')}</div>`;
  }
  const MISTLE = '<svg class="lx-mistle" viewBox="0 0 60 64"><path d="M30 0v20" stroke="#e9e2d0" stroke-width="1.2"/><g fill="#4f9a3f"><ellipse cx="19" cy="34" rx="12" ry="5" transform="rotate(32 19 34)"/><ellipse cx="41" cy="34" rx="12" ry="5" transform="rotate(-32 41 34)"/><ellipse cx="24" cy="45" rx="11" ry="4.6" transform="rotate(64 24 45)" fill="#3f8532"/><ellipse cx="36" cy="45" rx="11" ry="4.6" transform="rotate(-64 36 45)" fill="#3f8532"/></g><path d="M30 22v16" stroke="#3f7a2e" stroke-width="2"/><g fill="#f6f6ee"><circle cx="27" cy="32" r="3.4"/><circle cx="33.5" cy="31" r="3.4"/><circle cx="30" cy="37" r="3.4"/></g><g fill="#fff" opacity=".8"><circle cx="26" cy="31" r="1"/><circle cx="32.5" cy="30" r="1"/></g><path d="M30 21c-5-6-12-6-11-1 1 3 6 3 11 1Zm0 0c5-6 12-6 11-1-1 3-6 3-11 1Z" fill="#d62839"/><path d="M29 22l-4 9 3-1 1 3 2-11Zm2 0 4 9-3-1-1 3-2-11Z" fill="#b81e2e"/><circle cx="30" cy="21" r="2.4" fill="#e63946"/></svg>';
  const FLAKE = '<svg viewBox="0 0 24 24"><g stroke="#eaf7ff" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M12 1.5v21M2.9 6.75l18.2 10.5M2.9 17.25l18.2-10.5"/><path d="M9.5 3.5 12 5.6l2.5-2.1M9.5 20.5 12 18.4l2.5 2.1M3.4 10.2l3.1-1.1-.6-3.2M20.6 13.8l-3.1 1.1.6 3.2M3.4 13.8l3.1 1.1-.6 3.2M20.6 10.2l-3.1-1.1.6-3.2"/></g></svg>';
  function flames(seed) {
    const r = rng(seed + 13); let g = '';
    const n = 13;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (400 / n) + (r() - 0.5) * 10; const w = 34 + r() * 22; const h = 30 + r() * 30;
      const p = (k) => { const ww = w * k; const hh = h * k; return `M${f1(x - ww / 2)} 64C${f1(x - ww / 2)} ${f1(64 - hh * 0.4)} ${f1(x - ww / 6)} ${f1(64 - hh * 0.62)} ${f1(x)} ${f1(64 - hh)}C${f1(x + ww / 6)} ${f1(64 - hh * 0.62)} ${f1(x + ww / 2)} ${f1(64 - hh * 0.4)} ${f1(x + ww / 2)} 64Z`; };
      g += `<g style="--d:${f1(0.5 + r() * 0.5)}s;--dl:-${f1(r())}s"><path d="${p(1)}" fill="#ff4d1a" opacity=".85"/><path d="${p(0.7)}" fill="#ff9a1f"/><path d="${p(0.42)}" fill="#ffe27a"/></g>`;
    }
    const e = rng(seed + 17); let em = '';
    for (let i = 0; i < 12; i++) em += `<i style="--x:${f1(4 + e() * 92)}%;--s:${f1(2 + e() * 2.4)}px;--d:${f1(1.8 + e() * 1.8)}s;--dl:-${f1(e() * 3)}s;--dx:${((e() - 0.5) * 30).toFixed(0)}px"></i>`;
    return `<div class="lx-layer fx"><div class="lx-fireglow"></div><div class="lx-flames"><svg viewBox="0 0 400 64" preserveAspectRatio="none">${g}</svg></div><div class="lx-embers">${em}</div></div>`;
  }
  const BAT = '<svg viewBox="0 0 40 20"><path class="w" d="M20 8c-2-3-6-6-10-5 2 1 2 3 1 4-3-2-7-2-11 0 4 1 6 4 6 7 2-2 5-2 7 0 1-2 4-3 7-3 3 0 6 1 7 3 2-2 5-2 7 0 0-3 2-6 6-7-4-2-8-2-11 0-1-1-1-3 1-4-4-1-8 2-10 5Z" fill="#14101f"/><circle cx="20" cy="9" r="2.6" fill="#14101f"/></svg>';
  function butterfly(c1, c2) {
    return `<svg viewBox="0 0 40 32"><g class="wl"><path d="M19 15C12 2 2 2 3 10c1 6 8 7 16 6Z" fill="${c1}"/><path d="M19 17c-7 0-12 4-10 9 2 4 8 1 10-8Z" fill="${c2}"/><circle cx="9" cy="10" r="1.6" fill="#fff" opacity=".6"/></g><g class="wr"><path d="M21 15C28 2 38 2 37 10c-1 6-8 7-16 6Z" fill="${c1}"/><path d="M21 17c7 0 12 4 10 9-2 4-8 1-10-8Z" fill="${c2}"/><circle cx="31" cy="10" r="1.6" fill="#fff" opacity=".6"/></g><rect x="19" y="10" width="2" height="14" rx="1" fill="#2b2130"/><path d="M20 10c-1-4-3-6-5-7M20 10c1-4 3-6 5-7" stroke="#2b2130" stroke-width=".8" fill="none"/></svg>`;
  }
  const CLOUD = '<svg viewBox="0 0 64 32"><path d="M14 30h38a10 10 0 0 0 1-20 14 14 0 0 0-26-4 10 10 0 0 0-13 7 9 9 0 0 0 0 17Z" fill="#fff"/></svg>';
  const BOLT = (x) => `<svg viewBox="0 0 40 100" preserveAspectRatio="xMidYMin meet" style="left:${x}%"><path d="M24 0 12 38h9L10 70h8L4 100" fill="none" stroke="#eef4ff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 38 2 52M18 70l12 10" fill="none" stroke="#dbe7ff" stroke-width="1.3" stroke-linecap="round"/></svg>`;
  const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789<>/{}=+*';
  function coderain(w, seed) {
    const r = rng(seed + 21); const n = Math.max(10, Math.round(w / 15)); let h = '';
    for (let i = 0; i < n; i++) {
      let s = ''; const len = 8 + Math.floor(r() * 9);
      for (let k = 0; k < len; k++) s += GLYPHS[Math.floor(r() * GLYPHS.length)];
      h += `<span style="--x:${f1((i + 0.2 + r() * 0.6) * (100 / n))}%;--d:${f1(1.8 + r() * 2.4)}s;--dl:-${f1(r() * 4)}s">${s}</span>`;
    }
    return h;
  }
  const SANTA = '<svg viewBox="0 0 100 80"><path d="M14 58C22 30 46 8 70 12c12 2 20 12 22 24-8-8-18-10-24-4-8 8-6 22-4 30Z" fill="#d81f2a"/><path d="M60 14c10-2 22 4 26 16" stroke="#a5141d" stroke-width="3" fill="none" opacity=".5"/><g class="pom"><circle cx="91" cy="40" r="9" fill="#fff"/><circle cx="88" cy="37" r="3" fill="#e9eef5"/></g><rect x="6" y="52" width="66" height="20" rx="10" fill="#fff"/><g fill="#e9eef5"><circle cx="16" cy="62" r="4"/><circle cx="30" cy="64" r="4"/><circle cx="44" cy="61" r="4"/><circle cx="58" cy="64" r="4"/></g></svg>';
  const CROWN = '<svg viewBox="0 0 100 64"><path d="M8 54 4 16l22 18L50 4l24 30 22-18-4 38Z" fill="#f6c13d" stroke="#b9861b" stroke-width="3" stroke-linejoin="round"/><rect x="8" y="50" width="84" height="10" rx="3" fill="#e2a82a" stroke="#b9861b" stroke-width="2.5"/><circle class="gem" cx="50" cy="34" r="6" fill="#e3263b"/><circle class="gem" style="animation-delay:.6s" cx="27" cy="40" r="4.5" fill="#3aa0ff"/><circle class="gem" style="animation-delay:1.2s" cx="73" cy="40" r="4.5" fill="#2fd07c"/><circle cx="48" cy="32" r="1.8" fill="#fff" opacity=".7"/></svg>';
  const HALO = '<svg viewBox="0 0 100 34"><ellipse class="gl" cx="50" cy="17" rx="40" ry="11" fill="none" stroke="#ffe8a3" stroke-width="7" opacity=".35"/><ellipse cx="50" cy="17" rx="40" ry="11" fill="none" stroke="#ffd95a" stroke-width="3.5"/></svg>';
  const EARS = '<svg viewBox="0 0 120 50"><g class="er"><path d="M6 48 16 4l30 28Z" fill="#2a2a33" stroke="#15151b" stroke-width="2" stroke-linejoin="round"/><path d="M15 40 20 16l16 15Z" fill="#ff9ec4"/></g><g class="er" style="animation-delay:-2.1s"><path d="M114 48 104 4 74 32Z" fill="#2a2a33" stroke="#15151b" stroke-width="2" stroke-linejoin="round"/><path d="M105 40l-5-24-16 15Z" fill="#ff9ec4"/></g></svg>';
  const ANTLER = '<path d="M40 62C36 46 28 30 16 8M31 38C23 34 15 33 7 34M24 25c3-8 5-14 4-21M19 17c-6-1-10-5-12-11" fill="none" stroke="#6e3f1a" stroke-width="8" stroke-linecap="round"/><path d="M40 62C36 46 28 30 16 8M31 38C23 34 15 33 7 34M24 25c3-8 5-14 4-21M19 17c-6-1-10-5-12-11" fill="none" stroke="#a8713d" stroke-width="2.2" stroke-linecap="round"/>';
  const ANTLERS = `<svg viewBox="0 0 120 64"><g class="ant">${ANTLER}<g transform="translate(120 0) scale(-1 1)">${ANTLER}</g></g><g class="bell"><path d="M9 35v7" stroke="#c9a227" stroke-width="1.4"/><circle cx="9" cy="46" r="4.4" fill="#f2c14e"/><path d="M6 47.6h6" stroke="#9c7a12" stroke-width="1"/><circle cx="7.6" cy="44.4" r="1.2" fill="#fff" opacity=".75"/></g><g transform="translate(60 52)"><path d="M0 0c-5-6-12-6-11-1 1 3 6 3 11 1Zm0 0c5-6 12-6 11-1-1 3-6 3-11 1Z" fill="#d62839"/><circle r="2.6" fill="#e63946"/></g></svg>`;
  const BOW = '<svg viewBox="0 0 90 70"><g class="tails"><path d="M40 33c-6 10-12 20-18 30l7-1 3 6c4-11 8-22 11-33Z" fill="#f47aa6"/><path d="M50 33c6 10 12 20 18 30l-7-1-3 6c-4-11-8-22-11-33Z" fill="#e8628f"/></g><path d="M44 30C34 14 14 6 8 16c-6 10 6 24 36 18Z" fill="#ff8fb8"/><path d="M46 30C56 14 76 6 82 16c6 10-6 24-36 18Z" fill="#ff8fb8"/><path d="M40 30c-8-8-18-12-24-9M50 30c8-8 18-12 24-9" stroke="#e8628f" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M14 15c4-3 10-3 16 0M60 15c4-3 10-3 16 0" stroke="#ffd0e2" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="38" y="24" width="14" height="14" rx="5" fill="#f06f9f"/><path d="M41 27.5c3-1 6-1 8 0" stroke="#ffc3da" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
  const EAR = '<path d="M30 98C18 70 14 30 24 10c8-14 20-4 20 14 0 26-4 50-6 74Z" fill="#fbfbff" stroke="#d6d6e4" stroke-width="2"/><path d="M31 88C24 66 22 36 27 20c4-8 10-2 10 8 0 20-3 42-6 60Z" fill="#ffc6d9"/>';
  const BUNNY = `<svg viewBox="0 0 100 100"><g>${EAR}</g><g transform="translate(100 0) scale(-1 1)"><g class="flop">${EAR}</g></g></svg>`;
  function flowercrown() {
    const cols = [['#ffffff', '#ffcc33'], ['#ffb3cf', '#ff7aa8'], ['#d9c2ff', '#9b7bff'], ['#ffd3a8', '#ff9f43'], ['#ffffff', '#ffcc33'], ['#ffb3cf', '#ff7aa8'], ['#d9c2ff', '#9b7bff']];
    const n = cols.length; let leaves = ''; let flowers = '';
    for (let i = 0; i < n; i++) {
      const a = (-155 + (130 * i) / (n - 1)) * Math.PI / 180; const x = 60 + 54 * Math.cos(a); const y = 78 + 54 * Math.sin(a);
      if (i < n - 1) { const b = (-155 + (130 * (i + 0.5)) / (n - 1)) * Math.PI / 180; const lx = 60 + 56 * Math.cos(b); const ly = 78 + 56 * Math.sin(b); leaves += `<ellipse cx="${f1(lx)}" cy="${f1(ly)}" rx="6" ry="2.6" fill="#5fb35a" transform="rotate(${f1(b * 180 / Math.PI + 90)} ${f1(lx)} ${f1(ly)})"/>`; }
      const [pc, cc] = cols[i]; const rr = i % 2 ? 6 : 7.2; let petals = '';
      for (let k = 0; k < 5; k++) { const pa = (k * 72 + i * 17) * Math.PI / 180; petals += `<circle cx="${f1(x + rr * Math.cos(pa))}" cy="${f1(y + rr * Math.sin(pa))}" r="${f1(rr * 0.82)}" fill="${pc}"/>`; }
      flowers += `<g class="fw" style="--dl:-${f1(i * 0.4)}s">${petals}<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 0.6)}" fill="${cc}"/></g>`;
    }
    return `<svg viewBox="0 0 120 72"><path d="M10 59A54 54 0 0 1 110 59" fill="none" stroke="#4a8f45" stroke-width="2.2"/>${leaves}${flowers}</svg>`;
  }
  const HEADSET = '<svg viewBox="0 0 140 112"><defs><linearGradient id="hsB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4e60"/><stop offset="1" stop-color="#22232c"/></linearGradient><linearGradient id="hsC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3c4b"/><stop offset="1" stop-color="#121219"/></linearGradient><linearGradient id="hsL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3bb0"/><stop offset=".5" stop-color="#7a5cff"/><stop offset="1" stop-color="#2ee6ff"/></linearGradient></defs><path d="M23 68C23 8 117 8 117 68" fill="none" stroke="#0c0c12" stroke-width="14" stroke-linecap="round"/><path d="M23 68C23 8 117 8 117 68" fill="none" stroke="url(#hsB)" stroke-width="9" stroke-linecap="round"/><path d="M33 40C42 18 98 18 107 40" fill="none" stroke="#c4c8dc" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><path d="M44 22c16-7 36-7 52 0" fill="none" stroke="#2c2e3a" stroke-width="7" stroke-linecap="round"/><rect x="17" y="56" width="12" height="10" rx="3" fill="#5c5f73"/><rect x="111" y="56" width="12" height="10" rx="3" fill="#5c5f73"/><rect x="3" y="58" width="36" height="48" rx="16" fill="url(#hsC)" stroke="#08080c" stroke-width="2"/><rect x="101" y="58" width="36" height="48" rx="16" fill="url(#hsC)" stroke="#08080c" stroke-width="2"/><rect class="rg" x="9" y="64" width="24" height="36" rx="11" fill="none" stroke="url(#hsL)" stroke-width="3.2"/><rect class="rg" style="animation-delay:-1.5s" x="107" y="64" width="24" height="36" rx="11" fill="none" stroke="url(#hsL)" stroke-width="3.2"/><rect class="rg glow" x="9" y="64" width="24" height="36" rx="11" fill="none" stroke="url(#hsL)" stroke-width="7" opacity=".35"/><rect class="rg glow" style="animation-delay:-1.5s" x="107" y="64" width="24" height="36" rx="11" fill="none" stroke="url(#hsL)" stroke-width="7" opacity=".35"/><path d="M14 64h14M112 64h14" stroke="#fff" stroke-opacity=".18" stroke-width="2" stroke-linecap="round"/><path d="M24 100c4 9 16 11 30 8" fill="none" stroke="#17171f" stroke-width="4.4" stroke-linecap="round"/><rect x="50" y="102.5" width="12" height="8" rx="4" fill="#17171f"/><circle class="mic" cx="59" cy="106.5" r="1.7" fill="#ff4545"/></svg>';
  function wreath() {
    let leaves = ''; let berries = ''; let lights = '';
    const greens = ['#1e7b3a', '#2a9a4b', '#17642f'];
    for (const [rad, cnt, off] of [[44, 30, 0], [38, 26, 7]]) {
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + off * Math.PI / 180; const x = 50 + rad * Math.cos(a); const y = 50 + rad * Math.sin(a);
        leaves += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="7.6" ry="3.3" fill="${greens[i % 3]}" transform="rotate(${f1(a * 180 / Math.PI + 90 + (i % 2 ? 28 : -28))} ${f1(x)} ${f1(y)})"/>`;
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + 0.3; const x = 50 + 41 * Math.cos(a); const y = 50 + 41 * Math.sin(a);
      berries += `<circle cx="${f1(x - 2)}" cy="${f1(y)}" r="2.6" fill="#d62839"/><circle cx="${f1(x + 2)}" cy="${f1(y - 1.5)}" r="2.4" fill="#e63946"/><circle cx="${f1(x + 0.5)}" cy="${f1(y + 2.2)}" r="2.3" fill="#c1121f"/><circle cx="${f1(x - 2.6)}" cy="${f1(y - 0.8)}" r=".8" fill="#fff" opacity=".7"/>`;
    }
    const lc = ['#ffd36b', '#ff6b6b', '#7ee0ff', '#fff3b0'];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2; const x = 50 + 46.5 * Math.cos(a); const y = 50 + 46.5 * Math.sin(a);
      lights += `<g class="tw" style="animation-delay:${f1((i * 0.23) % 1.6)}s"><circle cx="${f1(x)}" cy="${f1(y)}" r="3.4" fill="${lc[i % 4]}" opacity=".3"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.5" fill="${lc[i % 4]}"/></g>`;
    }
    // The bow sits on top, so the wreath never covers the name under the picture.
    const bow = '<g transform="translate(50 8)"><path d="M-1 1-7 13l4-1 2 4 2-15Zm2 0 6 12-4-1-2 4-2-15Z" fill="#b81e2e"/><path d="M0 0c-8-8-17-7-15-1 2 4 9 4 15 1Zm0 0c8-8 17-7 15-1-2 4-9 4-15 1Z" fill="#d62839"/><circle r="3" fill="#e63946"/></g>';
    return `<svg class="lx-wreath" viewBox="0 0 100 100" style="overflow:visible">${leaves}${berries}${lights}${bow}</svg>`;
  }
  function snowglobe(seed) {
    const r = rng(seed + 31); let flakes = '';
    for (let i = 0; i < 22; i++) flakes += `<i style="left:${f1(r() * 100)}%;--s:${f1(1.6 + r() * 2.6)}px;--d:${f1(3.5 + r() * 4)}s;--dl:-${f1(r() * 7)}s;--dx:${((r() - 0.5) * 30).toFixed(0)}px"></i>`;
    const glass = '<svg class="lx-globe-glass" viewBox="0 0 100 100"><circle cx="50" cy="45" r="43" fill="rgba(190,225,255,.10)" stroke="rgba(255,255,255,.7)" stroke-width="1.6"/><path d="M20 32a34 34 0 0 1 23-20" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5" fill="none"/><circle cx="18" cy="43" r="2" fill="#fff" opacity=".55"/><path d="M31 80h38l4 8H27Z" fill="#c9962b"/><rect x="24" y="87" width="52" height="6" rx="2.5" fill="#9c7420"/><path d="M35 84h30" stroke="#f2d48a" stroke-width="1.3" opacity=".75"/></svg>';
    return `<div class="lx-globe">${flakes}</div>${glass}`;
  }
  const ORBIT = '<svg class="lx-orbit" viewBox="0 0 100 100" style="overflow:visible"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(190,205,255,.55)" stroke-width="1.1" stroke-dasharray="2.5 2.5"/><circle cx="50" cy="50" r="36" fill="none" stroke="rgba(190,205,255,.3)" stroke-width=".8" stroke-dasharray="1 2.5"/><g class="sp"><circle cx="94" cy="50" r="6.4" fill="#ffb86b"/><circle cx="92" cy="48" r="2" fill="#fff" opacity=".45"/><ellipse cx="94" cy="50" rx="8.5" ry="2.6" fill="none" stroke="#ffe0b3" stroke-width="1.2" transform="rotate(-24 94 50)"/><circle cx="6" cy="50" r="4.4" fill="#7ad7ff"/><circle cx="5" cy="49" r="1.1" fill="#fff" opacity=".6"/></g><g class="sp2"><circle cx="50" cy="14" r="2.4" fill="#f5f3ff"/><circle cx="50" cy="86" r="1.8" fill="#c9a8ff"/></g></svg>';
  const VINYL = '<svg class="lx-vinyl" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#0a0a0d"/><circle cx="50" cy="50" r="40" fill="none" stroke="#2a2a34" stroke-width="1"/><circle cx="50" cy="50" r="34" fill="none" stroke="#1c1c25" stroke-width="1"/><circle cx="50" cy="50" r="28" fill="none" stroke="#2a2a34" stroke-width="1"/><circle cx="50" cy="50" r="22" fill="none" stroke="#1c1c25" stroke-width="1"/><circle cx="50" cy="50" r="15" fill="#ff5fb8"/><circle cx="50" cy="50" r="3.2" fill="#0a0a0d"/><path d="M50 8a42 42 0 0 1 30 12" fill="none" stroke="#fff" stroke-width="2" opacity=".18" stroke-linecap="round"/></svg>';
  const PIXEL = '<svg class="lx-pixelheart" viewBox="0 0 36 32"><path d="M6 2h6v4h4V2h6v4h6v4h4v8h-4v4h-4v4h-4v4h-4v-4H8v-4H4v-4H2V6h4Z" fill="#ff2d6e"/><path d="M8 6h4v4H8Zm16 0h4v4h-4ZM10 10h4v4h-4Zm12 0h4v4h-4Z" fill="#ff8fb8" opacity=".8"/><path d="M6 2h6v4h4V2h6v4h6" fill="none" stroke="#ffd0e2" stroke-width="1.2" opacity=".7"/></svg>';
  const WINGS = '<svg class="lx-wings" viewBox="0 0 200 100"><defs><linearGradient id="lw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c7d6f2"/><stop offset=".7" stop-color="#7c8bab"/><stop offset="1" stop-color="#eef5ff"/></linearGradient></defs><path d="M100 62C76 22 36 4 4 14c16 8 28 20 32 34-16-4-28 0-34 10 20 0 34 8 44 22 10 14 28 18 48 10Z" fill="url(#lw)" stroke="#8fa2c4" stroke-width="1.2"/><g fill="none" stroke="#8fa2c4" stroke-width="1" opacity=".7"><path d="M24 18c14 8 26 20 34 36M14 38c14 2 26 10 36 24M10 26c10 6 20 14 28 26"/></g><g transform="translate(200 0) scale(-1 1)"><path d="M100 62C76 22 36 4 4 14c16 8 28 20 32 34-16-4-28 0-34 10 20 0 34 8 44 22 10 14 28 18 48 10Z" fill="url(#lw)" stroke="#8fa2c4" stroke-width="1.2"/><g fill="none" stroke="#8fa2c4" stroke-width="1" opacity=".7"><path d="M24 18c14 8 26 20 34 36M14 38c14 2 26 10 36 24M10 26c10 6 20 14 28 26"/></g></g></svg>';
  const SPARK = '<svg viewBox="0 0 20 20"><path d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z" fill="#fff6c9"/></svg>';

  // Head pieces are placed from the avatar: x/y/w are in avatar widths, r is a tilt in degrees.
  const HEAD = {
    santa: { svg: () => SANTA, x: -0.2, y: -0.42, w: 0.9, r: -18 },
    crown: { svg: () => CROWN, x: 0.13, y: -0.47, w: 0.74, r: -9 },
    halo: { svg: () => HALO, x: 0.1, y: -0.26, w: 0.8 },
    catears: { svg: () => EARS, x: -0.06, y: -0.24, w: 1.12 },
    antlers: { svg: () => ANTLERS, x: -0.26, y: -0.6, w: 1.52 },
    bow: { svg: () => BOW, x: 0.36, y: -0.34, w: 0.92, r: 14 },
    bunny: { svg: () => BUNNY, x: 0.02, y: -0.76, w: 0.96 },
    flowercrown: { svg: flowercrown, x: -0.1, y: -0.3, w: 1.2 },
    wings: { svg: () => WINGS, x: -0.5, y: -0.02, w: 2.0 },
    headset: { svg: () => HEADSET, x: -0.2, y: -0.27, w: 1.4 }
  };
  // Rings sit centred on the avatar; s is their size in avatar widths.
  const RING = {
    wreath: { html: wreath, s: 1.3 },
    snowglobe: { html: (seed) => snowglobe(seed), s: 1.18, dy: 0 },
    rgb: { html: () => '<div class="lx-rgb blur"></div><div class="lx-rgb"></div>', s: 1.12 },
    orbit: { html: () => ORBIT, s: 1.62 }
  };
  const NAME_CLASS = { glitch: 'lx-nm-glitch', rainbowname: 'lx-nm-rainbow', goldname: 'lx-nm-gold', chrome: 'lx-nm-chrome', holo: 'lx-nm-holo' };

  function bannerHeight(card) { const b = card.querySelector('.banner'); return b ? b.offsetHeight || 120 : 120; }
  function avatarBox(card, avatar) {
    const cr = card.getBoundingClientRect(); const ar = avatar.getBoundingClientRect();
    const k = cr.width && card.offsetWidth ? cr.width / card.offsetWidth : 1;
    return { x: (ar.left - cr.left) / k, y: (ar.top - cr.top) / k, w: ar.width / k };
  }

  // Removes old accessories, then draws `ids` (one per slot) on the card.
  function apply(card, avatar, ids, opts = {}) {
    if (!card) return;
    ensureCSS(card.ownerDocument);
    card.querySelectorAll('.lx-layer,.lx-over,.lx-head,.lx-ring,.lx-spark').forEach((x) => x.remove());
    for (const n of [opts.nameEl, ...card.querySelectorAll('[class*="lx-nm-"]')]) {
      if (n && n.classList) [...n.classList].filter((c) => c.startsWith('lx-nm-')).forEach((c) => n.classList.remove(c));
    }
    const pick = {};
    for (const id of (ids || [])) { const a = BY[id]; if (a && !pick[a.slot]) pick[a.slot] = a; }
    const list = Object.values(pick);
    if (!list.length) return;
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
    // The picture sits above banner effects and particles (clouds, code rain, snow) but under hats and rings.
    if (avatar) { if (getComputedStyle(avatar).position === 'static') avatar.style.position = 'relative'; avatar.classList.add('lx-av'); }
    const seed = (opts.seed || 1) + 1;
    const bh = bannerHeight(card);
    const cw = card.offsetWidth || 250;
    const u = Math.max(0.6, Math.min(1.6, cw / 250)).toFixed(3);
    card.style.setProperty('--u', u);
    const back = []; const over = [];
    for (const a of list) {
      switch (a.id) {
        case 'snow': case 'sakura': case 'stars': case 'hearts': back.push(particles(a.id, seed)); break;
        case 'y2k': back.push(y2k(seed)); break;
        case 'confetti': case 'bubbles': case 'fireflies': back.push(particles(a.id, seed)); break;
        case 'plasma': back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-plasma"></div></div>`); break;
        case 'auroraglass': back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-aurora" style="opacity:.8"></div></div>`); over.push('<div class="lx-pack lx-auroraglass"></div>'); break;
        case 'emberframe': back.push(flames(seed)); over.push('<div class="lx-pack lx-emberframe"></div>'); break;
        case 'pixelbloom': back.push(particles('stars', seed + 4)); over.push('<div class="lx-pack lx-pixelbloom"></div>'); break;
        case 'laceframe': back.push(particles('hearts', seed + 5)); over.push('<div class="lx-pack lx-laceframe"><span class="lx-lace-bow">' + BOW + '</span></div>'); break;
        case 'crtframe': over.push('<div class="lx-pack lx-crtframe"></div>'); break;
        case 'chromeframe': over.push('<div class="lx-pack lx-chromeframe"></div>'); break;
        case 'holoframe': over.push('<div class="lx-pack lx-holoframe"></div>'); break;
        case 'neonframe': over.push('<div class="lx-pack lx-neonframe"></div>'); break;
        case 'glassframe': over.push('<div class="lx-pack lx-glassframe"></div>'); break;
        case 'vinyl': over.push(VINYL); break;
        case 'pixelheart': over.push(PIXEL); break;
        case 'lights': over.push(lights(cw)); break;
        case 'icicles': back.push(icicles(cw, seed)); break;
        case 'baubles': over.push(baubles(seed)); break;
        case 'mistletoe': over.push(MISTLE); break;
        case 'holly': over.push(HOLLY.replace('X', 'tl') + HOLLY.replace('X', 'br')); break;
        case 'pumpkin': over.push(PUMPKIN); break;
        case 'tree': over.push(TREE); break;
        case 'presents': over.push(PRESENTS); break;
        case 'gingerbread': over.push(GINGER); break;
        case 'candy': over.push('<div class="lx-candy"></div>'); break;
        case 'neon': over.push('<div class="lx-neon glow"></div><div class="lx-neon"></div>'); break;
        case 'frost': over.push('<div class="lx-frost"></div>' + [['left:6px;top:6px', 0], ['right:6px;top:6px', -3], ['left:6px;bottom:6px', -7], ['right:6px;bottom:6px', -10]].map(([pos, d]) => `<span class="lx-flake" style="${pos};animation-delay:${d}s">${FLAKE}</span>`).join('')); break;
        case 'fire': back.push(flames(seed)); break;
        case 'aurora': back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-aurora"></div></div>`); break;
        case 'bats': { const r = rng(seed + 3); back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-bats"><span class="lx-moon"></span>${[0, 1, 2, 3, 4].map((i) => BAT.replace('<svg ', `<svg style="--y:${(10 + r() * Math.max(10, bh - 44)).toFixed(0)}px;--d:${f1(6 + r() * 5)}s;--dl:-${f1(i * 2.2)}s" `)).join('')}</div></div>`); break; }
        case 'butterflies': { const r = rng(seed + 4); const cs = [['#5ab0ff', '#2f6fd6'], ['#ff9ed2', '#e0559c'], ['#ffd36b', '#f39c12']]; back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-bfly">${cs.map(([a1, a2], i) => butterfly(a1, a2).replace('<svg ', `<svg style="--y:${(8 + r() * Math.max(10, bh - 34)).toFixed(0)}px;--d:${f1(8 + r() * 5)}s;--dl:-${f1(i * 3.4)}s" `)).join('')}</div></div>`); break; }
        case 'clouds': { const r = rng(seed + 6); back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-clouds"></div><div class="lx-clouds2">${[0, 1, 2, 3].map((i) => CLOUD.replace('<svg ', `<svg style="--y:${(r() * Math.max(6, bh - 30)).toFixed(0)}px;--w:${(42 + r() * 40).toFixed(0)}px;--o:${(0.55 + r() * 0.4).toFixed(2)};--d:${f1(16 + r() * 14)}s;--dl:-${f1(i * 6 + r() * 4)}s" `)).join('')}</div></div>`); break; }
        case 'lightning': back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-storm"><div class="fl"></div>${BOLT(66)}${BOLT(18).replace('style="', 'style="--dl:-2.6s;')}</div></div>`); break;
        case 'coderain': back.push(`<div class="lx-layer" style="--bh:${bh}px"><div class="lx-rain">${coderain(cw, seed)}</div></div>`); break;
        default: break;
      }
    }
    if (back.length) card.insertAdjacentHTML('beforeend', back.join(''));
    if (over.length) card.insertAdjacentHTML('beforeend', `<div class="lx-over">${over.join('')}</div>`);
    if (avatar && (pick.head || pick.ring)) {
      // Placed in the card (not inside the round, clipped avatar), sized and positioned from the avatar.
      const b = avatarBox(card, avatar);
      if (pick.ring && pick.ring.img) {
        // Frames are 700x622 with an off-centre window, so size and nudge them from the measured
        // hole (hx/hy/hd) so the picture lands exactly inside the artwork instead of floating off.
        const r = pick.ring; const ar = 622 / 700;
        const s = b.w / (r.hd || 0.46);
        const left = b.x + b.w / 2 - (r.hx != null ? r.hx : 0.5) * s;
        const top = b.y + b.w / 2 - (r.hy != null ? r.hy : 0.5) * s * ar;
        card.insertAdjacentHTML('beforeend', `<div class="lx-ring lx-imgring lx-${r.id}" style="left:${f1(left)}px;top:${f1(top)}px;width:${f1(s)}px;height:${f1(s * ar)}px"><img src="${IMG_BASE}${r.img}" alt=""></div>`);
      }
      if (pick.ring && RING[pick.ring.id]) {
        const g = RING[pick.ring.id]; const s = b.w * g.s;
        card.insertAdjacentHTML('beforeend', `<div class="lx-ring lx-${pick.ring.id}" style="left:${f1(b.x + b.w / 2 - s / 2)}px;top:${f1(b.y + b.w / 2 - s / 2 + b.w * (g.dy || 0))}px;width:${f1(s)}px;height:${f1(s)}px">${g.html(seed)}</div>`);
      }
      if (pick.head && HEAD[pick.head.id]) {
        const g = HEAD[pick.head.id];
        card.insertAdjacentHTML('beforeend', `<div class="lx-head lx-${pick.head.id}" style="left:${f1(b.x + b.w * g.x)}px;top:${f1(b.y + b.w * g.y)}px;width:${f1(b.w * g.w)}px;rotate:${g.r || 0}deg">${g.svg(seed)}</div>`);
      }
    }
    if (pick.name && opts.nameEl) {
      const n = opts.nameEl;
      if (NAME_CLASS[pick.name.id]) n.classList.add(NAME_CLASS[pick.name.id]);
      else {
        if (getComputedStyle(n).position === 'static') n.style.position = 'relative';
        n.insertAdjacentHTML('beforeend', [[-22, 4, 0], [104, -26, 0.5], [106, 62, 1], [-14, 70, 1.3]].map(([x, y, d]) => `<span class="lx-spark" style="left:${x}%;top:${y}%;--dl:${d}s">${SPARK}</span>`).join(''));
      }
    }
  }

  window.LucentAccessories = { LIST, BY, SETS, apply };
})();
