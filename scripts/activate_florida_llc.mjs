#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith AI — Florida LLC Activation & Pre-LLC State Switcher (`scripts/activate_florida_llc.mjs`)
 *
 * Manages atomic transitions between Pre-LLC ("Wishsmith AI") and Sunbiz-active Florida LLC
 * ("Wishsmith AI LLC") across `public_portal/site_config.json` and an optional sibling
 * `corporate/entity_profile.json`, plus 3-year USCO DMCA § 512(c)(2) renewal tracking.
 *
 * Modes:
 *   --status          Inspect current Pre-LLC vs Active-LLC state and USCO DMCA renewal window.
 *   --self-test       Run isolated sandbox tests in os.tmpdir() (never mutates live site_config.json).
 *   --activate        Validate Sunbiz Document Number (/^L\d{11}$/i) & RA metadata, update configs,
 *                     and run build + audit pipeline (plus optional --deploy).
 *   --revert-pre-llc  Cleanly restore Pre-LLC state (floridaSunbizActive: false, entitySuffix: "").
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_SITE_CONFIG_PATH = path.join(REPO_ROOT, 'public_portal', 'site_config.json');

export const SUNBIZ_LLC_DOC_REGEX = /^L\d{11}$/i;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const DEFAULT_DMCA_RENEWAL_ISO = '2029-12-08';
export const DEFAULT_DMCA_ALARM_LEAD_DAYS = 60;

const DEFAULT_PRE_LLC_RA_ADDRESS =
  'Registered Agent Office (Florida Commercial RA Address — Update via activate_florida_llc.mjs upon Sunbiz ACTIVE)';

export function discoverSiblingEntityProfile(repoRoot = REPO_ROOT) {
  const parentDir = path.resolve(repoRoot, '..');
  if (!fs.existsSync(parentDir)) return null;
  let entries = [];
  try {
    entries = fs.readdirSync(parentDir, { withFileTypes: true });
  } catch {
    return null;
  }
  const sortedNames = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
  for (const dirName of sortedNames) {
    const candidate = path.join(parentDir, dirName, 'corporate', 'entity_profile.json');
    if (fs.existsSync(candidate)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
        if (parsed && parsed.schema === 'wishsmith.corporate_entity_profile/1') {
          return candidate;
        }
      } catch {
        // Ignore unreadable sibling files
      }
    }
  }
  return null;
}

export function atomicWriteJson(filePath, obj) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`
  );
  const serialized = `${JSON.stringify(obj, null, 2)}\n`;
  try {
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Best-effort cleanup
    }
    throw err;
  }
}

export function computeDmcaRenewalIso(filedDateIso) {
  let baseIso = filedDateIso;
  if (!baseIso) {
    baseIso = new Date().toISOString().slice(0, 10);
  }
  if (!ISO_DATE_REGEX.test(baseIso)) {
    const err = new Error(`Invalid --dmca-filed-date "${baseIso}"; expected YYYY-MM-DD.`);
    err.code = 'ERR_INVALID_DMCA_DATE';
    throw err;
  }
  const [yStr, mStr, dStr] = baseIso.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(probe.getTime()) ||
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    const err = new Error(`Calendar-invalid --dmca-filed-date "${baseIso}".`);
    err.code = 'ERR_INVALID_DMCA_DATE';
    throw err;
  }
  // Exact +3 years (handle leap day Feb 29 -> Feb 28 safely)
  const targetYear = year + 3;
  const targetDay = month === 2 && day === 29 ? 28 : day;
  return `${String(targetYear).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}

