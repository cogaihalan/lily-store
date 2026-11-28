import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { eq, inArray, sql } from "drizzle-orm";
import { db, pgClient } from "./index";
import { occasions, outfitItems, outfits, products } from "./schema";
import type { HomeCategoryItem } from "@/types/store";

type ProductRow = typeof products.$inferSelect;

type Kind =
  | "dress"
  | "top"
  | "bottom"
  | "outer"
  | "swim"
  | "shoes"
  | "jewelry"
  | "hat"
  | "other"
  | "skip";

const NEUTRAL_COLORS = new Set([
  158, 157, 364, 265, 308, 245, 421, 419, 422, 431,
]);

const COLOR_FAMILY: Record<number, string> = {
  152: "pink",
  147: "pink",
  365: "red",
  366: "red",
  156: "blue",
  307: "blue",
  328: "blue",
  367: "green",
  154: "purple",
  148: "yellow",
  150: "orange",
  320: "brown",
  420: "multi",
};

const STYLE_NAMES: Record<number, string> = {
  117: "Cá tính",
  161: "Casual",
  288: "Công chúa / Nàng thơ",
  163: "Gợi cảm",
  120: "Năng động",
  122: "Thanh lịch",
  293: "Truyền thống",
  289: "Tiểu thư",
  384: "Vintage",
};

interface SlotSpec {
  kind: Kind;
  tagged?: number[];
  prefer?: RegExp;
  strictPrefer?: boolean;
  whenPrimary?: Kind[];
}

interface OccasionSpec {
  slug: string;
  name: string;
  description: string;
  icon: string;
  homeCategoryId: number;
  sortOrder: number;
  primaryKinds: Kind[];
  primaryTags: number[];
  slots: SlotSpec[];
  season?: string;
  target: number;
  tips: string[];
}

const EARRINGS: SlotSpec = { kind: "jewelry", prefer: /bông tai|khuyên/i };
const NECKLACE: SlotSpec = {
  kind: "jewelry",
  prefer: /dây chuyền|vòng cổ|choker/i,
};

