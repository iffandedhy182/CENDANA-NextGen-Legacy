import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasGoogleAuthProvider,
  hasPasswordAuthProvider,
  isAccountVerifiedForApp,
  isFounderLoginIdentifier,
  isPermissionDeniedError,
  mapGoogleAuthError,
  mapPasswordUpdateError,
  mapProfileSaveError,
  resolveLoginIdentifierToEmail,
  validatePasswordSetupInput,
} from './authHelpers';

test('isAccountVerifiedForApp requires verified email for signed-in users', () => {
  const unverifiedPasswordUser = {
    uid: 'pw-uid-1',
    email: 'user@example.com',
    emailVerified: false,
    providerData: [{ providerId: 'password', email: 'user@example.com' }],
  };
  const verifiedGoogleUser = {
    uid: 'google-uid-1',
    email: 'user@gmail.com',
    emailVerified: true,
    providerData: [{ providerId: 'google.com', email: 'user@gmail.com' }],
  };

  assert.equal(isAccountVerifiedForApp(unverifiedPasswordUser), false);
  assert.equal(isAccountVerifiedForApp(verifiedGoogleUser), true);
  assert.equal(isAccountVerifiedForApp(null), false);
  assert.equal(hasPasswordAuthProvider(unverifiedPasswordUser), true);
  assert.equal(hasPasswordAuthProvider(verifiedGoogleUser), false);
  assert.equal(hasGoogleAuthProvider(verifiedGoogleUser), true);
});

test('mapGoogleAuthError includes current hostname for unauthorized-domain and error code fallback', () => {
  const domainMsg = mapGoogleAuthError(
    { code: 'auth/unauthorized-domain' },
    'kasbon-app.run.app'
  );
  assert.match(domainMsg, /kasbon-app\.run\.app/);
  assert.match(domainMsg, /Authorized domains/i);

  assert.match(
    mapGoogleAuthError({ code: 'auth/popup-blocked' }),
    /diblokir/i
  );
  assert.match(
    mapGoogleAuthError({ code: 'auth/operation-not-allowed' }),
    /Firebase Console/i
  );
  assert.match(
    mapGoogleAuthError({ code: 'auth/internal-error' }),
    /\[auth\/internal-error\]/
  );
});

test('validatePasswordSetupInput validates new password and confirmation without requiring old password', () => {
  // Blank inputs -> skip password update cleanly
  assert.deepEqual(
    validatePasswordSetupInput({
      newPassword: '',
      confirmPassword: '',
    }),
    { shouldUpdatePassword: false, error: null }
  );

  // Setting or updating password -> only newPassword & matching confirmPassword required
  assert.deepEqual(
    validatePasswordSetupInput({
      newPassword: 'secret123',
      confirmPassword: 'secret123',
    }),
    { shouldUpdatePassword: true, error: null }
  );

  // Too short
  const tooShort = validatePasswordSetupInput({
    newPassword: '12345',
    confirmPassword: '12345',
  });
  assert.equal(tooShort.shouldUpdatePassword, false);
  assert.match(tooShort.error ?? '', /minimal 6|minimal terdiri dari 6/i);

  // Mismatched confirmation
  const mismatch = validatePasswordSetupInput({
    newPassword: 'secret123',
    confirmPassword: 'secret456',
  });
  assert.equal(mismatch.shouldUpdatePassword, false);
  assert.match(mismatch.error ?? '', /tidak cocok/i);
});

test('resolveLoginIdentifierToEmail resolves both email and locally remembered usernames', () => {
  const hints = {
    'kai studio': 'kstudioproject182@gmail.com',
    kaistudio: 'kstudioproject182@gmail.com',
  };

  assert.deepEqual(resolveLoginIdentifierToEmail('KStudioProject182@gmail.com', hints), {
    email: 'kstudioproject182@gmail.com',
    error: null,
  });
  assert.deepEqual(resolveLoginIdentifierToEmail('Kai Studio', hints), {
    email: 'kstudioproject182@gmail.com',
    error: null,
  });
  assert.deepEqual(resolveLoginIdentifierToEmail('kaistudio', hints), {
    email: 'kstudioproject182@gmail.com',
    error: null,
  });

  assert.deepEqual(resolveLoginIdentifierToEmail('founder', {}), {
    email: 'kstudioproject182@gmail.com',
    error: null,
  });
  assert.deepEqual(resolveLoginIdentifierToEmail('  Founder ', {}), {
    email: 'kstudioproject182@gmail.com',
    error: null,
  });
  assert.deepEqual(resolveLoginIdentifierToEmail('developer', {}), {
    email: 'kstudioproject182@gmail.com',
    error: null,
  });
  assert.equal(isFounderLoginIdentifier('founder'), true);
  assert.equal(isFounderLoginIdentifier('kstudioproject182@gmail.com'), true);
  assert.equal(isFounderLoginIdentifier('founder@kstudioproject.com'), false);
  assert.equal(isFounderLoginIdentifier('userbiasa'), false);

  const unknown = resolveLoginIdentifierToEmail('unknownuser', hints);
  assert.equal(unknown.email, null);
  assert.match(unknown.error ?? '', /alamat email/i);

  assert.match(
    mapPasswordUpdateError({ code: 'auth/operation-not-allowed' }),
    /Email\/Password/i
  );
  assert.match(
    mapPasswordUpdateError({ code: 'auth/user-mismatch' }),
    /tidak cocok/i
  );
  assert.match(
    mapPasswordUpdateError({ code: 'auth/popup-blocked' }),
    /diblokir/i
  );
});

test('mapProfileSaveError converts raw Firestore permission JSON into clean user-friendly text', () => {
  const rawFirestoreErr = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      authInfo: { userId: 'uid123', email: 'test@gmail.com' },
      operationType: 'update',
      path: 'users/uid123',
    })
  );
  assert.equal(isPermissionDeniedError(rawFirestoreErr), true);
  const mapped = mapProfileSaveError(rawFirestoreErr);
  assert.equal(mapped.includes('authInfo'), false);
  assert.equal(mapped.startsWith('{'), false);
  assert.match(mapped, /Sesi akun/i);

  const genericJsonErr = new Error('{"error":"Unknown backend error"}');
  assert.equal(mapProfileSaveError(genericJsonErr).startsWith('{'), false);
});


