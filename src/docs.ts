import { getCollection, type CollectionEntry } from "astro:content";

export type Doc = CollectionEntry<"docs">;

export interface NavNode {
  title: string;
  href: string;
  order: number;
  children: NavNode[];
}

// Entry ids look like "install/containers/docker" or "install/containers/index".
export function docPath(doc: Doc): string {
  return doc.id.replace(/(^|\/)index$/, "");
}

export function docUrl(doc: Doc): string {
  const path = docPath(doc);
  return path ? `/${path}/` : "/";
}

export async function allDocs(): Promise<Doc[]> {
  return getCollection("docs");
}

// Builds the navigation tree of one top level section (e.g. "install"). A
// directory is represented by its index.md, files are leaves.
export function buildTree(docs: Doc[], section: string): NavNode | undefined {
  const nodes = new Map<string, NavNode>();

  const scoped = docs
    .filter(
      (doc) =>
        docPath(doc) === section || docPath(doc).startsWith(`${section}/`),
    )
    .sort((a, b) => docPath(a).length - docPath(b).length);

  let root: NavNode | undefined;

  for (const doc of scoped) {
    const path = docPath(doc);
    const node: NavNode = {
      title: doc.data.title,
      href: docUrl(doc),
      order: doc.data.order,
      children: [],
    };

    nodes.set(path, node);

    if (path === section) {
      root = node;
      continue;
    }

    const parent = nodes.get(path.split("/").slice(0, -1).join("/"));
    parent?.children.push(node);
  }

  const sort = (node: NavNode) => {
    node.children.sort(
      (a, b) => a.order - b.order || a.title.localeCompare(b.title),
    );
    node.children.forEach(sort);
  };

  if (root) sort(root);
  return root;
}
