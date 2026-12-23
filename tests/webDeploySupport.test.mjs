import assert from 'node:assert/strict';
import test from 'node:test';
import { publicUrl } from '../src/utils/publicUrl.ts';
import { AccountRequestError, isStaticWebModeError } from '../src/game/features/playerAccounts.ts';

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
