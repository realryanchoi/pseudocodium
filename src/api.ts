/**
 * The API other extensions get from Pseudocodium's `activate()`. It lets a
 * dialect that needs its own flowchart parser live in a separate extension:
 *
 *   const pseudocodium = vscode.extensions.getExtension('realryanchoi.pseudocodium');
 *   const api = await pseudocodium.activate();
 *   context.subscriptions.push(
 *       api.registerParser('mydialect', parse),
 *       api.registerStandard({ name: 'mydialect', ... }),
 *   );
 *
 * Dialects that only need keywords don't need this; a standard JSON file does.
 */

import type { Disposable } from 'vscode';
import type { Standard } from './standard/Standard';
import type { DocumentParser } from './standard/parsers';

export interface PseudocodiumApi {
    /** Add a flowchart parser that standards can name in `flowchart.parser`. */
    registerParser(name: string, parse: DocumentParser): Disposable;
    /** Add a standard, selectable by `@<name>`. A user's file of the same name wins. */
    registerStandard(standard: Standard): Disposable;
}