const OCCASIONS: OccasionSpec[] = [
  {
    slug: "du-tiec",
    name: "Dự tiệc",
    description:
      "Đầm sang trọng, nữ tính cho tiệc cưới, sinh nhật và những buổi tiệc nhẹ.",
    icon: "sparkles",
    homeCategoryId: 13,
    sortOrder: 1,
    primaryKinds: ["dress"],
    primaryTags: [287, 381],
    slots: [{ kind: "shoes", tagged: [287, 381, 385] }, EARRINGS, NECKLACE],
    target: 6,
    tips: [
      "Chọn giày cao gót tông đen, nude hoặc ánh kim để dễ phối và tôn dáng.",
      "Tóc búi thấp hoặc uốn lọn nhẹ sẽ làm nổi bật phom váy và phần cổ.",
      "Trang điểm tông hồng đào hoặc cam nude, môi lì cho vẻ ngoài sang và nhẹ nhàng.",
      "Mang một chiếc clutch nhỏ cùng tông với trang sức để tổng thể gọn gàng.",
      "Nếu váy đã nhiều chi tiết, chỉ cần một món trang sức điểm nhấn.",
    ],
  },
  {
    slug: "da-hoi",
    name: "Dạ hội & Sự kiện",
    description:
      "Thiết kế nổi bật, tôn dáng cho tiệc tối, thảm đỏ và các sự kiện quan trọng.",
    icon: "crown",
    homeCategoryId: 14,
    sortOrder: 2,
    primaryKinds: ["dress"],
    primaryTags: [385, 388],
    slots: [{ kind: "shoes", tagged: [385, 388, 287] }, EARRINGS, NECKLACE],
    target: 6,
    tips: [
      "Với váy dạ hội nhiều chi tiết, chọn giày đơn giản (đen, bạc hoặc ánh kim).",
      "Tóc búi cao hoặc vén gọn một bên để lộ bông tai và đường cổ.",
      "Trang điểm mắt nhũ nhẹ, môi đỏ hoặc hồng đất để hợp ánh đèn sự kiện.",
      "Ưu tiên một món trang sức bản to, tránh đeo quá nhiều cùng lúc.",
    ],
  },
  {
    slug: "cong-so",
    name: "Công sở",
    description:
      "Set vest, blazer và quần tây thanh lịch cho ngày làm việc và gặp đối tác.",
    icon: "briefcase",
    homeCategoryId: 12,
    sortOrder: 3,
    primaryKinds: ["outer"],
    primaryTags: [301, 400],
    slots: [
      { kind: "bottom", tagged: [301, 400] },
      { kind: "top", prefer: /sơ mi|áo kiểu|áo thun|cổ/i, strictPrefer: true },
      { kind: "shoes", prefer: /bệt|loafer|cao gót|mũi nhọn/i },
      EARRINGS,
    ],
    target: 5,
    tips: [
      "Chọn áo bên trong tông trơn (trắng, kem, nude) để blazer là điểm nhấn.",
      "Giày mũi nhọn hoặc loafer giúp tổng thể chỉn chu mà vẫn dễ đi cả ngày.",
      "Trang sức nhỏ gọn như bông tai nhỏ hoặc dây mảnh để giữ vẻ chuyên nghiệp.",
      "Tóc buộc gọn hoặc thả thẳng, trang điểm nhẹ tông trung tính.",
    ],
  },
  {
    slug: "dao-pho-ca-phe",
    name: "Dạo phố - Cà phê",
    description:
      "Đầm nhẹ nhàng, trẻ trung cho buổi hẹn cuối tuần, dạo phố và chụp ảnh check-in.",
    icon: "coffee",
    homeCategoryId: 29,
    sortOrder: 4,
    primaryKinds: ["dress"],
    primaryTags: [399, 277],
    slots: [{ kind: "shoes", prefer: /bệt|sandal|boots|loafer|búp bê/i }, EARRINGS],
    target: 6,
    tips: [
      "Giày bệt, sandal hoặc boots thấp giúp bạn thoải mái đi bộ cả buổi.",
      "Tóc buông xoã uốn nhẹ hoặc tết nửa đầu cho vẻ ngoài dịu dàng.",
      "Trang điểm trong veo, má hồng nhẹ và son tint là đủ nổi bật.",
      "Thêm một chiếc túi đeo chéo nhỏ để gọn gàng khi di chuyển.",
    ],
  },
  {
    slug: "du-lich",
    name: "Du lịch & Biển",
    description:
      "Đồ bơi, set bộ và trang phục thoáng mát cho chuyến đi biển, nghỉ dưỡng.",
    icon: "plane",
    homeCategoryId: 18,
    sortOrder: 5,
    primaryKinds: ["swim", "dress", "top"],
    primaryTags: [402, 404, 401],
    slots: [
      { kind: "hat", prefer: /cói|rộng vành|bucket|vành/i, strictPrefer: true },
      { kind: "shoes", prefer: /sandal|dép|bệt/i, strictPrefer: true },
      EARRINGS,
    ],
    target: 6,
    tips: [
      "Mang thêm khăn hoặc áo choàng mỏng để che nắng khi ra khỏi bãi biển.",
      "Tóc tết hoặc buộc cao gọn gàng, chống nắng kỹ trước khi chụp ảnh.",
      "Ưu tiên trang sức nhẹ, tránh loại dễ xỉn màu khi tiếp xúc nước biển.",
      "Chọn tông màu tươi sáng (trắng, vàng, xanh) để lên hình đẹp dưới nắng.",
    ],
  },
  {
    slug: "le-tet",
    name: "Lễ Tết & Truyền thống",
    description:
      "Áo dài, sườn xám và trang phục truyền thống cho ngày lễ, chụp ảnh và về thăm nhà.",
    icon: "flower",
    homeCategoryId: 17,
    sortOrder: 6,
    season: "Xuân - Tết",
    primaryKinds: ["dress", "top"],
    primaryTags: [403],
    slots: [{ kind: "shoes", tagged: [403, 287] }, EARRINGS, NECKLACE],
    target: 6,
    tips: [
      "Tóc búi thấp hoặc vấn tóc cài trâm, kết hợp bông tai ngọc trai cho nét cổ điển.",
      "Chọn giày cùng tông hoặc nude để tà áo trông dài và liền mạch.",
      "Trang điểm tông đỏ gạch, cam đất hoặc hồng đào rất hợp ảnh Tết.",
      "Thêm nón lá, quạt hoặc khăn lụa nếu bạn muốn bộ ảnh có chiều sâu hơn.",
    ],
  },
  {
    slug: "bar-club",
    name: "Bar - Club",
    description:
      "Set áo - váy cá tính, gợi cảm cho những buổi tối đi chơi, đi bar và party.",
    icon: "music",
    homeCategoryId: 15,
    sortOrder: 7,
    primaryKinds: ["top", "dress"],
    primaryTags: [415],
    slots: [
      { kind: "bottom", tagged: [415], whenPrimary: ["top"] },
      { kind: "shoes", prefer: /cao gót|boots|mũi nhọn/i },
      EARRINGS,
    ],
    target: 6,
    tips: [
      "Giày cao gót hoặc boots giúp tăng chiều cao và hợp phong cách cá tính.",
      "Make-up mắt khói nhẹ, môi đỏ hoặc nâu đất, tóc xoăn sóng hoặc thẳng bóng.",
      "Chọn trang sức bản lớn hoặc đính đá để bắt sáng trong ánh đèn.",
      "Mang theo túi nhỏ gọn có dây đeo để rảnh tay khi vui chơi.",
    ],
  },
  {
    slug: "thu-dong",
    name: "Thu - Đông",
    description:
      "Áo khoác phối cùng đầm, giữ ấm mà vẫn thanh lịch cho những ngày se lạnh.",
    icon: "snowflake",
    homeCategoryId: 30,
    sortOrder: 8,
    season: "Thu - Đông",
    primaryKinds: ["outer"],
    primaryTags: [276],
    slots: [{ kind: "dress", tagged: [399] }, { kind: "shoes", prefer: /boots/i }, NECKLACE],
    target: 5,
    tips: [
      "Chọn đầm tông màu trung tính để áo khoác là điểm nhấn của cả bộ.",
      "Boots da hoặc giày bít mũi giúp giữ ấm chân và hợp phong cách thu đông.",
      "Thêm khăn len mỏng hoặc găng tay nếu trời lạnh sâu.",
      "Tóc thả hoặc tết lệch, trang điểm tông nâu đất, môi trầm.",
    ],
  },
];

