import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getCardTiersForBank,
  resolveWalletCardDesign,
  sanitizeCardTier,
} from './walletCardDesigns';

describe('walletCardDesigns', () => {
  it('provides BCA Blue, Gold, Platinum, Prioritas Black, Solitaire, and Xpresi tiers', () => {
    const tiers = getCardTiersForBank('BCA', 'BCA Utama');
    const ids = tiers.map((t) => t.id);
    assert.ok(ids.includes('bca_blue'));
    assert.ok(ids.includes('bca_gold'));
    assert.ok(ids.includes('bca_platinum'));
    assert.ok(ids.includes('bca_prioritas'));
    assert.ok(ids.includes('bca_solitaire'));
    assert.ok(ids.includes('bca_xpresi'));
  });

  it('resolves explicit cardTier directly when saved on wallet', () => {
    const design = resolveWalletCardDesign({
      bankType: 'BCA',
      name: 'Rekening Utama',
      colorTheme: 'teal',
      cardTier: 'bca_prioritas',
    });
    assert.equal(design.id, 'bca_prioritas');
    assert.equal(design.shortBadge, 'PRIORITAS');
    assert.equal(design.textTone, 'light');
  });

  it('infers tier from wallet name keywords when cardTier is omitted', () => {
    const bcaGold = resolveWalletCardDesign({
      bankType: 'BCA',
      name: 'Tabungan BCA Gold',
      colorTheme: 'teal',
    });
    assert.equal(bcaGold.id, 'bca_gold');
    assert.equal(bcaGold.textTone, 'dark');

    const bniEmerald = resolveWalletCardDesign({
      bankType: 'BNI',
      name: 'BNI Emerald Tabungan',
      colorTheme: 'teal',
    });
    assert.equal(bniEmerald.id, 'bni_emerald');

    const mandiriBlack = resolveWalletCardDesign({
      bankType: 'Mandiri',
      name: 'Mandiri Prioritas',
      colorTheme: 'teal',
    });
    assert.equal(mandiriBlack.id, 'mandiri_prioritas');
  });

  it('defaults to the authentic primary bank card design for major banks and e-wallets', () => {
    assert.equal(
      resolveWalletCardDesign({ bankType: 'BCA', name: 'BCA Gaji', colorTheme: 'teal' }).id,
      'bca_blue'
    );
    assert.equal(
      resolveWalletCardDesign({ bankType: 'Maybank', name: 'Maybank', colorTheme: 'gold' }).id,
      'maybank_classic'
    );
    assert.equal(
      resolveWalletCardDesign({ bankType: 'GoPay', name: 'GoPay Harian', colorTheme: 'teal' }).id,
      'gopay_classic'
    );
    assert.equal(
      resolveWalletCardDesign({ bankType: 'Dana Tunai', name: 'Dompet Cash', colorTheme: 'gold' }).id,
      'cash_emerald'
    );
  });

  it('sanitizes cardTier safely for Firestore rules', () => {
    assert.equal(sanitizeCardTier('  BCA_Prioritas!! '), 'bca_prioritas');
    assert.equal(sanitizeCardTier(''), '');
    assert.equal(sanitizeCardTier(undefined), '');
  });
});
