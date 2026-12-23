import assert from 'node:assert/strict';
import test from 'node:test';
import { publicUrl } from '../src/utils/publicUrl.ts';
import { AccountRequestError, isStaticWebModeError } from '../src/game/features/playerAccounts.ts';
import { formatAppVersion } from '../src/game/features/appUpdates.ts';
import { translateAuthError } from '../src/game/features/supabaseAccount.ts';

test('translateAuthError distinguishes Supabase email rate limit from generic request rate limit', () => {
  const emailLimit = translateAuthError('email rate limit exceeded', 'over_email_send_rate_limit');
  assert.match(emailLimit, /email xác nhận/i);
  assert.match(emailLimit, /Confirm email/i);
  assert.doesNotMatch(emailLimit, /Thao tác quá nhanh/i);

  const reqLimit = translateAuthError('rate limit exceeded', 'over_request_rate_limit');
  assert.match(reqLimit, /1 phút/i);

  const badCreds = translateAuthError('Invalid login credentials', 'invalid_credentials');
  assert.match(badCreds, /Email hoặc mật khẩu không đúng/i);
});

test('formatAppVersion renders concise version and commit label', () => {
  assert.equal(formatAppVersion('0.1.0', '54ad496ef1'), 'v0.1.0 · 54ad496');
  assert.equal(formatAppVersion('v1.2.0', 'abc1234'), 'v1.2.0 · abc1234');
  assert.equal(formatAppVersion('0.1.0', 'dev'), 'v0.1.0');
  assert.equal(formatAppVersion('0.1.0', ''), 'v0.1.0');
});

test('publicUrl normalizes leading slashes with default root base', () => {
  assert.equal(publicUrl('audio/bgm/tracks.json'), '/audio/bgm/tracks.json');
  assert.equal(publicUrl('/audio/bgm/tracks.json'), '/audio/bgm/tracks.json');
  assert.equal(publicUrl('///assets/pvp-portraits/ronin.png'), '/assets/pvp-portraits/ronin.png');
});

test('isStaticWebModeError matches static hosting missing-backend errors only', () => {
  assert.equal(isStaticWebModeError(new AccountRequestError(404, 'Not Found')), true);
  assert.equal(isStaticWebModeError(new AccountRequestError(405, 'Method Not Allowed')), true);
  assert.equal(isStaticWebModeError(new AccountRequestError(200, 'Máy chủ này chưa có dịch vụ tài khoản.')), true);
  assert.equal(isStaticWebModeError(new AccountRequestError(401, 'Tên đăng nhập hoặc mật khẩu không đúng.')), false);
  assert.equal(isStaticWebModeError(new AccountRequestError(500, 'Máy chủ chưa thể đọc hoặc lưu hồ sơ.')), false);
  assert.equal(isStaticWebModeError(new TypeError('Failed to fetch')), false);
});