const DRESS_CATEGORIES = new Set([
  12, 18, 19, 100, 17, 25, 67, 94, 84, 92, 93, 36, 41, 72, 73, 75,
]);
const SWIM_CATEGORIES = new Set([31, 32, 33, 58]);

function stripName(p: ProductRow): string {
  return p.name.replace(/^[^-]*-\s*/, "").trim();
}

function classify(p: ProductRow): Kind {
  const n = stripName(p).toLowerCase();
  if (!n) return "skip";
  if (p.categoryId === 55) return "shoes";
  if (p.categoryId === 43) return "jewelry";
  if (p.categoryId === 42) return "hat";
  if (p.categoryId === 40) return "other";
  if (SWIM_CATEGORIES.has(p.categoryId) || /bikini|đồ bơi/.test(n)) return "swim";
  if (
    /^(áo (khoác|vest|blazer|choàng|lông|cardigan|len)|yếm khoác|cape|blazer|vest)/.test(
      n
    )
  ) {
    return "outer";
  }
  if (/^(chân váy|quần)/.test(n)) return "bottom";
  if (/^(đầm|sườn xám|áo dài|jumpsuit|set (đầm|bộ|áo váy|áo dài)|váy)/.test(n)) {
    return "dress";
  }
  if (/^(hoa|găng|khăn|belt|thắt lưng|nón|mũ|túi|cài)/.test(n)) return "other";
  if (/^(áo|set áo|set bra)/.test(n)) return "top";
  if (DRESS_CATEGORIES.has(p.categoryId)) return "dress";
  return "other";
}

