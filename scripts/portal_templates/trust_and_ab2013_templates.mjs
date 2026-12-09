// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Dedicated Trust Center (/trust/) and California AB 2013 12-Heading Training Data Transparency (/training-data/) templates.

function buildPageJsonLd(cfg, opts) {
  const brand = cfg.brandName || cfg.entityName;
  const canonicalOrigin = String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, '');
  const packsOrigin = String(cfg.packsCdnOrigin || 'https://packs.wishsmith.ai').replace(/\/+$/, '');
  const logoPath = String(cfg.brandLogoPath || '/brand/wishsmith_mark_512.png');
  const logoUrl = `${packsOrigin}${logoPath.startsWith('/') ? logoPath : '/' + logoPath}`;
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${canonicalOrigin}/#organization`,
        name: brand,
        legalName: cfg.entityName,
        url: `${canonicalOrigin}/`,
        logo: logoUrl,
        email: cfg.contacts?.support || 'support@wishsmith.ai',
      },
      {
        '@type': 'WebPage',
        '@id': `${canonicalOrigin}${opts.urlPath}#webpage`,
        url: `${canonicalOrigin}${opts.urlPath}`,
        name: opts.title,
        description: opts.description,
        isPartOf: { '@id': `${canonicalOrigin}/#website` },
        publisher: { '@id': `${canonicalOrigin}/#organization` },
      },
    ],
  }).replaceAll('</', '<\\/');
  return `  <script type="application/ld+json">${json}</script>`;
}

export function renderTrustHtml(cfg, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const canonicalOrigin = escapeHtml(String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, ''));
  const title = `Trust, Provenance & Clean-Room Safety — ${cfg.entityName}`;
  const description = `${cfg.entityName} Trust Center: 194-rule clean-room SPDX firewall, WSH1 Ed25519 + ML-DSA-65 post-quantum provenance, C2PA 2.5 marking, and Amended COPPA zero-telemetry child privacy.`;

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${canonicalOrigin}/trust/" />
  <title>${escapeHtml(title)}</title>
${renderBrandIcons(cfg)}
${renderSocialMetaTags(cfg, { title, description, urlPath: '/trust/' })}
${buildPageJsonLd(cfg, { title, description, urlPath: '/trust/' })}
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'trust')}
    <div class="badge-row">
      <span class="badge gold">${e} · Trust &amp; Provenance Center</span>
      <span class="badge mint">194-Rule SPDX Firewall</span>
      <span class="badge mint">WSH1 Post-Quantum (Ed25519 + ML-DSA-65)</span>
      <span class="badge">C2PA 2.5 · COPPA Zero-Telemetry</span>
    </div>
    <h1>Clean-Room Engineering, Post-Quantum Provenance &amp; Child Privacy</h1>
    <p class="subtitle">
      Every cryptographic guarantee, open-source license audit, and hardware privacy lock lives here in plain view so parents, schools, and researchers can verify every claim independently.
    </p>
    <div class="cta-row">
      <a class="btn-link btn-primary" href="/disclosures/PROVENANCE.json">Inspect Live WSH1 PROVENANCE.json</a>
      <a class="btn-link" href="/training-data/">California AB 2013 Training Data</a>
      <a class="btn-link" href="/parents/">Parents &amp; Sensory Portal</a>
    </div>
  </header>

  <main>
    <section class="wing" id="spdx-firewall">
      <div class="wing-header">
        <h2>1. 194-Rule Automated Clean-Room SPDX Firewall</h2>
        <span class="wing-tag">Zero Copyleft Contamination · Zero Scraped Art · 0% Creator Royalty</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Permissive Open-Commons Stack</h3>
          <p>
            Portal runtime, deterministic 3D kernels, and verifiers ship under <code>MIT OR Apache-2.0</code>. Creator export templates ship under <code>MIT / CC0-1.0</code> with <strong>0% off-platform royalty forever</strong>.
          </p>
        </div>
        <div class="card">
          <h3>194-Rule Gate #19 Enforcement</h3>
          <p>
            Every build runs our automated 194-rule SPDX &amp; clean-room scanner blocking copyleft license leaks, proprietary dataset contamination, unlicensed third-party trademarks, and external tracker domains.
          </p>
        </div>
        <div class="card">
          <h3>Verifiable Clean-Room Corpus</h3>
          <p>
            Zero proprietary frontier-LLM distillation and zero scraped art. Read all 12 statutory disclosures in our dedicated <a href="/training-data/">California AB 2013 Training Data Report &rarr;</a>
          </p>
        </div>
      </div>
    </section>

    <section class="wing" id="wsh1-provenance">
      <div class="wing-header">
        <h2>2. WSH1 Hybrid Post-Quantum Provenance &amp; C2PA 2.5</h2>
        <span class="wing-tag">Ed25519 + NIST FIPS 204 ML-DSA-65 · RFC 9964 C2PA 2.5</span>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Dual Classical + Post-Quantum Signatures</h3>
          <p>
            Every static file and cartridge published by ${e} is hashed with <code>SHA-256</code>, <code>SHA3-256</code>, and <code>BLAKE2b-256</code>, then wrapped in a <code>WSH1</code> envelope signed with both <code>Ed25519</code> and NIST FIPS 204 <code>ML-DSA-65</code>.
          </p>
          <p>
            <a class="btn-link" href="/disclosures/PROVENANCE.json">Download Signed PROVENANCE.json</a>
            <a class="btn-link" href="/disclosures/">TR-01..TR-09 Prior Art</a>
          </p>
        </div>
        <div class="card">
          <h3>C2PA 2.5 &amp; EU AI Act Article 50 Transparency</h3>
          <p>
            Exported storybooks, procedural audio, and 3D worlds carry structured machine-readable provenance manifests aligned with C2PA 2.5 (RFC 9964) and EU AI Act Article 50 so families and educators can inspect origin offline.
          </p>
          <div id="wsh-provenance-inspector-root" data-provenance-url="/disclosures/PROVENANCE.json"></div>
        </div>
      </div>
    </section>

    <section class="wing" id="coppa-zero-telemetry">
      <div class="wing-header">
        <h2>3. Amended COPPA Zero-Telemetry Child Privacy Architecture</h2>
        <span class="wing-tag">90 FR 16918 · Zero Accounts · Zero Cookies · Zero Behavioral Ads</span>
      </div>
      <div class="grid-3">
        <div class="card">
          <h3>Hardware Sensor Lock</h3>
          <p>
            Strict HTTP headers enforce <code>Permissions-Policy: microphone=(), camera=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()</code> on every response so browsers physically block sensor capture.
          </p>
        </div>
        <div class="card">
          <h3>Zero-PII Stateless Family Pass</h3>
          <p>
            Our optional All-Access Family Pass encodes only <code>{ tier, exp, max_devices: 6 }</code> inside a stateless <code>WSH1</code> token — zero child names, zero emails, zero device fingerprints, and zero tracking databases.
          </p>
        </div>
        <div class="card">
          <h3>100% Self-Hosted Isolation</h3>
          <p>
            Every script, stylesheet, and 3D asset is served strictly from <code>wishsmith.ai</code> and <code>packs.wishsmith.ai</code> under <code>COOP: same-origin</code>, <code>COEP: require-corp</code>, and strict CSP with zero third-party beacons.
          </p>
        </div>
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
  <script src="/assets/shared/wsh_provenance_inspector.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}