export function validateActivationInputs({
  docNumber,
  raName,
  raAddress,
  businessPhone,
  dmcaFiledDate,
} = {}) {
  const cleanDoc = String(docNumber || '').trim().toUpperCase();
  if (!SUNBIZ_LLC_DOC_REGEX.test(cleanDoc)) {
    const err = new Error(
      `Invalid Florida Sunbiz Document Number "${docNumber || ''}"; must match /^L\\d{11}$/i (e.g. L26000123456).`
    );
    err.code = 'ERR_INVALID_SUNBIZ_DOC_NUMBER';
    throw err;
  }
  const cleanRaName = String(raName || '').trim();
  if (!cleanRaName || /PENDING_/i.test(cleanRaName)) {
    const err = new Error('Missing or placeholder --ra-name (Commercial Registered Agent name required).');
    err.code = 'ERR_MISSING_RA_NAME';
    throw err;
  }
  const cleanRaAddress = String(raAddress || '').trim();
  if (!cleanRaAddress || /PENDING_/i.test(cleanRaAddress)) {
    const err = new Error('Missing or placeholder --ra-address (Florida Registered Agent mailing address required).');
    err.code = 'ERR_MISSING_RA_ADDRESS';
    throw err;
  }
  const cleanPhone = String(businessPhone || '').trim();
  const digitCount = cleanPhone.replace(/\D/g, '').length;
  if (!cleanPhone || /PENDING_/i.test(cleanPhone) || digitCount < 7) {
    const err = new Error('Missing or invalid --business-phone (dedicated business phone line required).');
    err.code = 'ERR_MISSING_BUSINESS_PHONE';
    throw err;
  }
  const filedDateIso = dmcaFiledDate ? String(dmcaFiledDate).trim() : new Date().toISOString().slice(0, 10);
  const renewalDueIso = computeDmcaRenewalIso(filedDateIso);

  return {
    sunbizDocumentNumber: cleanDoc,
    registeredAgentName: cleanRaName,
    registeredAgentAddress: cleanRaAddress,
    businessPhone: cleanPhone,
    dmcaFiledDateIso: filedDateIso,
    dmcaRenewalDueIso: renewalDueIso,
  };
}

export function applyActivationToFiles({
  siteConfigPath = DEFAULT_SITE_CONFIG_PATH,
  entityProfilePath = null,
  docNumber,
  raName,
  raAddress,
  businessPhone,
  dmcaFiledDate,
} = {}) {
  const validated = validateActivationInputs({
    docNumber,
    raName,
    raAddress,
    businessPhone,
    dmcaFiledDate,
  });

  const currentSite = JSON.parse(fs.readFileSync(siteConfigPath, 'utf8'));
  const updatedSite = {
    ...currentSite,
    floridaSunbizActive: true,
    entitySuffix: 'LLC',
    sunbizDocumentNumber: validated.sunbizDocumentNumber,
    registeredAgentName: validated.registeredAgentName,
    registeredAgentAddress: validated.registeredAgentAddress,
    businessPhone: validated.businessPhone,
    dmcaFiledDateIso: validated.dmcaFiledDateIso,
    dmcaRenewalDueIso: validated.dmcaRenewalDueIso,
  };
  atomicWriteJson(siteConfigPath, updatedSite);

  let updatedEntityProfile = null;
  if (entityProfilePath && fs.existsSync(entityProfilePath)) {
    const currentEntity = JSON.parse(fs.readFileSync(entityProfilePath, 'utf8'));
    updatedEntityProfile = {
      ...currentEntity,
      floridaSunbizActive: true,
      sunbizDocumentNumber: validated.sunbizDocumentNumber,
      registeredAgentName: validated.registeredAgentName,
      registeredAgentMailingAddress: validated.registeredAgentAddress,
      businessPhoneTello: validated.businessPhone,
      dmca512DesignatedAgent: {
        ...(currentEntity.dmca512DesignatedAgent || {}),
        status: 'ACTIVE_FLORIDA_LLC_USCO_DIRECTORY_FILED',
        lastFiledIso: validated.dmcaFiledDateIso,
        renewalDueIso: validated.dmcaRenewalDueIso,
      },
    };
    atomicWriteJson(entityProfilePath, updatedEntityProfile);
  }

  return {
    ok: true,
    siteConfigPath,
    entityProfilePath: updatedEntityProfile ? entityProfilePath : null,
    siteConfig: updatedSite,
    entityProfile: updatedEntityProfile,
  };
}

export function revertPreLlcOnFiles({
  siteConfigPath = DEFAULT_SITE_CONFIG_PATH,
  entityProfilePath = null,
} = {}) {
  const currentSite = JSON.parse(fs.readFileSync(siteConfigPath, 'utf8'));
  const revertedSite = { ...currentSite };
  revertedSite.floridaSunbizActive = false;
  revertedSite.entitySuffix = '';
  delete revertedSite.sunbizDocumentNumber;
  delete revertedSite.registeredAgentName;
  delete revertedSite.registeredAgentAddress;
  delete revertedSite.businessPhone;
  delete revertedSite.dmcaFiledDateIso;
  delete revertedSite.dmcaRenewalDueIso;
  atomicWriteJson(siteConfigPath, revertedSite);

  let revertedEntityProfile = null;
  if (entityProfilePath && fs.existsSync(entityProfilePath)) {
    const currentEntity = JSON.parse(fs.readFileSync(entityProfilePath, 'utf8'));
    revertedEntityProfile = {
      ...currentEntity,
      floridaSunbizActive: false,
      sunbizDocumentNumber: 'PENDING_SUNBIZ_POSTING',
      registeredAgentName: 'PENDING_REGISTERED_AGENT_POSTING',
      registeredAgentMailingAddress: DEFAULT_PRE_LLC_RA_ADDRESS,
      businessPhoneTello: 'PENDING_TELLO_BUSINESS_LINE',
      dmca512DesignatedAgent: {
        ...(currentEntity.dmca512DesignatedAgent || {}),
        status: 'PRE_LLC_WEB_NOTICE_LIVE_AWAITING_SUNBIZ_FOR_USCO_DIRECTORY_FILING',
      },
    };
    atomicWriteJson(entityProfilePath, revertedEntityProfile);
  }

  return {
    ok: true,
    siteConfigPath,
    entityProfilePath: revertedEntityProfile ? entityProfilePath : null,
    siteConfig: revertedSite,
    entityProfile: revertedEntityProfile,
  };
}