function setKey(p: ProductRow): string {
  const code = p.productCode.trim().toUpperCase().replace(/\*+$/, "");
  const match = /^(.*\d)[A-Z]$/.exec(code);
  return match ? match[1] : code;
}

function roleLabel(kind: Kind, p: ProductRow): string {
  const n = stripName(p).toLowerCase();
  switch (kind) {
    case "dress":
      if (n.startsWith("sườn xám")) return "Sườn xám";
      if (n.startsWith("áo dài")) return "Áo dài";
      if (n.startsWith("jumpsuit")) return "Jumpsuit";
      return "Đầm";
    case "top":
      return "Áo";
    case "bottom":
      return n.startsWith("chân váy") ? "Chân váy" : "Quần";
    case "outer":
      return /vest|blazer/.test(n) ? "Áo vest / Blazer" : "Áo khoác";
    case "swim":
      return "Đồ bơi";
    case "shoes":
      return "Giày";
    case "hat":
      return "Mũ / Nón";
    case "jewelry":
      if (/bông tai|khuyên/.test(n)) return "Bông tai";
      if (/dây chuyền|vòng cổ|choker/.test(n)) return "Dây chuyền";
      if (/vòng tay|lắc/.test(n)) return "Vòng tay";
      if (/nhẫn/.test(n)) return "Nhẫn";
      return "Trang sức";
    default:
      if (n.startsWith("hoa")) return "Hoa cài";
      if (n.startsWith("găng")) return "Găng tay";
      if (n.startsWith("khăn")) return "Khăn";
      if (n.startsWith("belt") || n.startsWith("thắt lưng")) return "Thắt lưng";
      return "Phụ kiện";
  }
}

function getColors(p: ProductRow): number[] {
  const colorIds = new Set([
    ...NEUTRAL_COLORS,
    ...Object.keys(COLOR_FAMILY).map(Number),
  ]);
  return (p.attributeSets ?? []).filter((id) => colorIds.has(id));
}

function colorsCompatible(a: ProductRow, b: ProductRow): boolean {
  const ca = getColors(a);
  const cb = getColors(b);
  if (ca.length === 0 || cb.length === 0) return true;
  if (ca.some((c) => NEUTRAL_COLORS.has(c))) return true;
  if (cb.some((c) => NEUTRAL_COLORS.has(c))) return true;
  return ca.some((c) =>
    cb.some(
      (d) =>
        c === d || (COLOR_FAMILY[c] && COLOR_FAMILY[c] === COLOR_FAMILY[d])
    )
  );
}

function hasAnyTag(p: ProductRow, tags: number[]): boolean {
  const set = p.attributeSets ?? [];
  return tags.some((t) => set.includes(t));
}

function rankCompare(a: ProductRow, b: ProductRow): number {
  if (a.isComing !== b.isComing) return Number(a.isComing) - Number(b.isComing);
  if (a.isHot !== b.isHot) return Number(b.isHot) - Number(a.isHot);
  const aMulti = (a.imageUrls?.length ?? 0) > 0;
  const bMulti = (b.imageUrls?.length ?? 0) > 0;
  if (aMulti !== bMulti) return Number(bMulti) - Number(aMulti);
  return b.id - a.id;
}

function designKey(p: ProductRow): string {
  return stripName(p).toLowerCase().split(/\s+/).slice(0, 3).join(" ");
}

interface BuiltItem {
  role: string;
  kind: Kind;
  product: ProductRow;
}

interface BuiltOutfit {
  title: string;
  description: string;
  mannequinImageUrl: string;
  stylingTips: string;
  styleTag: string | null;
  season: string | null;
  items: BuiltItem[];
}

const MAIN_KINDS = new Set<Kind>(["dress", "top", "bottom", "outer", "swim"]);
const UNIQUE_KINDS = new Set<Kind>(["dress", "top", "bottom", "swim"]);

