import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLivePromoScenes,
  computePromoTimeline,
  getExportCanvasDimensions,
  getSceneStartTimeSec,
  HOSTING_DOMAIN_LABEL,
  PROMO_SCENES,
  TOTAL_PROMO_DURATION_SEC,
} from './promoVideoRenderer';

test('promo video timeline starts with Login Page at scene 01 and covers all authentic KasBon scenes', () => {
  assert.equal(PROMO_SCENES.length, 7);
  assert.ok(TOTAL_PROMO_DURATION_SEC >= 30);
  assert.equal(HOSTING_DOMAIN_LABEL, 'kstudioproject.com');

  // Verify every scene uses a real local app capture under /assets/promo/ plus cartoon dialogue script
  for (const scene of PROMO_SCENES) {
    assert.ok(scene.screenshotUrl.startsWith('/assets/promo/scene-'));
    assert.equal(scene.callouts.length, 2);
    assert.ok(scene.tapHotspot.x >= 0 && scene.tapHotspot.x <= 1);
    assert.ok(scene.tapHotspot.y >= 0 && scene.tapHotspot.y <= 1);
    assert.ok(scene.sorayaDialogue.length > 20);
    assert.ok(scene.customerReaction.length > 5);
    assert.ok(scene.cartoonSfx.length > 2);
  }

  // Scene 01 MUST be opening / login
  const start = computePromoTimeline(0);
  assert.equal(start.sceneIndex, 0);
  assert.equal(start.totalProgress, 0);

  // Soraya AI Advisor is at index 5
  const sorayaStart = getSceneStartTimeSec(5) + 0.5;
  const sorayaState = computePromoTimeline(sorayaStart);
  assert.equal(sorayaState.scene.id, 'soraya');
  assert.equal(sorayaState.sceneIndex, 5);

  // Final scene is closing & mentions kstudioproject.com
  const end = computePromoTimeline(TOTAL_PROMO_DURATION_SEC + 5);
  assert.equal(end.scene.id, 'closing');
  assert.equal(end.sceneIndex, 6);
  assert.ok(end.scene.subcopy.includes('kstudioproject.com'));
  assert.equal(end.totalProgress, 1);
  assert.equal(end.sceneProgress, 1);
});

test('buildLivePromoScenes dynamically syncs active version, Soraya live status, and cartoon dialogue overrides', () => {
  const scenesOnline = buildLivePromoScenes({
    activeVersion: 'v2.6.1',
    sorayaMaintenance: false,
    overrides: {
      login: {
        sorayaDialogue: 'Halo calon pengguna baru! Yuk cobain KasBon sekarang!',
      },
    },
  });
  assert.ok(scenesOnline[1].badge.includes('V2.6.1'));
  assert.equal(
    scenesOnline[1].sorayaDialogue,
    'Halo calon pengguna baru! Yuk cobain KasBon sekarang!'
  );
  assert.equal(scenesOnline[5].id, 'soraya');
  assert.equal(scenesOnline[5].callouts[1], 'Status: ONLINE Real-Time');

  const scenesMaint = buildLivePromoScenes({
    activeVersion: 'v2.6.1',
    sorayaMaintenance: true,
  });
  assert.equal(scenesMaint[5].callouts[1], 'Status: Sedang Maintenance');
});

test('getExportCanvasDimensions returns Full HD portrait 9:16 and landscape 16:9 sizes', () => {
  assert.deepEqual(getExportCanvasDimensions('9:16'), { width: 1080, height: 1920 });
  assert.deepEqual(getExportCanvasDimensions('16:9'), { width: 1920, height: 1080 });
});