export function computeStatusReport({
  siteConfigPath = DEFAULT_SITE_CONFIG_PATH,
  entityProfilePath = discoverSiblingEntityProfile(REPO_ROOT),
  nowMs = Date.now(),
} = {}) {
  const site = JSON.parse(fs.readFileSync(siteConfigPath, 'utf8'));
  const entity =
    entityProfilePath && fs.existsSync(entityProfilePath)
      ? JSON.parse(fs.readFileSync(entityProfilePath, 'utf8'))
      : null;

  const suffix = site.floridaSunbizActive && site.entitySuffix ? ` ${site.entitySuffix.trim()}` : '';
  const activeEntityName = `${site.legalName || site.brandName || 'Wishsmith AI'}${suffix}`.trim();

  const dmcaRenewalDueIso =
    site.dmcaRenewalDueIso ||
    entity?.dmca512DesignatedAgent?.renewalDueIso ||
    DEFAULT_DMCA_RENEWAL_ISO;
  const alarmLeadDays = Number(
    entity?.dmca512DesignatedAgent?.alarmLeadDays ?? DEFAULT_DMCA_ALARM_LEAD_DAYS
  );
  const daysToDmcaRenewal = Math.floor((Date.parse(dmcaRenewalDueIso) - nowMs) / 86400_000);

  return {
    ok: true,
    mode: site.floridaSunbizActive ? 'FLORIDA_LLC_ACTIVE' : 'PRE_LLC_SOLE_PROPRIETORSHIP_BRAND',
    floridaSunbizActive: Boolean(site.floridaSunbizActive),
    activeEntityName,
    entitySuffix: site.entitySuffix || '',
    sunbizDocumentNumber:
      site.sunbizDocumentNumber || entity?.sunbizDocumentNumber || 'PENDING_SUNBIZ_POSTING',
    canonicalOrigin: site.canonicalOrigin || 'https://wishsmith.ai',
    siblingEntityProfileDetected: Boolean(entity),
    siblingEntityProfileSynced: entity
      ? Boolean(entity.floridaSunbizActive) === Boolean(site.floridaSunbizActive)
      : null,
    dmca512: {
      status:
        entity?.dmca512DesignatedAgent?.status ||
        (site.floridaSunbizActive
          ? 'ACTIVE_FLORIDA_LLC_USCO_DIRECTORY_FILED'
          : 'PRE_LLC_WEB_NOTICE_LIVE_AWAITING_SUNBIZ_FOR_USCO_DIRECTORY_FILING'),
      renewalDueIso: dmcaRenewalDueIso,
      daysUntilRenewal: daysToDmcaRenewal,
      alarmLeadDays,
      renewalAlarmActive: daysToDmcaRenewal <= alarmLeadDays,
    },
  };
}

function runPortalBuildAndAudit({ deploy = false } = {}) {
  const nodeBin = process.execPath;
  const scriptsToRun = [
    path.join(__dirname, 'build_public_pages.mjs'),
    path.join(__dirname, 'audit_public_pages_bundle.mjs'),
  ];
  if (deploy) {
    scriptsToRun.push(
      path.join(__dirname, 'cloudflare_deploy_and_bind.mjs'),
      path.join(__dirname, 'verify_public_pages_live.mjs')
    );
  }
  for (const scriptPath of scriptsToRun) {
    execFileSync(nodeBin, [scriptPath], { cwd: REPO_ROOT, stdio: 'inherit' });
  }
}