function buildOutfitsForOccasion(
  spec: OccasionSpec,
  byKind: Map<Kind, ProductRow[]>,
  setMembers: Map<string, ProductRow[]>
): BuiltOutfit[] {
  const usage = new Map<number, number>();
  const usedDesigns = new Set<string>();
  const consumedIds = new Set<number>();
  const result: BuiltOutfit[] = [];

  const primaryPool = spec.primaryKinds
    .flatMap((k) => byKind.get(k) ?? [])
    .filter((p) => hasAnyTag(p, spec.primaryTags))
    .sort(rankCompare);

  for (const primary of primaryPool) {
    if (result.length >= spec.target) break;
    if (consumedIds.has(primary.id)) continue;
    const key = designKey(primary);
    if (usedDesigns.has(key)) continue;

    const primaryKind = classify(primary);
    const items: BuiltItem[] = [
      {
        role: roleLabel(primaryKind, primary),
        kind: primaryKind,
        product: primary,
      },
    ];
    const usedIds = new Set<number>([primary.id]);

    const companions = (setMembers.get(setKey(primary)) ?? [])
      .filter((p) => p.id !== primary.id)
      .sort((a, b) => a.id - b.id);
    for (const companion of companions) {
      if (items.length >= 4) break;
      const kind = classify(companion);
      if (kind === "skip" || kind === "shoes" || kind === "jewelry") continue;
      if (UNIQUE_KINDS.has(kind) && items.some((i) => i.kind === kind)) continue;
      usedIds.add(companion.id);
      items.push({ role: roleLabel(kind, companion), kind, product: companion });
    }

    for (const slot of spec.slots) {
      if (slot.whenPrimary && !slot.whenPrimary.includes(primaryKind)) continue;
      if (UNIQUE_KINDS.has(slot.kind) && items.some((i) => i.kind === slot.kind)) {
        continue;
      }
      const hasSeparates = items.some(
        (i) => i.kind === "top" || i.kind === "bottom"
      );
      const hasDress = items.some((i) => i.kind === "dress");
      if (slot.kind === "dress" && hasSeparates) continue;
      if ((slot.kind === "top" || slot.kind === "bottom") && hasDress) continue;

      let pool = (byKind.get(slot.kind) ?? []).filter(
        (p) => !usedIds.has(p.id) && !consumedIds.has(p.id)
      );
      if (slot.prefer && slot.strictPrefer) {
        pool = pool.filter((p) => slot.prefer!.test(stripName(p)));
      }
      if (pool.length === 0) continue;

      let best: ProductRow | null = null;
      let bestScore = Infinity;
      pool.forEach((candidate, index) => {
        let score = (usage.get(candidate.id) ?? 0) * 20 + index * 0.05;
        if (slot.tagged && !hasAnyTag(candidate, slot.tagged)) score += 30;
        if (slot.prefer && !slot.prefer.test(stripName(candidate))) score += 40;
        if (MAIN_KINDS.has(slot.kind) || slot.kind === "shoes") {
          const mains = items.filter((i) => MAIN_KINDS.has(i.kind));
          if (mains.some((m) => !colorsCompatible(candidate, m.product))) {
            score += 200;
          }
        } else if (slot.kind === "jewelry" || slot.kind === "hat") {
          if (!colorsCompatible(candidate, primary)) score += 200;
        }
        if (score < bestScore) {
          bestScore = score;
          best = candidate;
        }
      });

      if (best) {
        const picked: ProductRow = best;
        usedIds.add(picked.id);
        items.push({
          role: roleLabel(slot.kind, picked),
          kind: slot.kind,
          product: picked,
        });
      }
    }

    if (items.length < 2) continue;

    usedDesigns.add(key);
    for (const item of items) {
      usage.set(item.product.id, (usage.get(item.product.id) ?? 0) + 1);
    }
    for (const member of setMembers.get(setKey(primary)) ?? [primary]) {
      consumedIds.add(member.id);
    }

    const index = result.length;
    const tips = [0, 1, 2]
      .map((offset) => spec.tips[(index + offset) % spec.tips.length])
      .filter((t, i, arr) => arr.indexOf(t) === i)
      .slice(0, 3);

    const styleId = (primary.attributeSets ?? []).find((id) => STYLE_NAMES[id]);

    result.push({
      title: stripName(primary),
      description: `Set phối sẵn cho dịp ${spec.name.toLowerCase()}: ${items
        .map((i) => i.role.toLowerCase())
        .join(" + ")}.`,
      mannequinImageUrl: primary.primaryImageUrl,
      stylingTips: tips.map((t) => `• ${t}`).join("\n"),
      styleTag: styleId ? STYLE_NAMES[styleId] : null,
      season: spec.season ?? null,
      items,
    });
  }

  return result;
}

