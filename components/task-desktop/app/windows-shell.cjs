/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const desktop = 'com.pikatodo.desktop';
const sandbox = 'com.pikatodo.sandbox';

function repairPin(shell, roaming, exe, production) {
  if (!production || process.platform !== 'win32') return false;
  const link = path.join(roaming, 'Microsoft', 'Internet Explorer', 'Quick Launch',
    'User Pinned', 'TaskBar', 'Pika To-Do.lnk');
  try {
    if (!fs.lstatSync(link).isFile()) return false;
    const prior = shell.readShortcutLink(link);
    if (prior.target.toLowerCase() !== exe.toLowerCase() || prior.args ||
        prior.appUserModelId !== sandbox) return false;
    // Update the existing item only. Never pin, unpin or change its launch command.
    return shell.writeShortcutLink(link, 'update', {appUserModelId: desktop}) &&
      shell.readShortcutLink(link).appUserModelId === desktop;
  } catch {
    // A missing, locked or unreadable user shortcut must not block startup.
    return false;
  }
}
module.exports = {desktop, sandbox, repairPin};
