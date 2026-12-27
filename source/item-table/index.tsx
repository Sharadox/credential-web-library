"use client";
import { useMemo, useState } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { Button } from "@sharadox/interface-web-library/button";
import { ButtonGroup } from "@sharadox/interface-web-library/button-group";
import { DataTable } from "@sharadox/interface-web-library/data-table";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { CREDENTIAL_WORDS, say } from "@sharadox/credential-web-library/credential-words";
import { searchItems } from "@sharadox/credential-web-library/item-search";
import { ITEM_KIND_ICON, itemSummary } from "@sharadox/credential-web-library/item-kind";
import styles from "./index.module.scss";
import type { StoredItem } from "@sharadox/credential-web-library/credential-store/type";
import type { Words } from "@sharadox/credential-web-library/credential-words/type";
import type { ItemTableProperties } from "@sharadox/credential-web-library/item-table/type";
import type { DataTableColumn } from "@sharadox/interface-web-library/data-table/type";

/**
 * The items of a vault (or of all), as a table: each one's kind, name, a line about it (never a secret), whether it is
 * a favorite and, for All Items, its vault. The search above filters as it is typed (`searchItems`: every word, in
 * the name, note, usernames, emails and addresses). Empty, it offers Add Item and Import; while the items are on their
 * way, skeleton rows show.
 *
 * @example
 * <ItemTable locale="en" items={items} vaults={vaults} itemHref={(item) => `/en/item/${item.id}`}
 *   onItemAdd={() => setAdding(true)} onImport={() => router.push("/en/import")} />
 */
export function ItemTable({
  locale,
  items,
  vaults,
  onItemSelect,
  itemHref,
  onItemAdd,
  onImport,
  trash = false,
}: ItemTableProperties) {
  const words = CREDENTIAL_WORDS.table;
  const text = (phrase: Words) => say(phrase, locale);
  const [query, setQuery] = useState("");
  const shown = useMemo(
    () =>
      items === undefined
        ? undefined
        : searchItems(
            items.filter((entry) => entry.deleted === trash),
            query,
            (entry) => entry.item,
          ),
    [items, query, trash],
  );
  const vaultNames = new Map(vaults?.map((vault) => [vault.id, vault.name]));
  const columns: DataTableColumn<StoredItem>[] = [
    {
      key: "kind",
      label: text(words.kind),
      width: "64px",
      align: "center",
      cell: ({ item }) => <Icon name={ITEM_KIND_ICON[item.kind]} label={text(CREDENTIAL_WORDS.kind[item.kind])} />,
    },
    {
      key: "name",
      label: text(words.name),
      wrap: true,
      sortable: true,
      compare: (first, second) => first.item.name.localeCompare(second.item.name, locale),
      cell: ({ item }) => <span className={styles.name}>{item.name}</span>,
    },
    {
      key: "summary",
      label: text(words.summary),
      wrap: true,
      cell: ({ item }) => <span className={styles.summary}>{itemSummary(item, locale)}</span>,
    },
    {
      key: "favorite",
      label: text(words.favorite),
      align: "center",
      cell: ({ item }) => (item.favorite ? <StatusBadge tone="accent">{text(words.favorite)}</StatusBadge> : null),
    },
    ...(vaults
      ? [{ key: "vault", label: text(words.vault), cell: (entry: StoredItem) => vaultNames.get(entry.vaultId) ?? "" }]
      : []),
  ];
  const actions =
    onItemAdd || onImport ? (
      <ButtonGroup>
        {onItemAdd && (
          <Button type="button" look="primary" icon="plus" onClick={onItemAdd}>
            {text(words.addItem)}
          </Button>
        )}
        {onImport && (
          <Button type="button" look="secondary" icon="upload" onClick={onImport}>
            {text(words.import)}
          </Button>
        )}
      </ButtonGroup>
    ) : undefined;
  return (
    <div className={styles.table}>
      <TextField
        type="search"
        label={text(words.search)}
        hint={text(words.searchHint)}
        prefix={<Icon name="search" />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <DataTable
        caption={text(words.caption)}
        columns={columns}
        rows={shown}
        identify={(entry) => entry.id}
        primary="name"
        onRowSelect={itemHref ? undefined : onItemSelect}
        rowHref={itemHref}
        words={{
          actions: text(CREDENTIAL_WORDS.common.actions),
          loading: text(words.loading),
          sortBy: text(CREDENTIAL_WORDS.common.sortBy),
          ascending: text(CREDENTIAL_WORDS.common.ascending),
          descending: text(CREDENTIAL_WORDS.common.descending),
        }}
        empty={
          query.trim() ? (
            <EmptyState
              icon="search"
              title={text(words.noMatch)}
              description={text(words.noMatchDescription)}
              compact
            />
          ) : (
            <EmptyState
              icon="lock"
              title={text(words.empty)}
              description={text(words.emptyDescription)}
              action={actions}
              compact
            />
          )
        }
      />
    </div>
  );
}