async function seedOutfits() {
  const homeCategories = JSON.parse(
    readFileSync(
      path.resolve(process.cwd(), "data/home-categories.json"),
      "utf-8"
    )
  ) as HomeCategoryItem[];

  const allProducts = await db.select().from(products);
  const byKind = new Map<Kind, ProductRow[]>();
  const setMembers = new Map<string, ProductRow[]>();

  for (const p of allProducts) {
    if (!p.canBeRented) continue;
    const sk = setKey(p);
    const sList = setMembers.get(sk) ?? [];
    sList.push(p);
    setMembers.set(sk, sList);

    const kind = classify(p);
    if (kind === "skip" || kind === "other") continue;
    const list = byKind.get(kind) ?? [];
    list.push(p);
    byKind.set(kind, list);
  }
  for (const list of byKind.values()) list.sort(rankCompare);

  const plan = OCCASIONS.map((spec) => ({
    spec,
    outfits: buildOutfitsForOccasion(spec, byKind, setMembers),
  }));

  await db.execute(
    sql`alter table outfits add column if not exists is_auto_generated boolean not null default false`
  );
  await db.delete(outfits).where(eq(outfits.isAutoGenerated, true));

  for (const { spec } of plan) {
    const home = homeCategories.find((c) => c.id === spec.homeCategoryId);
    await db
      .insert(occasions)
      .values({
        slug: spec.slug,
        name: spec.name,
        description: spec.description,
        icon: spec.icon,
        coverImageUrl: home?.imageUrl ?? null,
        sortOrder: spec.sortOrder,
      })
      .onConflictDoUpdate({
        target: occasions.slug,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          icon: sql`excluded.icon`,
          coverImageUrl: sql`excluded.cover_image_url`,
          sortOrder: sql`excluded.sort_order`,
        },
      });
  }

  await db
    .delete(occasions)
    .where(
      inArray(occasions.slug, [
        "di-tiec-cuoi",
        "di-bien-du-lich",
        "hen-ho-cafe",
        "su-kien-gala",
        "cong-so-gap-doi-tac",
        "chup-anh-ky-yeu",
      ])
    );

  const occasionRows = await db.select().from(occasions);
  const occasionIdBySlug = new Map(occasionRows.map((o) => [o.slug, o.id]));

  let outfitCount = 0;
  let itemCount = 0;
  for (const { spec, outfits: built } of plan) {
    const occasionId = occasionIdBySlug.get(spec.slug);
    if (!occasionId) continue;

    for (const outfit of built) {
      const [created] = await db
        .insert(outfits)
        .values({
          occasionId,
          title: outfit.title,
          description: outfit.description,
          mannequinImageUrl: outfit.mannequinImageUrl,
          stylingTips: outfit.stylingTips,
          styleTag: outfit.styleTag,
          season: outfit.season,
          isPublished: true,
          isAutoGenerated: true,
        })
        .returning({ id: outfits.id });

      await db.insert(outfitItems).values(
        outfit.items.map((item, idx) => ({
          outfitId: created.id,
          productId: item.product.id,
          role: item.role,
          sortOrder: idx,
        }))
      );
      outfitCount += 1;
      itemCount += outfit.items.length;
    }
  }

  console.log(
    `Seeded ${plan.length} occasions, ${outfitCount} outfits, ${itemCount} outfit items.`
  );
}

seedOutfits()
  .catch((err) => {
    console.error("Seed outfits failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pgClient.end();
  });