export function renderTrainingDataAb2013Html(cfg, helpers) {
  const { renderTopNav, renderFooter, renderBrandIcons, renderSocialMetaTags, escapeHtml } = helpers;
  const e = escapeHtml(cfg.entityName);
  const canonicalOrigin = escapeHtml(String(cfg.canonicalOrigin || 'https://wishsmith.ai').replace(/\/+$/, ''));
  const title = `California AB 2013 Training Data Transparency — ${cfg.entityName}`;
  const description = `${cfg.entityName} statutory 12-heading California AB 2013 (Cal. Civ. Code §§ 3110–3111) generative AI training data transparency disclosure: zero frontier-LLM distillation, zero scraped art, plain Apache-2.0 4-family arena.`;

  const headings = [
    [
      '1. Sources and Owners of Training Datasets',
      `All fine-tuning and adapter datasets are 100% internally generated clean-room compiler and simulator trajectories authored and owned by ${e}. Base weights belong exclusively to our plain Apache-2.0 4-family open-commons arena. Zero proprietary frontier-LLM outputs and zero scraped third-party art or book datasets are included.`,
    ],
    [
      '2. How the Datasets Further the Purpose of the AI System',
      'Datasets teach deterministic 3D world layout compilation, kinematic jump-arc and soft-lock repair, WebGL2 procedural shader synthesis, and bilingual K-8 educational play aligned with child-safe -23 LUFS calm sensory constraints.',
    ],
    [
      '3. Number of Data Points and Scale Range',
      '3,868 locked clean-room WORM shards (100% simulator-verified deterministic trajectories; canonical manifest SHA-256 da24b71fbf1fcb8d29a0320157e021f3795fad77a60f0924e3722f9cefa96dcb) with 0/181 contamination leaks.',
    ],
    [
      '4. Description of the Types of Data Points',
      'Structured JSON campaign graphs (CampaignCartridgeABI v1), deterministic 3D scene scripts, 4D kinematic fault traces, Datalog signal-wiring repair patches, procedural physical-modeling audio parameters, and MIT bilingual EN/ES (tú) core-word vocabulary tables.',
    ],
    [
      '5. Copyright, Trademark, and Patent Protections',
      'Datasets contain zero third-party copyrighted books, zero scraped web illustrations, and zero third-party game or hardware trademarks. Every artifact is screened by our 194-rule SPDX Gate #19 firewall enforcing MIT, Apache-2.0, CC0-1.0, and CC-BY-4.0 provenance.',
    ],
    [
      '6. Whether Datasets Were Purchased or Licensed',
      'Zero datasets were purchased from third-party data brokers or scraped web aggregators. Base model families are used solely under plain Apache-2.0 open-source licenses across the 4-family arena with zero restrictive non-commercial or frontier-model distillation clauses.',
    ],
    [
      '7. Personal Information Under CCPA and COPPA',
      'None (0 PII). Datasets contain zero personal information as defined by Cal. Civ. Code § 1798.140 and zero child personal information under the Amended COPPA Final Rule (90 FR 16918): no names, no emails, no voiceprints, no user accounts, and no telemetry logs.',
    ],
    [
      '8. Aggregate Consumer Information',
      'None. Wishsmith AI does not collect, aggregate, or train on consumer gameplay logs, behavioral analytics, or cross-site profiles.',
    ],
    [
      '9. Cleaning, Processing, and Modification of Datasets',
      'Every shard passes automated 194-rule SPDX licensing checks, third-party brand-token scrubbing, sub-5ms playthrough soft-lock provers, Datalog dead-wire verification, and immutable WORM SHA-256 + WSH1 post-quantum signing prior to training.',
    ],
    [
      '10. Time Period During Which Data Was Collected or Synthesized',
      'Clean-room internal synthesis window: 2026-01-01 through 2026-12-09 (ongoing internal simulator synthesis with append-only cryptographic receipts).',
    ],
    [
      '11. Dates Datasets Were First Used in System Development',
      'Initial clean-room synthetic trajectory generation began 2026-01-15; the locked v1.4 clean-room manifest (3,868 shards) entered verification on 2026-12-08.',
    ],
    [
      '12. Synthetic Data Generation Disclosure',
      'Yes — 100% of Wishsmith AI adapter training data is deterministically synthesized by internal physics simulators, 3D geometry compilers, and verification harnesses. Zero frontier-LLM distillation and zero scraped art are used anywhere in the pipeline.',
    ],
  ];

  const sectionsHtml = headings
    .map(
      ([heading, body], idx) => `        <article class="card" id="ab2013-item-${idx + 1}">
          <h3>${escapeHtml(heading)}</h3>
          <p>${escapeHtml(body)}</p>
        </article>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<!-- SPDX-FileCopyrightText: Copyright (c) 2026 ${e} -->
<!-- SPDX-License-Identifier: MIT OR Apache-2.0 -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${canonicalOrigin}/training-data/" />
  <title>${escapeHtml(title)}</title>
${renderBrandIcons(cfg)}
${renderSocialMetaTags(cfg, { title, description, urlPath: '/training-data/' })}
${buildPageJsonLd(cfg, { title, description, urlPath: '/training-data/' })}
  <link rel="stylesheet" href="/assets/home/styles.css" />
</head>
<body>
<!--email_off-->
  <header>
${renderTopNav(cfg, 'training-data')}
    <div class="badge-row">
      <span class="badge gold">${e} · Statutory Transparency</span>
      <span class="badge mint">California AB 2013 (Cal. Civ. Code §§ 3110–3111)</span>
      <span class="badge mint">Plain Apache-2.0 4-Family Arena</span>
      <span class="badge">Zero Frontier-LLM Distillation · Zero Scraped Art</span>
    </div>
    <h1>California AB 2013 Generative AI Training Data Disclosure</h1>
    <p class="subtitle">
      Static 12-heading statutory transparency disclosure published pursuant to California Civil Code §§ 3110–3111 (AB 2013). Every training shard is 100% clean-room simulator-verified with zero personal information, zero scraped art, and zero proprietary frontier-LLM distillation.
    </p>
    <div class="cta-row">
      <a class="btn-link btn-primary" href="/trust/">Trust &amp; WSH1 Provenance</a>
      <a class="btn-link" href="/compliance/">Full Statutory Compliance</a>
      <a class="btn-link" href="/disclosures/PROVENANCE.json">Signed WSH1 Manifest</a>
    </div>
  </header>

  <main>
    <section class="wing" id="ab2013-twelve-headings">
      <div class="wing-header">
        <h2>Statutory 12-Point Training Corpus Summary (Cal. Civ. Code § 3111)</h2>
        <span class="wing-tag">Manifest SHA-256: da24b71fbf1fcb8d29a0320157e021f3795fad77a60f0924e3722f9cefa96dcb</span>
      </div>
      <div class="grid-2">
${sectionsHtml}
      </div>
    </section>
  </main>

${renderFooter(cfg)}
  <script src="/assets/shared/edge_guard.js" defer></script>
<!--/email_off-->
</body>
</html>
`;
}
