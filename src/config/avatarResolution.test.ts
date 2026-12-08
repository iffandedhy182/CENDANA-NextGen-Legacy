import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSelectableAvatars,
  resolveAvatarSelection,
  type ProfileAvatarOption,
} from './avatarResolution';

const REGULAR_AVATARS: ProfileAvatarOption[] = [
  { id: 'pria', label: 'Pria', group: 'Pria', src: 'pria.jpg' },
  { id: 'wanita', label: 'Wanita', group: 'Wanita', src: 'wanita.jpg' },
  { id: 'orangtua_ayah', label: 'Orang Tua · Ayah', group: 'Orang Tua', src: 'ayah.jpg' },
  {
    id: 'wanita_elegan',
    label: 'Han So-Hee',
    group: 'Wanita',
    src: 'wanita-elegan.jpg',
    isProExclusive: true,
  },
  {
    id: 'maskot_ranger',
    label: 'CENDANA Lightyear',
    group: 'Maskot',
    src: 'maskot-ranger.jpg',
    isProExclusive: true,
  },
  {
    id: 'kaito',
    label: 'Kaito',
    group: 'Pria',
    src: 'kaito.jpg',
    isProExclusive: true,
  },
  {
    id: 'soraya_ai',
    label: 'Soraya AI',
    group: 'Wanita',
    src: 'soraya-ai.jpg',
    isProExclusive: true,
  },
  {
    id: 'vip_hijab',
    label: 'Zaindy Fatiya',
    group: 'Wanita',
    src: 'vip-hijab.jpg',
    isSpecialExclusive: true,
    allowedEmails: ['untukstalkerya@gmail.com'],
  },
];

const DEVELOPER_AVATAR: ProfileAvatarOption = {
  id: 'developer_chelsea',
  label: 'London Blue Chelsea FC',
  group: 'Pria',
  src: 'developer-chelsea.jpg',
  isDeveloperExclusive: true,
};

