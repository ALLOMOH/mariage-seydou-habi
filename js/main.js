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
  // Éclat doré qui s'allume sur un texte pendant qu'il s'écrit, puis s'éteint
  const LUEUR = (force) => `0 0 .14em rgb(255 190 30 / ${force}), 0 0 .42em rgb(255 176 10 / ${force})`;
  const illuminer = (el, t, d) => anime(el, [{ textShadow: LUEUR(0) }, { textShadow: LUEUR(1), offset: 0.35 }, { textShadow: LUEUR(0) }], t, d, "ease-in-out");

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
    ciel.explosion(rs.left + rs.width / 2, rs.top + rs.height / 2, 1.8);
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
    anime(un(".feuillage"), [{ transform: "scale(0)" }, { transform: "scale(1)" }], t + 900, 700, REBOND);
    anime(un(".alliances--g"), [{ transform: "translateX(-110%) rotate(-40deg)" }, { transform: "none" }], t, 1400, DOUX);
    anime(un(".alliances--d"), [{ transform: "translateX(110%) rotate(40deg)" }, { transform: "none" }], t + 150, 1400, DOUX);

    let c = t + 500; // curseur : moment où la ligne suivante commence
    const tracer = (l, d) => { sillage(l, ecrire(l, c, d), c, d); illuminer(l, c, d + 1100); c += d; };
    const lignes = (sel, vitesse) => tous(sel).forEach((l) => tracer(l, l.textContent.trim().length * vitesse));
    const petillement = (a, el, force) => { a.onfinish = () => { const r = el.getBoundingClientRect(); ciel.explosion(r.left + r.width / 2, r.top + r.height / 2, force); }; };

    lignes(".devise .ln", 34);
    deployer(un(".orn--coeur"), c - 250, 700); c += 250;
    const [seydou, habi] = tous(".nom");
    sillage(seydou, ecrire(seydou, c, 1250), c, 1250, true); illuminer(seydou, c, 2300); c += 1150;
    anime(un(".et"), [{ transform: "scale(0) rotate(-120deg)", opacity: 0 }, { transform: "none", opacity: 1 }], c, 650, REBOND); c += 350;
    sillage(habi, ecrire(habi, c, 1000), c, 1000, true); illuminer(habi, c, 2100); c += 1050;
    lignes(".message .ln", 22);
    // La date, puis l'horloge dont les aiguilles tournent jusqu'à midi
    tracer(un(".date p > .ln"), 450);
    anime(un(".jour"), [{ transform: "perspective(600px) rotateY(-180deg) scale(0)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "perspective(600px) rotateY(0deg) scale(1)", opacity: 1 }], c, 900, REBOND); c += 450;
    tracer(un(".mois"), 480);
    anime(un(".horloge"), [{ opacity: 0 }, { opacity: 1 }], c, 250);
    anime(un(".cadran"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], c, 800, "ease-in-out");
    const tours = calme ? [0, 0] : [-90, -1080];
    anime(un(".aiguille--h"), [{ transform: `rotate(${tours[0]}deg)` }, { transform: "rotate(0deg)" }], c + 100, 1700, DOUX);
    anime(un(".aiguille--m"), [{ transform: `rotate(${tours[1]}deg)` }, { transform: "rotate(0deg)" }], c + 100, 1700, DOUX); c += 450;
    const heure = un(".heure");
    tracer(heure, 400);
    petillement(anime(heure, [{ transform: "scale(1)" }, { transform: "scale(1.13)", offset: 0.35 }, { transform: "scale(1)" }], c, 600, "ease-in-out"), heure, 0.7);
    deployer(un(".orn--date"), c, 800); c += 300;
    // Le lieu : le repère tombe et se pose
    anime(un(".repere__epingle"), [{ transform: "translateY(-130%)", opacity: 0, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: "none", opacity: 1, offset: 0.55, easing: "ease-out" }, { transform: "translateY(-16%)", offset: 0.75, easing: "ease-in" }, { transform: "none", opacity: 1 }], c, 800);
    anime(un(".repere__socle"), [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], c + 400, 450, REBOND); c += 200;
    lignes(".lieu .ln", 26);
    deployer(un(".orn--lieu"), c - 150, 700); c += 50;
    lignes(".fin .ln", 24); c += 50;
    const [numero1, numero2] = tous(".contacts a");
    tracer(numero1, 550);
    anime(un(".barre-num"), [{ opacity: 0 }, { opacity: 1 }], c, 200); c += 50;
    tracer(numero2, 550);
    const bouquet = un(".orn--fin");
    petillement(deployer(bouquet, c - 100, 700), bouquet, 1.8);
    anime(un(".reflet"), [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], c + 400, 1600);
    const fin = anime(un(".reflet"), [{ transform: "translateX(-120%)" }, { transform: "translateX(420%)" }], c + 400, 1600, "ease-in-out");
    fin.onfinish = () => { etat = "ouverte"; revoir.hidden = false; };
    carte.setAttribute("aria-hidden", "false");
  }

  // Point de lumière et poussière d'or qui suivent la plume pendant l'écriture (`riche` : pour les prénoms)
  let plumes = [];
  function sillage(el, a, debut, duree, riche = false) {
    if (calme) return;
    plumes.push({ el, a, debut, duree, riche });
    if (plumes.length === 1) requestAnimationFrame(suivrePlumes);
  }
  function suivrePlumes() {
    plumes = plumes.filter((p) => {
      const k = ((p.a.currentTime ?? 0) - p.debut) / p.duree;
      if (k >= 1 || p.a.playState === "finished") return false;
      if (k > 0) {
        const r = p.el.getBoundingClientRect(), x = r.left + r.width * k, y = r.top + r.height * (0.5 + (p.riche ? 0.22 : 0.12) * Math.sin(k * 22));
        ciel.lumiere(x, y, Math.min(r.height * 0.9, 70));
        if (p.riche || Math.random() < 0.4) ciel.poussiere(x, y);
      }
      return true;
    });
    if (plumes.length) requestAnimationFrame(suivrePlumes);
  }

  function refermer() {
    anims.forEach((a) => { a.onfinish = null; a.cancel(); });
    anims = []; plumes = []; etat = "fermee"; env.disabled = false; revoir.hidden = true;
    carte.setAttribute("aria-hidden", "true");
    env.focus({ preventScroll: true, focusVisible: false });
  }

  /* ---------- Pétales, cœurs, poussière d'or et paillettes ---------- */
  const ciel = (() => {
    const fond = $("ciel").getContext("2d"), devant = $("etincelles").getContext("2d"); // pétales derrière la carte, étincelles devant
    const ORS = ["#ffe27a", "#e8ad1f", "#fff6cf", "#c98a0c"], images = new Map();
    const ROUGES = ["#ff2f3d", "#e01824", "#ff6b74", "#b5060f", "#ffe27a"]; // une pointe d'or pour que le rouge scintille
    let L, H, petales = [], eclats = [], halos = [], sale = false, avant = 0;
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
    function coeur() {
      const k = document.createElement("canvas"); k.width = k.height = 64;
      const g = k.getContext("2d"), f = g.createLinearGradient(12, 6, 50, 58);
      f.addColorStop(0, "#ff5a64"); f.addColorStop(0.5, "#e01020"); f.addColorStop(1, "#9c0410"); g.fillStyle = f;
      g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(8, 42, 3, 30, 3, 20); g.bezierCurveTo(3, 2, 26, 0, 32, 17); g.bezierCurveTo(38, 0, 61, 2, 61, 20); g.bezierCurveTo(61, 30, 56, 42, 32, 60); g.fill();
      g.strokeStyle = "rgb(255 220 220 / .75)"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.arc(19, 20, 9, 3.3, 4.7); g.stroke();
      return k;
    }
    function halo() {
      const k = document.createElement("canvas"); k.width = k.height = 64;
      const g = k.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      f.addColorStop(0, "rgb(255 250 220 / .95)"); f.addColorStop(0.25, "rgb(255 214 90 / .6)"); f.addColorStop(1, "rgb(255 190 40 / 0)"); g.fillStyle = f;
      g.fillRect(0, 0, 64, 64);
      return k;
    }
    const COEUR = coeur(), HALO = halo(), PETALE = image(["#ff4653", "#a8060f"]);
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
      if (sale) x.clearRect(0, 0, L, H);
      sale = eclats.length + halos.length > 0;
      for (const h of halos) x.drawImage(HALO, h.x - h.r, h.y - h.r, h.r * 2, h.r * 2);
      halos = [];
      for (const e of eclats) {
        e.vy += e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.985;
        const k = e.vie / e.max, r = e.r * (0.4 + 0.6 * k);
        x.globalAlpha = Math.min(1, k * 1.6);
        if (e.img) { // pétale ou petit cœur : il se balance en tombant
          e.a += e.w * dt; e.x += Math.sin(e.vie * 4 + e.w) * 14 * dt;
          x.save(); x.translate(e.x, e.y); x.rotate(e.a);
          if (e.img === PETALE) x.scale(0.4 + 0.6 * Math.abs(Math.cos(e.vie * 3)), 1);
          x.drawImage(e.img, -r, -r, r * 2, r * 2); x.restore();
          continue;
        }
        x.fillStyle = e.c; x.beginPath();
        for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.28 : r, w = i * Math.PI / 4 + e.vie * 2; x.lineTo(e.x + Math.cos(w) * q, e.y + Math.sin(w) * q); }
        x.fill();
      }
      x.globalAlpha = 1;
      requestAnimationFrame(dessiner);
    }
    function eclat(px, py, v, r, vie, g, { couleurs = ORS, img = null } = {}) {
      const w = al(0, 6.3), s = al(v * 0.2, v);
      eclats.push({ x: px, y: py, vx: Math.cos(w) * s, vy: Math.sin(w) * s, g, r: al(r * 0.4, r), vie, max: vie, c: couleurs[Math.floor(Math.random() * couleurs.length)], img, a: img === COEUR ? al(-0.5, 0.5) : al(0, 6.3), w: al(-1.6, 1.6) });
    }
    // Petite explosion de paillettes rouges et de cœurs. Sur téléphone, moins de particules pour rester fluide.
    const plafond = () => (L < 700 ? 130 : 260);
    function explosion(px, py, force = 1) {
      if (calme || eclats.length > plafond()) return;
      const n = force * (L < 700 ? 0.65 : 1), v = 190 + 130 * force;
      for (let i = 0; i < 24 * n; i++) eclat(px, py, v, 9, al(0.5, 1.2), 280, { couleurs: ROUGES });
      for (let i = 0; i < 9 * n; i++) eclat(px, py, v * 0.75, 13, al(0.9, 1.7), 170, { img: COEUR });
      for (let i = 0; i < 5 * n; i++) eclat(px, py, v * 0.7, 12, al(1, 1.9), 130, { img: PETALE });
    }
    // Traînée de pétales et de petits cœurs derrière la souris ou le doigt
    let dernier = null;
    function trainee(e) {
      const p = { x: e.clientX, y: e.clientY, id: e.pointerId };
      if (!dernier || dernier.id !== p.id) { dernier = p; return; }
      const dist = Math.hypot(p.x - dernier.x, p.y - dernier.y), pas = e.pointerType === "touch" ? 30 : 24;
      if (dist < pas) return;
      const n = Math.min(4, Math.floor(dist / pas));
      for (let i = 1; i <= n && eclats.length < plafond(); i++) {
        const x = dernier.x + (p.x - dernier.x) * (i / n), y = dernier.y + (p.y - dernier.y) * (i / n), h = Math.random();
        if (h < 0.5) eclat(x, y, 34, 13, al(1, 1.9), 75, { img: PETALE });
        else if (h < 0.82) eclat(x, y, 30, 12, al(0.9, 1.7), 60, { img: COEUR });
        else eclat(x, y, 46, 8, al(0.5, 1), 70, { couleurs: ROUGES });
      }
      dernier = p;
    }
    const lever = () => { dernier = null; };
    taille(); addEventListener("resize", taille);
    if (!calme) {
      petales = Array.from({ length: L < 700 ? 14 : 26 }, () => petale(al(-H * 0.6, H)));
      requestAnimationFrame(dessiner);
      addEventListener("pointermove", trainee, { passive: true });
      addEventListener("pointerdown", (e) => { dernier = { x: e.clientX, y: e.clientY, id: e.pointerId }; explosion(e.clientX, e.clientY); }, { passive: true });
      addEventListener("pointercancel", lever);
      document.documentElement.addEventListener("pointerleave", lever);
    }
    return {
      explosion,
      lumiere(x, y, r) { halos.push({ x, y, r }); },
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
