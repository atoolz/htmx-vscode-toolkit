import * as vscode from 'vscode';
import { HtmxVersion, HtmxDataSet, getDataSet, normalizeVersion } from '../data/version';

export const CONFIG_SECTION = 'htmxIntelliSense';

/**
 * Returns the HTMX major version configured for the given document's scope.
 */
export function getHtmxVersion(scope?: vscode.ConfigurationScope): HtmxVersion {
  const config = vscode.workspace.getConfiguration(CONFIG_SECTION, scope);
  return normalizeVersion(config.get<string>('htmxVersion'));
}

/**
 * Returns the data set for the version configured for the given document.
 */
export function getActiveDataSet(document?: vscode.TextDocument): HtmxDataSet {
  return getDataSet(getHtmxVersion(document?.uri));
}
