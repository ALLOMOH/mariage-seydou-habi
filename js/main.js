(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const un = (sel) => document.querySelector(sel);
  const tous = (sel) => [...document.querySelectorAll(sel)];
  const env = $("env"), carte = $("carte"), mini = $("mini"), son = $("son"), musique = $("musique"), revoir = $("revoir");
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let anims = [], etat = "fermee";

  /* ---------- Animation : tout est placé sur une seule ligne de temps (millisecondes) ---------- */
  function anime(el, images, debut, duree, easing = "linear") {
    const a = el.animate(images, { delay: debut, duration: duree, easing, fill: "both" });
    anims.push(a);
    return a;
  }
  const DOUX = "cubic-bezier(.22,.7,.2,1)", REBOND = "cubic-bezier(.3,1.5,.5,1)";
  // Écriture linéaire de gauche à droite (les marges négatives laissent passer les boucles des lettres)
  const ecrire = (el, t, d) => anime(el, [{ clipPath: "inset(-40% 112% -40% -12%)" }, { clipPath: "inset(-40% -12% -40% -12%)" }], t, d);
  const deployer = (el, t, d) => anime(el, [{ clipPath: "inset(0 50% 0 50%)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { clipPath: "inset(0 0% 0 0%)", opacity: 1 }], t, d, "ease-in-out");

  // Trajet de la carte : de l'enveloppe jusqu'au plein écran.
  // `depart` = décalage et échelle de la petite carte au moment où elle quitte l'enveloppe.
  function trajetCarte(depart) {
    const p = (x, y, tour, sx, sy) => ({ transform: `perspective(1800px) translate3d(${x}px, ${y}px, 0) rotateY(${tour}deg) scale(${sx}, ${sy})` });
    // TODO(human): régler la rotation de la carte (nombre de tours, pause, élan). Ici : un tour complet de 360°.
    return [p(depart.x, depart.y, 0, depart.sx, depart.sy), p(0, 0, 360, 1, 1)];
  }

  function ouvrir() {
    if (etat !== "fermee") return;
    etat = "ouverture";
    env.disabled = true;
    lancerMusique();

    const T = { rabat: 450, sortie: 1250, envol: 2650, texte: 5000 };
    const H = env.offsetHeight, descente = H * 0.7, montee = H * 1.02;
    const rm = mini.getBoundingClientRect(), rc = carte.getBoundingClientRect();
    const depart = {
      x: rm.left + rm.width / 2 - (rc.left + rc.width / 2),
      y: rm.top + rm.height / 2 - montee + descente - (rc.top + rc.height / 2),
      sx: rm.width / rc.width, sy: rm.height / rc.height,
    };

    // 1. Le cachet cède dans une gerbe d'étincelles, les fleurs et les bagues s'écartent
    const rs = $("cachet").getBoundingClientRect();
    ciel.gerbe(rs.left + rs.width / 2, rs.top + rs.height / 2, 46);
    anime($("invite"), [{ opacity: 1 }, { opacity: 0 }], 0, 300);
    anime($("cachet"), [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.86)", opacity: 1, offset: 0.3 }, { transform: "scale(1.7)", opacity: 0 }], 0, 620, "ease-out");
    const ecarts = [[".fleurs--g", "-28%", "18%", -10], [".fleurs--d", "-28%", "18%", -10], [".bagues--hg", "-70%", "-30%", -30], [".bagues--bd", "70%", "30%", 30]];
    ecarts.forEach(([s, x, y, r]) => anime(un(s), [{ transform: "none" }, { transform: `translate(${x}, ${y}) rotate(${r}deg)` }], T.rabat, 1500, DOUX));

    // 2. Le rabat se lève
    const rabat = (angle, plan, offset) => ({ transform: `perspective(1400px) rotateX(${angle}deg)`, zIndex: plan, offset });
    anime($("rabat"), [rabat(0, 4, 0), rabat(90, 4, 0.5), rabat(90, 1, 0.5), rabat(180, 1, 1)], T.rabat, 1050, "cubic-bezier(.5,.05,.3,1)"); // à 90°, il passe derrière la carte

    // 3. La carte sort pendant que l'enveloppe descend, puis l'enveloppe s'efface
    anime(mini, [{ transform: "none" }, { transform: `translateY(${-montee}px)` }], T.sortie, T.envol - T.sortie, "cubic-bezier(.45,0,.3,1)");
    anime(env, [{ transform: "none" }, { transform: `translateY(${descente}px)` }], T.sortie, T.envol - T.sortie, "cubic-bezier(.45,0,.3,1)");
    anime(mini, [{ opacity: 1 }, { opacity: 0 }], T.envol + 20, 40);
    anime($("accueil"), [{ transform: "none", opacity: 1 }, { transform: "translateY(60vh) scale(.8)", opacity: 0 }], T.envol, 1000, "ease-in");
    anime($("nuit"), [{ opacity: 0 }, { opacity: 1 }], T.envol - 200, 2000, "ease-in-out");

    // 4. Elle tourne sur elle-même en venant vers nous
    const trajet = calme ? [{ opacity: 0 }, { opacity: 1 }] : trajetCarte(depart);
    trajet[0].visibility = "hidden"; trajet[trajet.length - 1].visibility = "visible"; // visible dès le premier instant du trajet
    anime(carte, trajet, T.envol, calme ? 600 : 2500, "cubic-bezier(.35,.05,.2,1)");

    reveler(T.texte);
  }

  /* ---------- Révélation de l'invitation, ligne après ligne ---------- */
  function reveler(t) {
    const monter = [{ transform: "translateY(60%)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }];
    anime(un(".drape--g img"), monter, t - 500, 1500, DOUX);
    anime(un(".drape--d img"), monter, t - 350, 1500, DOUX);
    anime(un(".noeud"), [{ transform: "scale(0)" }, { transform: "scale(1)" }], t + 900, 700, REBOND);
    anime(un(".alliances--g"), [{ transform: "translateX(-110%) rotate(-40deg)" }, { transform: "none" }], t, 1400, DOUX);
    anime(un(".alliances--d"), [{ transform: "translateX(110%) rotate(40deg)" }, { transform: "none" }], t + 150, 1400, DOUX);

    let c = t + 500; // curseur : moment où la ligne suivante commence
    const lignes = (sel, vitesse) => tous(sel).forEach((l) => { const d = l.textContent.trim().length * vitesse; ecrire(l, c, d); c += d; });

    lignes(".devise .ln", 34);
    deployer(un(".orn--coeur"), c - 250, 700); c += 250;
    const [seydou, habi] = tous(".nom");
    sillage(seydou, ecrire(seydou, c, 1250), c, 1250); c += 1150;
    anime(un(".et"), [{ transform: "scale(0) rotate(-120deg)", opacity: 0 }, { transform: "none", opacity: 1 }], c, 650, REBOND); c += 350;
    sillage(habi, ecrire(habi, c, 1000), c, 1000); c += 1050;
    lignes(".message .ln", 22);
    deployer(un(".orn--haut"), c, 600); c += 250;
    const [avant, apres] = tous(".date .ln");
    ecrire(avant, c, 450); c += 400;
    anime(un(".jour"), [{ transform: "perspective(600px) rotateY(-180deg) scale(0)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "perspective(600px) rotateY(0deg) scale(1)", opacity: 1 }], c, 900, REBOND); c += 450;
    ecrire(apres, c, 480); deployer(un(".orn--bas"), c + 200, 600); c += 650;
    lignes(".lieu .ln", 32); c += 100;
    lignes(".fin .ln", 28); c += 100;
    const [numero1, numero2] = tous(".contacts a");
    ecrire(numero1, c, 600); c += 550;
    anime(un(".barre-num"), [{ opacity: 0 }, { opacity: 1 }], c, 200); c += 100;
    ecrire(numero2, c, 600); c += 650;
    deployer(un(".orn--fin"), c - 100, 700);
    anime(un(".reflet"), [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], c + 400, 1600);
    const fin = anime(un(".reflet"), [{ transform: "translateX(-120%)" }, { transform: "translateX(420%)" }], c + 400, 1600, "ease-in-out");
    fin.onfinish = () => { etat = "ouverte"; revoir.hidden = false; };
    carte.setAttribute("aria-hidden", "false");
  }

  // Poussière d'or qui suit la plume pendant l'écriture d'un prénom
  function sillage(el, a, debut, duree) {
    if (calme) return;
    const suivre = () => {
      if (!anims.includes(a)) return;
      const k = ((a.currentTime ?? 0) - debut) / duree;
      if (k >= 1) return;
      if (k > 0) { const r = el.getBoundingClientRect(); ciel.poussiere(r.left + r.width * k, r.top + r.height * (0.5 + 0.22 * Math.sin(k * 22))); }
      requestAnimationFrame(suivre);
    };
    requestAnimationFrame(suivre);
  }

  function refermer() {
    anims.forEach((a) => { a.onfinish = null; a.cancel(); });
    anims = []; etat = "fermee"; env.disabled = false; revoir.hidden = true;
    carte.setAttribute("aria-hidden", "true");
    env.focus({ preventScroll: true, focusVisible: false });
  }

  /* ---------- Pétales, poussière d'or et étincelles ---------- */
  const ciel = (() => {
    const fond = $("ciel").getContext("2d"), devant = $("etincelles").getContext("2d"); // pétales derrière la carte, étincelles devant
    const ORS = ["#ffe27a", "#e8ad1f", "#fff6cf", "#c98a0c"], images = new Map();
    let L, H, petales = [], eclats = [], avant = 0;
    const al = (a, b) => a + Math.random() * (b - a);
    function taille() {
      const d = Math.min(devicePixelRatio || 1, 2);
      L = innerWidth; H = innerHeight;
      for (const c of [fond, devant]) { c.canvas.width = L * d; c.canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); }
    }
    const petale = (y) => ({ x: al(0, L), y, r: al(6, 13), v: al(22, 46), a: al(0, 6.3), w: al(-1.1, 1.1), d: al(0, 6.3), c: Math.random() < 0.7 ? ["#e01824", "#97060f"] : ["#fff3cf", "#e9c877"] });
    function image(c) {
      const k = document.createElement("canvas"); k.width = k.height = 48;
      const g = k.getContext("2d"), f = g.createLinearGradient(8, 4, 40, 44);
      f.addColorStop(0, c[0]); f.addColorStop(1, c[1]); g.fillStyle = f;
      g.beginPath(); g.moveTo(24, 46); g.bezierCurveTo(2, 34, 2, 6, 17, 4); g.quadraticCurveTo(24, 4, 25, 9); g.quadraticCurveTo(30, 2, 36, 7); g.bezierCurveTo(48, 18, 42, 36, 24, 46); g.fill();
      return k;
    }
    function dessiner(t) {
      const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
      let x = fond;
      x.clearRect(0, 0, L, H);
      for (const p of petales) {
        p.y += p.v * dt; p.d += dt * 0.9; p.a += p.w * dt; p.x += Math.sin(p.d) * 16 * dt;
        if (p.y > H + 20) Object.assign(p, petale(-20));
        if (!images.has(p.c[0])) images.set(p.c[0], image(p.c));
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(0.35 + 0.65 * Math.abs(Math.cos(p.d)), 1); x.globalAlpha = 0.85;
        x.drawImage(images.get(p.c[0]), -p.r, -p.r, p.r * 2, p.r * 2); x.restore();
      }
      eclats = eclats.filter((e) => (e.vie -= dt) > 0);
      x = devant;
      x.clearRect(0, 0, L, H);
      for (const e of eclats) {
        e.vy += e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.985;
        const k = e.vie / e.max, r = e.r * (0.4 + 0.6 * k);
        x.globalAlpha = Math.min(1, k * 1.6); x.fillStyle = e.c; x.beginPath();
        for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.28 : r, w = i * Math.PI / 4 + e.vie * 2; x.lineTo(e.x + Math.cos(w) * q, e.y + Math.sin(w) * q); }
        x.fill();
      }
      x.globalAlpha = 1;
      requestAnimationFrame(dessiner);
    }
    function eclat(px, py, v, r, vie, g) {
      const w = al(0, 6.3), s = al(v * 0.2, v);
      eclats.push({ x: px, y: py, vx: Math.cos(w) * s, vy: Math.sin(w) * s, g, r: al(r * 0.4, r), vie, max: vie, c: ORS[Math.floor(Math.random() * 4)] });
    }
    taille(); addEventListener("resize", taille);
    if (!calme) {
      petales = Array.from({ length: L < 700 ? 14 : 26 }, () => petale(al(-H * 0.6, H)));
      requestAnimationFrame(dessiner);
    }
    return {
      gerbe(px, py, n) { if (!calme) for (let i = 0; i < n; i++) eclat(px, py, 420, 13, al(0.6, 1.5), 260); },
      poussiere(px, py) { for (let i = 0; i < 2; i++) eclat(px + al(-4, 4), py + al(-8, 8), 46, 7, al(0.4, 1), 60); },
    };
  })();

  /* ---------- Musique ---------- */
  const VOLUME = 0.7;
  let fondu = 0, voulue = true; // `voulue` passe à faux quand l'invité coupe le son lui-même
  function volumeVers(cible, ms, fin) {
    cancelAnimationFrame(fondu);
    const de = musique.volume, t0 = performance.now();
    const pas = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      musique.volume = de + (cible - de) * k;
      if (k < 1) fondu = requestAnimationFrame(pas); else if (fin) fin();
    };
    fondu = requestAnimationFrame(pas);
  }
  function afficherSon(actif) {
    const nom = actif ? "Couper la musique" : "Écouter la musique";
    son.setAttribute("aria-pressed", String(actif)); son.setAttribute("aria-label", nom); son.title = nom;
  }
  function lancerMusique() {
    if (!voulue) return;
    if (musique.paused) musique.volume = 0;
    // Le refus est normal tant que l'invité n'a pas touché la page : l'enveloppe relancera la lecture.
    musique.play().then(() => {
      if (!voulue) return musique.pause();
      afficherSon(true); volumeVers(VOLUME, 1500);
    }).catch(() => afficherSon(false));
  }
  son.addEventListener("click", () => {
    voulue = son.getAttribute("aria-pressed") !== "true";
    if (voulue) lancerMusique(); else { afficherSon(false); volumeVers(0, 350, () => musique.pause()); }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) musique.pause();
    else if (voulue && son.getAttribute("aria-pressed") === "true") lancerMusique();
  });

  env.addEventListener("click", ouvrir);
  revoir.addEventListener("click", refermer);
  lancerMusique(); // démarre tout de suite si le navigateur l'autorise
})();
