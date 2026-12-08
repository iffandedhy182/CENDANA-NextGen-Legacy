import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CENDANA_TEXTURE_REGISTRY,
  GMDS_TEXTURE_POLICY,
  getMissingTextureAssetsAudit,
  resolveRoleTextureSpec,
} from './textureRegistry';

describe('CENDANA Luxury Texture System Registry (IMP-02.2E)', () => {
  it('registers all six textures CD-T01 through CD-T06', () => {
    assert.ok(CENDANA_TEXTURE_REGISTRY['CD-T01']);
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T01'].name, 'Pure Matte');

    assert.ok(CENDANA_TEXTURE_REGISTRY['CD-T02']);
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T02'].name, 'Heritage Silk');

    assert.ok(CENDANA_TEXTURE_REGISTRY['CD-T03']);
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T03'].name, 'Royal Satin (V1.1)');
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T03'].version, 'V1.1');

    assert.ok(CENDANA_TEXTURE_REGISTRY['CD-T04']);
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T04'].name, 'Champagne Metal');

    assert.ok(CENDANA_TEXTURE_REGISTRY['CD-T05']);
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T05'].name, 'Heritage Emboss');

    assert.ok(CENDANA_TEXTURE_REGISTRY['CD-T06']);
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T06'].name, 'Imperial Midnight (V1.1)');
    assert.equal(CENDANA_TEXTURE_REGISTRY['CD-T06'].version, 'V1.1');
  });

  it('strictly enforces Founder intensity cap at 5% and Concierge at 4%', () => {
    assert.equal(GMDS_TEXTURE_POLICY.founderMaxIntensityCap, 0.05);
    assert.equal(GMDS_TEXTURE_POLICY.conciergeMaxIntensityCap, 0.04);
    assert.equal(GMDS_TEXTURE_POLICY.lifetimeMaxIntensityCap, 0.03);
    assert.equal(GMDS_TEXTURE_POLICY.proMaxIntensityCap, 0.02);
    assert.equal(GMDS_TEXTURE_POLICY.starterMaxIntensityCap, 0.0);
  });

  it('evaluates effectiveIntensity and effectiveOpacity strictly to 0 when assets are pending', () => {
    const founderResolved = resolveRoleTextureSpec({ isFounder: true });
    assert.equal(founderResolved.role, 'founder');
    assert.equal(founderResolved.maxIntensityCap, 0.05);
    assert.equal(founderResolved.effectiveIntensity, 0);
    assert.equal(founderResolved.effectiveOpacity, 0);
    assert.equal(founderResolved.isActive, false);
    assert.equal(founderResolved.masterAssetAvailable, false);
    assert.equal(founderResolved.cssVariableMap['--gmds-texture-url'], 'none');
    assert.equal(founderResolved.cssVariableMap['--gmds-texture-effective-intensity'], '0');

    const conciergeResolved = resolveRoleTextureSpec({ isConcierge: true });
    assert.equal(conciergeResolved.role, 'concierge');
    assert.equal(conciergeResolved.maxIntensityCap, 0.04);
    assert.equal(conciergeResolved.effectiveIntensity, 0);
    assert.equal(conciergeResolved.effectiveOpacity, 0);
    assert.equal(conciergeResolved.isActive, false);
    assert.equal(conciergeResolved.masterAssetAvailable, false);
  });

  it('correctly maps all five membership roles to designated textures', () => {
    const founder = resolveRoleTextureSpec({ isFounder: true });
    assert.equal(founder.primaryTextureId, 'CD-T06');
    assert.equal(founder.maxIntensityCap, 0.05);

    const concierge = resolveRoleTextureSpec({ isConcierge: true });
    assert.equal(concierge.primaryTextureId, 'CD-T05');
    assert.equal(concierge.maxIntensityCap, 0.04);

    const lifetime = resolveRoleTextureSpec({ isLifetime: true });
    assert.equal(lifetime.primaryTextureId, 'CD-T03');
    assert.equal(lifetime.maxIntensityCap, 0.03);

    const pro = resolveRoleTextureSpec({ isPro: true });
    assert.equal(pro.primaryTextureId, 'CD-T03');
    assert.equal(pro.maxIntensityCap, 0.02);

    const starter = resolveRoleTextureSpec({});
    assert.equal(starter.primaryTextureId, null);
    assert.equal(starter.maxIntensityCap, 0.0);
    assert.equal(starter.effectiveIntensity, 0.0);
  });

  it('audits missing texture assets accurately with no synthetic generation', () => {
    const missing = getMissingTextureAssetsAudit();
    assert.equal(missing.length, 6);
    assert.equal(missing[0].id, 'CD-T01');
    assert.equal(missing[2].id, 'CD-T03');
    assert.equal(missing[2].version, 'V1.1');
    assert.equal(missing[5].id, 'CD-T06');
    assert.equal(missing[5].version, 'V1.1');
    for (const item of missing) {
      assert.equal(item.status, 'MISSING (DEACTIVATED)');
    }
  });
});