test('developer defaults to exclusive Chelsea FC avatar when avatarId is unset or pria', () => {
  const defaultDev = resolveAvatarSelection({
    isSuperuser: true,
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(defaultDev.src, 'developer-chelsea.jpg');
  assert.equal(defaultDev.isDeveloperExclusive, true);
  assert.equal(defaultDev.isCustom, false);

  const priaDev = resolveAvatarSelection({
    avatarId: 'pria',
    isSuperuser: true,
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(priaDev.src, 'developer-chelsea.jpg');
  assert.equal(priaDev.isDeveloperExclusive, true);
});

test('regular free users see developer, VIP, and Pro-exclusive avatars as locked and fall back to default', () => {
  const regularUser = resolveAvatarSelection({
    avatarId: 'developer_chelsea',
    isSuperuser: false,
    isPro: false,
    userEmail: 'regular@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(regularUser.src, 'pria.jpg');
  assert.equal(regularUser.isDeveloperExclusive, false);

  const freeTryingPro = resolveAvatarSelection({
    avatarId: 'maskot_ranger',
    isSuperuser: false,
    isPro: false,
    userEmail: 'regular@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(freeTryingPro.id, 'pria');
  assert.equal(freeTryingPro.src, 'pria.jpg');
  assert.equal(freeTryingPro.isProExclusive, false);

  const freeTryingVip = resolveAvatarSelection({
    avatarId: 'vip_hijab',
    isSuperuser: false,
    isPro: false,
    userEmail: 'regular@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(freeTryingVip.id, 'pria');
  assert.equal(freeTryingVip.isSpecialExclusive, false);

  const regularSelectable = getSelectableAvatars({
    isSuperuser: false,
    isPro: false,
    userEmail: 'regular@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(regularSelectable.length, REGULAR_AVATARS.length);
  assert.equal(regularSelectable.find((a) => a.id === 'developer_chelsea')?.isLocked, true);
  assert.equal(regularSelectable.find((a) => a.id === 'wanita_elegan')?.isLocked, true);
  assert.equal(regularSelectable.find((a) => a.id === 'maskot_ranger')?.isLocked, true);
  assert.equal(regularSelectable.find((a) => a.id === 'kaito')?.isLocked, true);
  assert.equal(regularSelectable.find((a) => a.id === 'soraya_ai')?.isLocked, true);
  assert.equal(regularSelectable.find((a) => a.id === 'vip_hijab'), undefined);
  assert.equal(regularSelectable.find((a) => a.id === 'pria')?.isLocked, false);

  const freeTryingKaito = resolveAvatarSelection({
    avatarId: 'kaito',
    isSuperuser: false,
    isPro: false,
    userEmail: 'regular@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(freeTryingKaito.id, 'pria');

  const freeTryingSoraya = resolveAvatarSelection({
    avatarId: 'soraya_ai',
    isSuperuser: false,
    isPro: false,
    userEmail: 'regular@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(freeTryingSoraya.id, 'pria');
});

test('Pro users unlock Pro-exclusive avatars while VIP hijab is completely hidden and developer avatar remains locked', () => {
  const proSelectable = getSelectableAvatars({
    isSuperuser: false,
    isPro: true,
    userEmail: 'prouser@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(proSelectable.find((a) => a.id === 'wanita_elegan')?.isLocked, false);
  assert.equal(proSelectable.find((a) => a.id === 'maskot_ranger')?.isLocked, false);
  assert.equal(proSelectable.find((a) => a.id === 'kaito')?.isLocked, false);
  assert.equal(proSelectable.find((a) => a.id === 'soraya_ai')?.isLocked, false);
  assert.equal(proSelectable.find((a) => a.id === 'vip_hijab'), undefined);
  assert.equal(proSelectable.find((a) => a.id === 'developer_chelsea')?.isLocked, true);

  const proTryingVip = resolveAvatarSelection({
    avatarId: 'vip_hijab',
    isSuperuser: false,
    isPro: true,
    userEmail: 'prouser@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(proTryingVip.id, 'pria');

  const proSelectedMascot = resolveAvatarSelection({
    avatarId: 'maskot_ranger',
    isSuperuser: false,
    isPro: true,
    userEmail: 'prouser@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(proSelectedMascot.id, 'maskot_ranger');
  assert.equal(proSelectedMascot.src, 'maskot-ranger.jpg');
  assert.equal(proSelectedMascot.isProExclusive, true);

  const proSelectedKaito = resolveAvatarSelection({
    avatarId: 'kaito',
    isSuperuser: false,
    isPro: true,
    userEmail: 'prouser@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(proSelectedKaito.id, 'kaito');
  assert.equal(proSelectedKaito.isProExclusive, true);

  const proSelectedSoraya = resolveAvatarSelection({
    avatarId: 'soraya_ai',
    isSuperuser: false,
    isPro: true,
    userEmail: 'prouser@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(proSelectedSoraya.id, 'soraya_ai');
  assert.equal(proSelectedSoraya.isProExclusive, true);
});

test('untukstalkerya@gmail.com unlocks vip_hijab exclusively without unlocking developer avatar', () => {
  const vipSelectable = getSelectableAvatars({
    isSuperuser: false,
    isPro: false,
    userEmail: 'UntukStalkerYa@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(vipSelectable.find((a) => a.id === 'vip_hijab')?.isLocked, false);
  assert.equal(vipSelectable.find((a) => a.id === 'developer_chelsea')?.isLocked, true);
  assert.equal(vipSelectable.find((a) => a.id === 'wanita_elegan')?.isLocked, true);

  const vipResolved = resolveAvatarSelection({
    avatarId: 'vip_hijab',
    isSuperuser: false,
    isPro: false,
    userEmail: 'untukstalkerya@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(vipResolved.id, 'vip_hijab');
  assert.equal(vipResolved.src, 'vip-hijab.jpg');
  assert.equal(vipResolved.isSpecialExclusive, true);
});

test('developer selectable list includes Pro-exclusive, VIP hijab, and developer avatars unlocked', () => {
  const devSelectable = getSelectableAvatars({
    isSuperuser: true,
    isPro: false,
    userEmail: 'kstudioproject182@gmail.com',
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(devSelectable.length, REGULAR_AVATARS.length + 1);
  assert.equal(devSelectable.find((a) => a.id === 'developer_chelsea')?.isLocked, false);
  assert.equal(devSelectable.find((a) => a.id === 'vip_hijab')?.isLocked, false);
  assert.equal(devSelectable.find((a) => a.id === 'wanita_elegan')?.isLocked, false);
  assert.equal(devSelectable.find((a) => a.id === 'maskot_ranger')?.isLocked, false);

  const devVipResolved = resolveAvatarSelection({
    avatarId: 'vip_hijab',
    isSuperuser: true,
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(devVipResolved.id, 'vip_hijab');
  assert.equal(devVipResolved.src, 'vip-hijab.jpg');
});

test('custom uploaded data URL takes precedence for both free and developer users', () => {
  const customUrl = 'data:image/jpeg;base64,AAAA';
  const freeCustom = resolveAvatarSelection({
    avatarId: 'maskot_ranger',
    avatarDataUrl: customUrl,
    isSuperuser: false,
    isPro: false,
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(freeCustom.src, customUrl);
  assert.equal(freeCustom.isCustom, true);

  const devCustom = resolveAvatarSelection({
    avatarId: 'pria',
    avatarDataUrl: customUrl,
    isSuperuser: true,
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(devCustom.src, customUrl);
  assert.equal(devCustom.isCustom, true);
  assert.equal(devCustom.isDeveloperExclusive, false);
});

test('developer choosing another standard avatar displays that standard avatar', () => {
  const devWanita = resolveAvatarSelection({
    avatarId: 'wanita',
    isSuperuser: true,
    regularAvatars: REGULAR_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
  assert.equal(devWanita.id, 'wanita');
  assert.equal(devWanita.src, 'wanita.jpg');
  assert.equal(devWanita.isDeveloperExclusive, false);
});
