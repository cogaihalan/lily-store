"use client";

import { ChevronRight, Minus, Plus } from "lucide-react";
import { usePLPStore } from "@/stores/use-plp-store";
import type { CategoryTreeNode } from "@/types/store";

interface CategoryAccordionProps {
  nodes: CategoryTreeNode[];
}

function countSelectedInSubtree(
  node: CategoryTreeNode,
  selectedIds: number[]
): number {
  let count = selectedIds.includes(node.id) ? 1 : 0;
  for (const child of node.children) {
    count += countSelectedInSubtree(child, selectedIds);
  }
  return count;
}

function CategoryNodeItem({ node }: { node: CategoryTreeNode }) {
  const draftCategories = usePLPStore((s) => s.draftCategories);
  const expandedCategoryIds = usePLPStore((s) => s.expandedCategoryIds);
  const toggleDraftCategory = usePLPStore((s) => s.toggleDraftCategory);
  const toggleCategoryExpand = usePLPStore((s) => s.toggleCategoryExpand);

  const isChecked = draftCategories.includes(node.id);
  const hasChildren = node.children.length > 0;
  const isExpanded = expandedCategoryIds.includes(node.id);

  if (node.depth === 0) {
    const selectedCount = countSelectedInSubtree(node, draftCategories);

    return (
      <div className="border-b border-pink-border/80 py-3">
        <button
          type="button"
          onClick={() => toggleCategoryExpand(node.id)}
          aria-expanded={isExpanded}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="font-display text-sm font-bold text-pink-text transition-colors hover:text-pink-primary">
            {node.name}
            {selectedCount > 0 && (
              <span className="ml-1.5 rounded-full bg-pink-primary px-1.5 py-0.5 text-[10px] text-white">
                {selectedCount}
              </span>
            )}
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-pink-primary transition-colors hover:bg-pink-soft">
            {isExpanded ? (
              <Minus className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </span>
        </button>

        <div
          aria-hidden={!isExpanded}
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
            isExpanded
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-2.5 space-y-1.5 pl-1">
              <label className="flex cursor-pointer items-center gap-2 py-0.5 text-xs text-foreground/85 hover:text-pink-primary">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleDraftCategory(node.id)}
                  tabIndex={isExpanded ? 0 : -1}
                  className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-pink-border accent-pink-primary"
                />
                <span
                  className={
                    isChecked
                      ? "font-semibold text-pink-primary"
                      : "font-medium text-pink-text"
                  }
                >
                  Tất cả {node.name}
                </span>
              </label>

              {node.children.map((child) => (
                <CategoryNodeItem key={child.id} node={child} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-1.5 py-0.5">
        <label className="flex flex-1 cursor-pointer items-center gap-2 text-xs text-foreground/85 hover:text-pink-primary">
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => toggleDraftCategory(node.id)}
            className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-pink-border accent-pink-primary"
          />
          <span className={isChecked ? "font-semibold text-pink-primary" : ""}>
            {node.name}
          </span>
        </label>

        {hasChildren && (
          <button
            type="button"
            onClick={() => toggleCategoryExpand(node.id)}
            aria-expanded={isExpanded}
            className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-pink-text/70 transition-colors hover:bg-pink-soft hover:text-pink-primary"
            aria-label={
              isExpanded ? `Thu gọn ${node.name}` : `Mở rộng ${node.name}`
            }
          >
            <ChevronRight
              className={`h-3.5 w-3.5 transition-transform duration-200 ease-out ${
                isExpanded ? "rotate-90" : ""
              }`}
            />
          </button>
        )}
      </div>

      {hasChildren && (
        <div
          aria-hidden={!isExpanded}
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
            isExpanded
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mt-1 ml-3.5 space-y-1 border-l border-pink-border/70 pl-2.5">
              {node.children.map((child) => (
                <CategoryNodeItem key={child.id} node={child} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CategoryAccordion({ nodes }: CategoryAccordionProps) {
  return (
    <div>
      {nodes.map((root) => (
        <CategoryNodeItem key={root.id} node={root} />
      ))}
    </div>
  );
}
