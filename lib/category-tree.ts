import type { CategoryItem, CategoryTreeNode } from "@/types/store";

function sortNodes(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  // Sort Z → A by name
  nodes.sort((a, b) => b.name.localeCompare(a.name, "vi"));
  for (const node of nodes) {
    if (node.children.length > 0) {
      sortNodes(node.children);
    }
  }
  return nodes;
}

export function buildCategoryTree(categories: CategoryItem[]): CategoryTreeNode[] {
  const nodeMap = new Map<number, CategoryTreeNode>();

  for (const cat of categories) {
    nodeMap.set(cat.id, {
      ...cat,
      name: cat.name.trim(),
      children: [],
      depth: 0,
    });
  }

  const roots: CategoryTreeNode[] = [];

  for (const node of nodeMap.values()) {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const assignDepth = (nodes: CategoryTreeNode[], depth: number) => {
    for (const n of nodes) {
      n.depth = depth;
      assignDepth(n.children, depth + 1);
    }
  };

  assignDepth(roots, 0);
  return sortNodes(roots);
}

/**
 * Maps every categoryId to a Set containing itself plus all nested descendant IDs.
 * Required because product records only store leaf/child category IDs.
 */
export function buildDescendantMap(
  categories: CategoryItem[]
): Map<number, Set<number>> {
  const childrenByParent = new Map<number, number[]>();

  for (const cat of categories) {
    if (cat.parentId !== undefined) {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat.id);
      childrenByParent.set(cat.parentId, list);
    }
  }

  const descendantMap = new Map<number, Set<number>>();

  const collect = (id: number): Set<number> => {
    const cached = descendantMap.get(id);
    if (cached) return cached;

    const result = new Set<number>([id]);
    const children = childrenByParent.get(id) ?? [];
    for (const childId of children) {
      for (const descId of collect(childId)) {
        result.add(descId);
      }
    }
    descendantMap.set(id, result);
    return result;
  };

  for (const cat of categories) {
    collect(cat.id);
  }

  return descendantMap;
}
