export type ProfileAvatarId =
  | 'pria'
  | 'wanita'
  | 'wanita_elegan'
  | 'maskot_ranger'
  | 'kaito'
  | 'soraya_ai'
  | 'vip_hijab'
  | 'orangtua_ayah'
  | 'orangtua_ibu'
  | 'anak_laki'
  | 'anak_perempuan'
  | 'developer_chelsea';

export type ProfileAvatarGroup = 'Pria' | 'Wanita' | 'Orang Tua' | 'Anak-anak' | 'Maskot';

export interface ProfileAvatarOption {
  id: ProfileAvatarId;
  label: string;
  group: ProfileAvatarGroup;
  src: string;
  isProExclusive?: boolean;
  isSpecialExclusive?: boolean;
  allowedEmails?: readonly string[];
  isDeveloperExclusive?: boolean;
  isLocked?: boolean;
}

export const DEFAULT_AVATAR_ID: ProfileAvatarId = 'pria';

export const MAX_AVATAR_DATA_URL_LENGTH = 45000;

export function isValidAvatarDataUrl(val: unknown): val is string {
  return (
    typeof val === 'string' &&
    val.length <= MAX_AVATAR_DATA_URL_LENGTH &&
    (val === '' || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val))
  );
}

export interface ResolvedProfileAvatar {
  id: ProfileAvatarId;
  label: string;
  src: string;
  isCustom: boolean;
  isProExclusive: boolean;
  isSpecialExclusive: boolean;
  isDeveloperExclusive: boolean;
}

export function canAccessAvatarOption(
  option: ProfileAvatarOption,
  params: {
    isSuperuser?: boolean;
    isPro?: boolean;
    userEmail?: string;
  }
): boolean {
  const { isSuperuser, isPro, userEmail } = params;
  const normalizedEmail = (userEmail || '').trim().toLowerCase();

  if (option.isDeveloperExclusive) {
    return Boolean(isSuperuser);
  }
  if (option.isSpecialExclusive || (option.allowedEmails && option.allowedEmails.length > 0)) {
    if (isSuperuser) return true;
    return Boolean(
      normalizedEmail &&
        option.allowedEmails?.some((email) => email.trim().toLowerCase() === normalizedEmail)
    );
  }
  if (option.isProExclusive) {
    return Boolean(isPro || isSuperuser);
  }
  return true;
}

function isPublicAvatarOption(option: ProfileAvatarOption): boolean {
  return (
    !option.isDeveloperExclusive &&
    !option.isProExclusive &&
    !option.isSpecialExclusive &&
    !(option.allowedEmails && option.allowedEmails.length > 0)
  );
}

export function getSelectableAvatars(params: {
  isSuperuser?: boolean;
  isPro?: boolean;
  userEmail?: string;
  regularAvatars: readonly ProfileAvatarOption[];
  developerAvatar: ProfileAvatarOption;
}): ProfileAvatarOption[] {
  const { isSuperuser, isPro, userEmail, regularAvatars, developerAvatar } = params;
  const mappedRegular = regularAvatars
    .filter((item) => {
      const isSpecialOnly =
        Boolean(item.isSpecialExclusive) || Boolean(item.allowedEmails && item.allowedEmails.length > 0);
      if (isSpecialOnly) {
        return canAccessAvatarOption(item, { isSuperuser, isPro, userEmail });
      }
      return true;
    })
    .map((item) => ({
      ...item,
      isLocked: !canAccessAvatarOption(item, { isSuperuser, isPro, userEmail }),
    }));
  const devOption = {
    ...developerAvatar,
    isLocked: !canAccessAvatarOption(developerAvatar, { isSuperuser, isPro, userEmail }),
  };
  return [...mappedRegular, devOption];
}

export function resolveAvatarSelection(params: {
  avatarId?: string;
  avatarDataUrl?: string;
  isSuperuser?: boolean;
  isPro?: boolean;
  userEmail?: string;
  regularAvatars: readonly ProfileAvatarOption[];
  developerAvatar: ProfileAvatarOption;
}): ResolvedProfileAvatar {
  const { avatarId, avatarDataUrl, isSuperuser, isPro, userEmail, regularAvatars, developerAvatar } =
    params;

  const publicFallback =
    regularAvatars.find((item) => item.id === DEFAULT_AVATAR_ID && isPublicAvatarOption(item)) ??
    regularAvatars.find((item) => isPublicAvatarOption(item)) ??
    regularAvatars[0];

  if (avatarDataUrl && isValidAvatarDataUrl(avatarDataUrl)) {
    return {
      id: publicFallback.id,
      label: 'Foto profil pengguna',
      src: avatarDataUrl,
      isCustom: true,
      isProExclusive: false,
      isSpecialExclusive: false,
      isDeveloperExclusive: false,
    };
  }

  if (avatarId === developerAvatar.id) {
    if (canAccessAvatarOption(developerAvatar, { isSuperuser, isPro, userEmail })) {
      return {
        id: developerAvatar.id,
        label: developerAvatar.label,
        src: developerAvatar.src,
        isCustom: false,
        isProExclusive: false,
        isSpecialExclusive: false,
        isDeveloperExclusive: true,
      };
    }
    return {
      id: publicFallback.id,
      label: publicFallback.label,
      src: publicFallback.src,
      isCustom: false,
      isProExclusive: false,
      isSpecialExclusive: false,
      isDeveloperExclusive: false,
    };
  }

  if (isSuperuser && (!avatarId || avatarId === 'pria' || avatarId === 'developer')) {
    return {
      id: developerAvatar.id,
      label: developerAvatar.label,
      src: developerAvatar.src,
      isCustom: false,
      isProExclusive: false,
      isSpecialExclusive: false,
      isDeveloperExclusive: true,
    };
  }

  const matched = regularAvatars.find((item) => item.id === avatarId);
  if (matched && canAccessAvatarOption(matched, { isSuperuser, isPro, userEmail })) {
    return {
      id: matched.id,
      label: matched.label,
      src: matched.src,
      isCustom: false,
      isProExclusive: Boolean(matched.isProExclusive),
      isSpecialExclusive: Boolean(matched.isSpecialExclusive),
      isDeveloperExclusive: false,
    };
  }

  return {
    id: publicFallback.id,
    label: publicFallback.label,
    src: publicFallback.src,
    isCustom: false,
    isProExclusive: false,
    isSpecialExclusive: false,
    isDeveloperExclusive: false,
  };
}