export function runActivateFloridaLlcSelfTest() {
  const liveRawBefore = fs.readFileSync(DEFAULT_SITE_CONFIG_PATH);
  const liveShaBefore = createHash('sha256').update(liveRawBefore).digest('hex');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wishsmith-llc-selftest-'));
  try {
    const sandboxSitePath = path.join(tmpDir, 'site_config.json');
    fs.copyFileSync(DEFAULT_SITE_CONFIG_PATH, sandboxSitePath);

    const siblingProfile = discoverSiblingEntityProfile(REPO_ROOT);
    const sandboxProfilePath = path.join(tmpDir, 'entity_profile.json');
    if (siblingProfile) {
      fs.copyFileSync(siblingProfile, sandboxProfilePath);
    } else {
      atomicWriteJson(sandboxProfilePath, {
        schema: 'wishsmith.corporate_entity_profile/1',
        floridaSunbizActive: false,
        preFormationBrandName: 'Wishsmith AI',
        targetLlcLegalName: 'Wishsmith AI LLC',
        sunbizDocumentNumber: 'PENDING_SUNBIZ_POSTING',
        registeredAgentName: 'PENDING_REGISTERED_AGENT_POSTING',
        registeredAgentMailingAddress: DEFAULT_PRE_LLC_RA_ADDRESS,
        businessPhoneTello: 'PENDING_TELLO_BUSINESS_LINE',
        dmca512DesignatedAgent: {
          status: 'PRE_LLC_WEB_NOTICE_LIVE_AWAITING_SUNBIZ_FOR_USCO_DIRECTORY_FILING',
          lastFiledIso: '2026-12-08',
          renewalDueIso: '2029-12-08',
          alarmLeadDays: 60,
        },
      });
    }

    // (a) Reject invalid/missing Sunbiz Document Numbers and missing RA address
    for (const badDoc of ['', 'PENDING_SUNBIZ_POSTING', 'L12345', 'P26000123456', 'L2600012345X']) {
      assert.throws(
        () =>
          applyActivationToFiles({
            siteConfigPath: sandboxSitePath,
            entityProfilePath: sandboxProfilePath,
            docNumber: badDoc,
            raName: 'Registered Agents Inc.',
            raAddress: '7901 4th St N, Ste 300, St. Petersburg, FL 33702',
            businessPhone: '+1-555-010-2026',
          }),
        /Invalid Florida Sunbiz Document Number/
      );
    }

    assert.throws(
      () =>
        applyActivationToFiles({
          siteConfigPath: sandboxSitePath,
          entityProfilePath: sandboxProfilePath,
          docNumber: 'L26000999888',
          raName: 'Registered Agents Inc.',
          raAddress: '',
          businessPhone: '+1-555-010-2026',
        }),
      /Missing or placeholder --ra-address/
    );

    // (b) Valid activation updates sandbox site_config.json and entity_profile.json
    const activated = applyActivationToFiles({
      siteConfigPath: sandboxSitePath,
      entityProfilePath: sandboxProfilePath,
      docNumber: 'l26000999888',
      raName: 'Florida Commercial RA Services Inc.',
      raAddress: '100 Commercial Plaza Suite 400, Tallahassee, FL 32301',
      businessPhone: '+1-850-555-0199',
      dmcaFiledDate: '2026-12-08',
    });
    assert.equal(activated.siteConfig.floridaSunbizActive, true);
    assert.equal(activated.siteConfig.entitySuffix, 'LLC');
    assert.equal(activated.siteConfig.sunbizDocumentNumber, 'L26000999888');
    assert.equal(activated.siteConfig.registeredAgentName, 'Florida Commercial RA Services Inc.');
    assert.equal(
      activated.siteConfig.registeredAgentAddress,
      '100 Commercial Plaza Suite 400, Tallahassee, FL 32301'
    );
    assert.equal(activated.siteConfig.businessPhone, '+1-850-555-0199');
    assert.equal(activated.siteConfig.dmcaRenewalDueIso, '2029-12-08');
    assert.equal(activated.entityProfile.floridaSunbizActive, true);
    assert.equal(activated.entityProfile.sunbizDocumentNumber, 'L26000999888');

    const activeStatus = computeStatusReport({
      siteConfigPath: sandboxSitePath,
      entityProfilePath: sandboxProfilePath,
      nowMs: Date.parse('2026-12-08T12:00:00Z'),
    });
    assert.equal(activeStatus.mode, 'FLORIDA_LLC_ACTIVE');
    assert.equal(activeStatus.activeEntityName, 'Wishsmith AI LLC');
    assert.equal(activeStatus.dmca512.renewalDueIso, '2029-12-08');
    assert.equal(activeStatus.dmca512.renewalAlarmActive, false);

    // (c) Revert restores Pre-LLC cleanly
    const reverted = revertPreLlcOnFiles({
      siteConfigPath: sandboxSitePath,
      entityProfilePath: sandboxProfilePath,
    });
    assert.equal(reverted.siteConfig.floridaSunbizActive, false);
    assert.equal(reverted.siteConfig.entitySuffix, '');
    assert.equal('sunbizDocumentNumber' in reverted.siteConfig, false);
    assert.equal(reverted.entityProfile.floridaSunbizActive, false);
    assert.equal(reverted.entityProfile.sunbizDocumentNumber, 'PENDING_SUNBIZ_POSTING');

    const revertedStatus = computeStatusReport({
      siteConfigPath: sandboxSitePath,
      entityProfilePath: sandboxProfilePath,
      nowMs: Date.parse('2029-11-15T12:00:00Z'),
    });
    assert.equal(revertedStatus.mode, 'PRE_LLC_SOLE_PROPRIETORSHIP_BRAND');
    assert.equal(revertedStatus.activeEntityName, 'Wishsmith AI');
    assert.equal(revertedStatus.dmca512.renewalAlarmActive, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Confirm live public_portal/site_config.json was NEVER mutated
  const liveRawAfter = fs.readFileSync(DEFAULT_SITE_CONFIG_PATH);
  const liveShaAfter = createHash('sha256').update(liveRawAfter).digest('hex');
  assert.equal(liveShaAfter, liveShaBefore, 'Live site_config.json was unexpectedly mutated!');
  const liveParsed = JSON.parse(liveRawAfter.toString('utf8'));
  assert.equal(liveParsed.floridaSunbizActive, false);

  const summary = {
    ok: true,
    sandbox_isolated: true,
    invalid_doc_and_missing_ra_rejected: true,
    activation_and_dmca_3yr_verified: true,
    revert_pre_llc_verified: true,
    live_site_config_unchanged: true,
    live_florida_sunbiz_active: liveParsed.floridaSunbizActive,
  };
  console.log('ACTIVATE_FLORIDA_LLC_SELFTEST_OK', JSON.stringify(summary));
  return summary;
}

function parseCliArgs(argv) {
  const args = { flags: new Set(), values: {} };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (!tok.startsWith('--')) continue;
    const eqIdx = tok.indexOf('=');
    if (eqIdx !== -1) {
      args.values[tok.slice(2, eqIdx)] = tok.slice(eqIdx + 1);
    } else {
      const key = tok.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args.values[key] = next;
        i++;
      } else {
        args.flags.add(key);
      }
    }
  }
  return args;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const parsed = parseCliArgs(process.argv.slice(2));
  const entityProfilePath =
    parsed.values['entity-profile'] || discoverSiblingEntityProfile(REPO_ROOT);

  if (parsed.flags.has('self-test')) {
    runActivateFloridaLlcSelfTest();
  } else if (parsed.flags.has('status')) {
    const status = computeStatusReport({
      siteConfigPath: parsed.values['site-config'] || DEFAULT_SITE_CONFIG_PATH,
      entityProfilePath,
    });
    console.log('FLORIDA_LLC_STATUS', JSON.stringify(status, null, 2));
  } else if (parsed.flags.has('activate')) {
    const res = applyActivationToFiles({
      siteConfigPath: parsed.values['site-config'] || DEFAULT_SITE_CONFIG_PATH,
      entityProfilePath,
      docNumber: parsed.values['doc-number'],
      raName: parsed.values['ra-name'],
      raAddress: parsed.values['ra-address'],
      businessPhone: parsed.values['business-phone'],
      dmcaFiledDate: parsed.values['dmca-filed-date'],
    });
    if (!parsed.flags.has('skip-pipeline')) {
      runPortalBuildAndAudit({ deploy: parsed.flags.has('deploy') });
    }
    console.log('FLORIDA_LLC_ACTIVATED_OK', JSON.stringify(res, null, 2));
  } else if (parsed.flags.has('revert-pre-llc')) {
    const res = revertPreLlcOnFiles({
      siteConfigPath: parsed.values['site-config'] || DEFAULT_SITE_CONFIG_PATH,
      entityProfilePath,
    });
    if (!parsed.flags.has('skip-pipeline')) {
      runPortalBuildAndAudit({ deploy: parsed.flags.has('deploy') });
    }
    console.log('FLORIDA_LLC_REVERTED_PRE_LLC_OK', JSON.stringify(res, null, 2));
  } else {
    console.error(
      'Usage: node scripts/activate_florida_llc.mjs [--status | --self-test | --activate --doc-number L26000XXXXXX --ra-name "..." --ra-address "..." --business-phone "+1-..." [--dmca-filed-date YYYY-MM-DD] [--deploy] | --revert-pre-llc]'
    );
    process.exit(1);
  }
}
