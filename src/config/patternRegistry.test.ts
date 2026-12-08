import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CENDANA_PATTERN_REGISTRY,
  GMDS_PATTERN_POLICY,
  getMissingPatternAssetsAudit,
  resolveRolePatternSpec,
} from './patternRegistry';

describe('CENDANA Pattern & Graphic Elements Registry (IMP-02.2D)', () => {
  it('registers all three required master patterns', () => {
    assert.ok(CENDANA_PATTERN_REGISTRY['CD-P01']);
    assert.equal(CENDANA_PATTERN_REGISTRY['CD-P01'].name, 'Heritage Botanical CD-P01');

    assert.ok(CENDANA_PATTERN_REGISTRY['CD-P02']);
    assert.equal(CENDANA_PATTERN_REGISTRY['CD-P02'].name, 'Nexus Geometric CD-P02');

    assert.ok(CENDANA_PATTERN_REGISTRY['CD-SGE01']);
    assert.equal(CENDANA_PATTERN_REGISTRY['CD-SGE01'].name, 'Signature Graphic Elements V1.0');
  });

  it('strictly enforces Founder cap at 12% and Concierge cap at 8%', () => {
    assert.equal(GMDS_PATTERN_POLICY.founderMaxOpacityCap, 0.12);
    assert.equal(GMDS_PATTERN_POLICY.conciergeMaxOpacityCap, 0.08);
    assert.equal(GMDS_PATTERN_POLICY.lifetimeMaxOpacityCap, 0.05);
    assert.equal(GMDS_PATTERN_POLICY.proMaxOpacityCap, 0.04);
    assert.equal(GMDS_PATTERN_POLICY.starterMaxOpacityCap, 0.0);
  });

  it('keeps effective opacity strictly at 0 when master assets are missing / inactive', () => {
    const founderResolved = resolveRolePatternSpec({ isFounder: true });
    assert.equal(founderResolved.role, 'founder');
    assert.equal(founderResolved.maxOpacityCap, 0.12);
    assert.equal(founderResolved.effectiveOpacity, 0);
    assert.equal(founderResolved.isActive, false);
    assert.equal(founderResolved.masterAssetAvailable, false);
    assert.equal(founderResolved.cssVariableMap['--gmds-pattern-url'], 'none');
    assert.equal(founderResolved.cssVariableMap['--gmds-pattern-effective-opacity'], '0');

    const conciergeResolved = resolveRolePatternSpec({ isConcierge: true });
    assert.equal(conciergeResolved.role, 'concierge');
    assert.equal(conciergeResolved.maxOpacityCap, 0.08);
    assert.equal(conciergeResolved.effectiveOpacity, 0);
    assert.equal(conciergeResolved.isActive, false);
    assert.equal(conciergeResolved.masterAssetAvailable, false);
  });

  it('correctly maps all five membership roles', () => {
    const founder = resolveRolePatternSpec({ isFounder: true });
    assert.equal(founder.primaryPatternId, 'CD-P01');

    const concierge = resolveRolePatternSpec({ isConcierge: true });
    assert.equal(concierge.primaryPatternId, 'CD-P02');

    const lifetime = resolveRolePatternSpec({ isLifetime: true });
    assert.equal(lifetime.primaryPatternId, 'CD-P01');

    const pro = resolveRolePatternSpec({ isPro: true });
    assert.equal(pro.primaryPatternId, 'CD-P02');

    const starter = resolveRolePatternSpec({});
    assert.equal(starter.primaryPatternId, null);
    assert.equal(starter.maxOpacityCap, 0.0);
    assert.equal(starter.effectiveOpacity, 0.0);
  });

  it('reports missing pattern assets audit accurately without synthetic patterns', () => {
    const missing = getMissingPatternAssetsAudit();
    assert.equal(missing.length, 3);
    assert.equal(missing[0].id, 'CD-P01');
    assert.equal(missing[1].id, 'CD-P02');
    assert.equal(missing[2].id, 'CD-SGE01');
    for (const item of missing) {
      assert.equal(item.status, 'MISSING (DEACTIVATED)');
    }
  });
});
