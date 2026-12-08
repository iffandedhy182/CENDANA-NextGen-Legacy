import avatarPriaImg from '../assets/images/avatar_pria_1795570690087.jpg';
import avatarDeveloperImg from '../assets/images/avatar_developer_chelsea_clean_1795709719177.jpg';
import avatarWanitaImg from '../assets/images/avatar_wanita_asian_fair_1795957809532.jpg';
import avatarWanitaEleganImg from '../assets/images/avatar_han_so_hee_v2_1795952910524.jpg';
import avatarMaskotRangerImg from '../assets/images/avatar_maskot_ranger_1795951720733.jpg';
import avatarKaitoImg from '../assets/images/avatar_kaito_2d_1796221446849.jpg';
import avatarSorayaAiImg from '../assets/images/avatar_soraya_ai_elegant_2d_1796222007511.jpg';
import avatarVipHijabImg from '../assets/images/avatar_vip_hijab_1795953550512.jpg';
import avatarAyahImg from '../assets/images/avatar_orangtua_ayah_1795570691243.jpg';
import avatarIbuImg from '../assets/images/avatar_orangtua_ibu_1795570692162.jpg';
import avatarAnakLakiImg from '../assets/images/avatar_anak_laki_1795570693192.jpg';
import avatarAnakPerempuanImg from '../assets/images/avatar_anak_perempuan_1795570692992.jpg';
import {
  canAccessAvatarOption,
  DEFAULT_AVATAR_ID,
  getSelectableAvatars,
  isValidAvatarDataUrl,
  MAX_AVATAR_DATA_URL_LENGTH,
  resolveAvatarSelection,
  type ProfileAvatarGroup,
  type ProfileAvatarId,
  type ProfileAvatarOption,
  type ResolvedProfileAvatar,
} from './avatarResolution';

export {
  DEFAULT_AVATAR_ID,
  isValidAvatarDataUrl,
  MAX_AVATAR_DATA_URL_LENGTH,
};
export type {
  ProfileAvatarGroup,
  ProfileAvatarId,
  ProfileAvatarOption,
  ResolvedProfileAvatar,
};

export const PROFILE_AVATARS: ProfileAvatarOption[] = [
  {
    id: 'pria',
    label: 'Pria',
    group: 'Pria',
    src: avatarPriaImg,
  },
  {
    id: 'wanita',
    label: 'Wanita',
    group: 'Wanita',
    src: avatarWanitaImg,
  },
  {
    id: 'orangtua_ayah',
    label: 'Orang Tua · Ayah',
    group: 'Orang Tua',
    src: avatarAyahImg,
  },
  {
    id: 'orangtua_ibu',
    label: 'Orang Tua · Ibu',
    group: 'Orang Tua',
    src: avatarIbuImg,
  },
  {
    id: 'anak_laki',
    label: 'Anak Laki-laki',
    group: 'Anak-anak',
    src: avatarAnakLakiImg,
  },
  {
    id: 'anak_perempuan',
    label: 'Anak Perempuan',
    group: 'Anak-anak',
    src: avatarAnakPerempuanImg,
  },
  {
    id: 'kaito',
    label: 'Kaito',
    group: 'Pria',
    src: avatarKaitoImg,
    isProExclusive: true,
  },
  {
    id: 'soraya_ai',
    label: 'Soraya AI',
    group: 'Wanita',
    src: avatarSorayaAiImg,
    isProExclusive: true,
  },
  {
    id: 'wanita_elegan',
    label: 'Han So-Hee',
    group: 'Wanita',
    src: avatarWanitaEleganImg,
    isProExclusive: true,
  },
  {
    id: 'maskot_ranger',
    label: 'CENDANA Lightyear',
    group: 'Maskot',
    src: avatarMaskotRangerImg,
    isProExclusive: true,
  },
  {
    id: 'vip_hijab',
    label: 'Zaindy Fatiya',
    group: 'Wanita',
    src: avatarVipHijabImg,
    isSpecialExclusive: true,
    allowedEmails: ['untukstalkerya@gmail.com'],
  },
];

export const DEVELOPER_AVATAR: ProfileAvatarOption = {
  id: 'developer_chelsea',
  label: 'London Blue Chelsea FC',
  group: 'Pria',
  src: avatarDeveloperImg,
  isDeveloperExclusive: true,
};

export function isValidAvatarId(val: unknown): val is ProfileAvatarId {
  return (
    typeof val === 'string' &&
    (val === DEVELOPER_AVATAR.id || PROFILE_AVATARS.some((item) => item.id === val))
  );
}

export function isProExclusiveAvatarId(val: unknown): boolean {
  return (
    typeof val === 'string' &&
    PROFILE_AVATARS.some((item) => item.id === val && Boolean(item.isProExclusive))
  );
}

export function isSpecialOrDevExclusiveAvatarId(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  if (val === DEVELOPER_AVATAR.id) return true;
  return PROFILE_AVATARS.some(
    (item) =>
      item.id === val &&
      (Boolean(item.isSpecialExclusive) || Boolean(item.allowedEmails?.length))
  );
}

export function canUserSelectAvatarId(
  avatarId: string | undefined,
  params: { isSuperuser?: boolean; isPro?: boolean; userEmail?: string }
): boolean {
  if (!avatarId) return true;
  if (avatarId === DEVELOPER_AVATAR.id) {
    return canAccessAvatarOption(DEVELOPER_AVATAR, params);
  }
  const found = PROFILE_AVATARS.find((item) => item.id === avatarId);
  if (!found) return false;
  return canAccessAvatarOption(found, params);
}

export function getAvatarById(avatarId?: string): ProfileAvatarOption {
  return (
    PROFILE_AVATARS.find((item) => item.id === avatarId) ?? PROFILE_AVATARS[0]
  );
}

export function getSelectableProfileAvatars(
  isSuperuser?: boolean,
  isPro?: boolean,
  userEmail?: string
): ProfileAvatarOption[] {
  return getSelectableAvatars({
    isSuperuser,
    isPro,
    userEmail,
    regularAvatars: PROFILE_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
}

export function resolveProfileAvatarDisplay(params: {
  avatarId?: string;
  avatarDataUrl?: string;
  isSuperuser?: boolean;
  isPro?: boolean;
  userEmail?: string;
}): ResolvedProfileAvatar {
  return resolveAvatarSelection({
    ...params,
    regularAvatars: PROFILE_AVATARS,
    developerAvatar: DEVELOPER_AVATAR,
  });
}

export async function compressAvatarFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WEBP) yang valid.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran file terlalu besar (maksimal 15 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file foto dari perangkat.'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error('Dimensi gambar tidak valid.');
    }

    const cropSize = Math.min(srcW, srcH);
    const sx = Math.floor((srcW - cropSize) / 2);
    const sy = Math.floor((srcH - cropSize) / 2);

    const attempts: Array<{ size: number; quality: number }> = [
      { size: 160, quality: 0.84 },
      { size: 160, quality: 0.72 },
      { size: 144, quality: 0.65 },
      { size: 128, quality: 0.58 },
      { size: 112, quality: 0.5 },
    ];

    for (const attempt of attempts) {
      const canvas = document.createElement('canvas');
      canvas.width = attempt.size;
      canvas.height = attempt.size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser tidak mendukung pemrosesan foto.');
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, attempt.size, attempt.size);
      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, attempt.size, attempt.size);

      const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      if (dataUrl.length <= 38000 && isValidAvatarDataUrl(dataUrl)) {
        return dataUrl;
      }
    }

    throw new Error('Foto tidak dapat dikompresi ke ukuran profil yang diizinkan.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
