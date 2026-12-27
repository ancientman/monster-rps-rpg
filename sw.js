const CACHE_NAME = "monster-rps-rpg-v16";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./src/main.js",
  "./src/data/elements.js",
  "./src/data/monsters.js",
  "./src/data/skills.js",
  "./src/data/quests.js",
  "./src/data/dungeons.js",
  "./src/data/runes.js",
  "./src/data/miniQuests.js",
  "./src/engine/combatMath.js",
  "./src/engine/battleState.js",
  "./src/engine/progression.js",
  "./src/engine/runeForge.js",
  "./src/engine/summonForge.js",
  "./src/engine/idleFarm.js",
  "./src/cloud/driveSync.js",
  "./src/render/vfx.js",
  "./src/render/arenaCanvas.js",
  "./src/ui/hud.js",
  "./src/ui/screens.js",
  "./src/ui/monsterCard.js",
  "./src/ui/monsterDrawer.js",
  "./src/ui/runesView.js",
  "./src/ui/summonView.js",
  "./src/ui/exploreView.js",
  "./src/ui/lootWidgets.js",
  "./assets/backgrounds/home_sanctuary.jpg",
  "./assets/backgrounds/quest_map_bg.jpg",
  "./assets/backgrounds/squad_barracks.jpg",
  "./assets/backgrounds/emerald_grotto.png",
  "./assets/backgrounds/sunken_caldera.jpg",
  "./assets/backgrounds/citadel_of_champions.jpg",
  "./assets/backgrounds/shattered_crags.jpg",
  "./assets/backgrounds/sanctum_of_guardians.jpg",
  "./assets/backgrounds/rune_altar_banner.jpg",
  "./assets/backgrounds/summon_altar_banner.jpg",
  "./assets/monsters/pyroclaw.png",
  "./assets/monsters/coralisk.png",
  "./assets/monsters/floramoth.png",
  "./assets/monsters/ignisaur.png",
  "./assets/monsters/thornbeast.png",
  "./assets/monsters/tidalfang.png",
  "./assets/monsters/pyrehawk.png",
  "./assets/monsters/abysshell.png",
  "./assets/monsters/emberknight.png",
  "./assets/monsters/sylvana.png",
  "./assets/monsters/tidecaller.png",
  "./assets/monsters/bramblegor.png",
  "./assets/monsters/tidewing.png",
  "./assets/monsters/ferncrest.png",
  "./assets/monsters/mossolith.png",
  "./assets/monsters/magmaolith.png",
  "./assets/monsters/garuda.png",
  "./assets/monsters/kaliya.png",
  "./assets/monsters/yali.png",
  "./assets/monsters/makara.png",
  "./assets/monsters/vajraketu.png",
  "./assets/monsters/nidhira.png",
  "./assets/monsters/vanaheimr_stag.png",
  "./assets/monsters/agnirok.png",
  "./assets/monsters/mogambo_rex.png",
  "./assets/monsters/kokila_matriarch.png",
  "./assets/monsters/gabbar_fiend.png",
  "./assets/monsters/shakaal_dread.png",
  "./assets/monsters/haklasur.png",
  "./assets/monsters/batla_varun.png",
  "./assets/monsters/pothro_ananya.png",
  "./assets/monsters/johnny_fever.png",
  "./assets/vfx/pyro_slash.png",
  "./assets/vfx/tide_surge.png",
  "./assets/vfx/verdant_strike.png",
  "./assets/vfx/crit_burst.png",
  "./assets/vfx/heal_aura.png",
  "./assets/runes/pyro_fury.png",
  "./assets/runes/tide_aegis.png",
  "./assets/runes/verdant_ward.png",
  "./assets/runes/crit_edge.png",
  "./assets/runes/swift_rune.png",
  "./assets/runes/soul_shard_piece.png",
  "./assets/runes/idle_expedition_chest.png",
  "./assets/runes/vajra_sigil.png",
  "./assets/runes/sudarshana_chakra.png",
  "./assets/runes/agni_kund.png",
  "./assets/runes/kalpa_lotus.png",
  "./assets/runes/naga_kavach.png",
  "./assets/runes/vajra_sigil.svg",
  "./assets/runes/sudarshana_chakra.svg",
  "./assets/runes/agni_kund.svg",
  "./assets/runes/kalpa_lotus.svg",
  "./assets/runes/naga_kavach.svg"
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.delete(CACHE_NAME).then(() =>
      caches.open(CACHE_NAME).then((cache) =>
        Promise.all(ASSETS.map((url) =>
          fetch(url, { cache: "reload" }).then((res) => (res.ok ? cache.put(url, res) : null))
        ))
      )
    )
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.ok && e.request.method === "GET") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
