/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
final class PikaLanguage {
 private PikaLanguage(){}
 static boolean english(){return !"zh".equalsIgnoreCase(java.util.Locale.getDefault().getLanguage());}
 static String pick(String chinese,String english){return english()?english:chinese;}
}
