import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CENDANA_ICON_REGISTRY,
  GMDS_ICON_SYSTEM_POLICY,
  getIconSizeClass,
  getIconStrokeClass,
  getMissingMasterIconAssetsAudit,
  resolveIconSpec,
} from './iconRegistry';

describe('CENDANA Master Iconography Registry (IMP-02.2F)', () => {
  it('registers all core semantic domains and preserves protected identity slots', () => {
    assert.ok(CENDANA_ICON_REGISTRY['nav.home']);
    assert.equal(CENDANA_ICON_REGISTRY['nav.home'].isProtectedIdentity, true);
    assert.equal(CENDANA_ICON_REGISTRY['nav.home'].lucideName, 'Home');

    assert.ok(CENDANA_ICON_REGISTRY['nav.soraya_advisor']);
    assert.equal(CENDANA_ICON_REGISTRY['nav.soraya_advisor'].isProtectedIdentity, true);
    assert.equal(CENDANA_ICON_REGISTRY['nav.soraya_advisor'].fallbackMode, 'custom_component_preserved');

    assert.ok(CENDANA_ICON_REGISTRY['membership.founder']);
    assert.equal(CENDANA_ICON_REGISTRY['membership.founder'].isProtectedIdentity, true);

    assert.ok(CENDANA_ICON_REGISTRY['membership.concierge']);
    assert.equal(CENDANA_ICON_REGISTRY['membership.concierge'].isProtectedIdentity, true);
  });

  it('preserves stroke widths, sizes, and responsive shrink-0 behavior', () => {
    assert.equal(GMDS_ICON_SYSTEM_POLICY.strokeRegular, 1.9);
    assert.equal(GMDS_ICON_SYSTEM_POLICY.strokeActive, 2.2);
    assert.equal(getIconStrokeClass(false), 'stroke-[1.9]');
    assert.equal(getIconStrokeClass(true), 'stroke-[2.2]');
    assert.equal(getIconSizeClass('nav'), 'w-[20px] h-[20px] shrink-0');

    for (const icon of Object.values(CENDANA_ICON_REGISTRY)) {
      assert.equal(icon.accessibilityRule.requiresResponsiveShrinkZero, true);
      assert.equal(icon.accessibilityRule.decorativeAriaHidden, true);
      assert.ok(icon.component);
    }
  });

  it('resolves semantic icon lookup and reports missing custom master icon pack accurately', () => {
    const budget = resolveIconSpec('finance.budget');
    assert.equal(budget.code, 'CD-IC-FIN04');
    assert.equal(budget.lucideName, 'PieChart');
    assert.equal(budget.masterAssetAvailable, false);

    const audit = getMissingMasterIconAssetsAudit();
    assert.equal(audit.masterIconPackAvailable, false);
    assert.ok(audit.totalRegisteredIcons >= 35);
    assert.ok(audit.protectedCount >= 14);
  });
});
