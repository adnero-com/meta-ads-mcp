/**
 * `GET /act_<id>/adsets` and `/ads` ignore a plain `campaign_id` / `adset_id` query parameter and return the whole
 * account, so a "list the ad sets of campaign X" answered with other campaigns' ad sets. The edge filters by
 * `filtering`, with the field names `campaign.id` and `adset.id`.
 */
export type ParentFilter = { readonly campaign_id?: string | undefined; readonly adset_id?: string | undefined };

/** The `filtering` query value for the parents asked for; undefined when none is. */
export function parentFiltering(f: ParentFilter): string | undefined {
  const clauses = [
    ...(f.campaign_id ? [{ field: "campaign.id", operator: "IN", value: [f.campaign_id] }] : []),
    ...(f.adset_id ? [{ field: "adset.id", operator: "IN", value: [f.adset_id] }] : []),
  ];
  return clauses.length === 0 ? undefined : JSON.stringify(clauses);
}

/**
 * Where a list is read from. With an account named, the account's edge filtered by the parents. With no account but a
 * parent named, the parent's own edge (`/<adset_id>/ads`, `/<campaign_id>/adsets`): the parent decides the account, so
 * a multi-tenant deployment (no META_AD_ACCOUNT_ID) does not need one, and no default account is ever read. With
 * neither, the configured account.
 */
export function listSource(
  accountPath: (account?: string) => string,
  edge: "adsets" | "ads",
  account_id: string | undefined,
  parents: ParentFilter,
): { path: string; filtering?: string } {
  const parent = parents.adset_id || parents.campaign_id;
  if (!account_id && parent) {
    const narrower = parents.adset_id ? parentFiltering({ campaign_id: parents.campaign_id }) : undefined;
    return { path: `/${parent}/${edge}`, ...(narrower ? { filtering: narrower } : {}) };
  }
  const filtering = parentFiltering(parents);
  return { path: `${accountPath(account_id)}/${edge}`, ...(filtering ? { filtering } : {}) };
}
