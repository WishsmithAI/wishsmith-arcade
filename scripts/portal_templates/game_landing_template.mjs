// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Canonical Universal Link Game Landing Page Template (/games/g01/ .. /games/g20/, Apple 4.7.4).

export function renderGameLandingHtml(cfg, game, manifest, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const brand = cfg.brandName || cfg.entityName;
  const canonicalOrigin = String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, '');
  const packsOrigin = String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, '');
  const socialPath = String(cfg.socialPreviewImagePath || '/social/og_showcase_1200x630.png');
  const socialUrl = `${packsOrigin}${socialPath.startsWith('/') ? socialPath : '/' + socialPath}`;

  const launchMode = cfg.launchMode || 'stealth_foundry';
  const urlPath = game.canonicalPath;
  const title = `${game.title} (${game.id}) — ${game.subtitle} | ${cfg.entityName}`;
  const description = `${game.title} (${game.eraLabel} · ${game.eraName}) — ${game.accessBadge}. ${game.summary}`;

  const offersNode = game.isFreeForever
    ? { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' }
    : [
        {
          '@type': 'Offer',
          name: 'Stage 1 Free Forever',
          price: '0',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
        },
        {
          '@type': 'Offer',
          name: 'Wishsmith All-Access Family Pass (Monthly)',
          price: '3.99',
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
        },
      ];

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoGame',
        '@id': `${canonicalOrigin}${urlPath}#game`,
        name: `${game.title} — ${game.subtitle}`,
        url: `${canonicalOrigin}${urlPath}`,
        image: socialUrl,
        description: game.summary,
        genre: game.genre,
        playMode: ['SinglePlayer', 'CoOp'],
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web Browser (WebGL2 / WASM), iOS, Android',
        isAccessibleForFree: true,
        typicalAgeRange: '6-99',
        offers: offersNode,
        publisher: {
          '@type': 'Organization',
          '@id': `${canonicalOrigin}/#organization`,
          name: brand,
          legalName: cfg.entityName,
          url: `${canonicalOrigin}/`,
        },
      },
    ],
  }).replaceAll('</', '<\\/');

  const tierClass = game.isFreeForever ? 'badge mint' : 'badge gold';
  const highlightsHtml = (game.highlights || [])
    .map((h) => `          <span class="badge">${escapeHtml(h)}</span>`)
    .join('\n');

  const sameEraGames = (manifest.games || [])
    .filter((other) => other.eraId === game.eraId && other.id !== game.id)
    .slice(0, 4)
    .map(
      (other) => `        <a class="card" href="${escapeHtml(other.canonicalPath)}" style="text-decoration:none;color:inherit;">
          <div class="badge-row">
            <span class="${other.isFreeForever ? 'badge mint' : 'badge gold'}">${escapeHtml(other.accessBadge)}</span>
          </div>
          <h3>${escapeHtml(other.id)} · ${escapeHtml(other.title)}</h3>
          <p>${escapeHtml(other.subtitle)}</p>
        </a>`
    )
    .join('\n');

  const primaryCta =
    launchMode === 'public_console'
      ? `<a class="btn-link btn-primary" href="${escapeHtml(game.playHref)}">Play ${escapeHtml(game.id)} Now &rarr;</a>`
      : `<a class="btn-link btn-primary" href="/parents/">Parents &amp; Early Access Guide</a>`;

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="wishsmith-game-id" content="${escapeHtml(game.id)}" />
  <meta name="wishsmith-access-tier" content="${escapeHtml(game.accessTier)}" />
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalOrigin + urlPath)}" />
  <title>${escapeHtml(title)}</title>
${renderBrandIcons(cfg)}
${renderSocialMetaTags(cfg, { title, description, urlPath })}
  <script type="application/ld+json">${jsonLd}</script>
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'games')}
    <div class="badge-row">
      <span class="badge">${escapeHtml(game.id)} · ${escapeHtml(game.eraLabel)} (${escapeHtml(game.eraName)})</span>
      <span class="${tierClass}">${escapeHtml(game.accessBadge)}</span>
      <span class="badge">Calm ${escapeHtml(String(game.calmLufsTarget || -23))} LUFS · Bilingual EN/ES AAC</span>
    </div>
    <h1>${escapeHtml(game.title)} — ${escapeHtml(game.subtitle)}</h1>
    <p class="subtitle">${escapeHtml(game.summary)}</p>
    <div class="cta-row">
      ${primaryCta}
      <button type="button" data-open-parent-drawer="true">Parent Pass &amp; Family Sharing</button>
      <a class="btn-link" href="/trust/">Clean-Room Provenance</a>
    </div>
  </header>

  <main>
    <section class="wing" id="game-overview" data-game-id="${escapeHtml(game.id)}" data-runtime-slug="${escapeHtml(game.runtimeSlug)}">
      <div class="wing-header">
        <h2>Cartridge Details &amp; Family Guarantees</h2>
        <span class="wing-tag">${escapeHtml(game.genre)} · ${escapeHtml(String(game.totalStages))} Stages</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Controls &amp; Accessibility</h3>
          <p><strong>Players:</strong> ${escapeHtml(game.players)}</p>
          <p><strong>Controls:</strong> <code>${escapeHtml(game.controlsHint)}</code></p>
          <p><strong>Sensory &amp; AAC:</strong> 1-click <code>-23 LUFS</code> Calm Sensory Mode, zero ads, zero trackers, and 1,200 clean-room MIT <code>EN / ES (tú)</code> core-word AAC tiles.</p>
          <div class="trust-pills">
${highlightsHtml}
          </div>
        </div>
        <div class="card">
          <h3>Transparent Access Model</h3>
          <p>
            <strong>Badge:</strong> <code>${escapeHtml(game.accessBadge)}</code><br /><br />
            ${
              game.isFreeForever
                ? `Every stage of ${escapeHtml(game.title)} is <strong>100% Free Forever</strong> with zero paywalls, zero ads, and local 3-slot portable Memory Card saves.`
                : `Play <strong>Stage 1 completely free forever</strong> — ending with a meltdown-free Campfire Trophy celebration and one-tap links to 8 Free-Forever full games. Parents can unlock Stages 2–${escapeHtml(String(game.totalStages))} via the optional All-Access Family Pass behind our randomized Adult Parental Gate.`
            }
          </p>
        </div>
      </div>
    </section>

    <section class="wing" id="more-in-era">
      <div class="wing-header">
        <h2>More in ${escapeHtml(game.eraLabel)} — ${escapeHtml(game.eraName)}</h2>
        <span class="wing-tag">4 Historical Eras · 20 3D Worlds</span>
      </div>
      <div class="grid-2">
${sameEraGames}
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/shared/parental_gate_and_pass.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
