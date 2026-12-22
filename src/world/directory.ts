import { Builder } from "../engine/builder";
import { buildShop, type ShopSpec, type ShopType } from "./shops";

type T = ShopType;
type Row = [string, string, T, number, string?]; // en, jp, type, width, colour

const HRS: Record<string, [number, number]> = {
  food: [7, 22.5],
  retail: [8, 21],
  late: [6, 23.5],
  cafe: [7, 21],
  bar: [11, 23],
  day: [9, 18],
  all: [0, 24],
};
const COL: Record<string, string> = {
  bento: "#b3261e",
  sweets: "#d65a8a",
  souvenir: "#c7881f",
  ramen: "#8c1d1d",
  cafe: "#1e6b43",
  convenience: "#1d4d9e",
  character: "#e67e22",
  fashion: "#222a35",
  book: "#2a6f97",
  pharmacy: "#2e9e5b",
  restaurant: "#6b3f23",
  kiosk: "#d97706",
  flower: "#c0397a",
  info: "#17409a",
  ticket: "#0f6b3f",
  toilet: "#2d7e66",
  lockers: "#e0832a",
  lobby: "#241913",
  gallery: "#8a1c2b",
  bar: "#3b2a20",
  bakery: "#b5651d",
};
const DESC: Record<string, string> = {
  bento: "Ekiben (station bento) counter — regional lunch boxes, freshly packed for the train.",
  sweets: "Confectionery & patisserie — gift boxes, seasonal cakes and Tokyo-only souvenirs.",
  souvenir: "Omiyage (souvenir) hall — snacks, crafts and gifts to take home.",
  ramen: "Counter-seat ramen shop with meal-ticket machine at the door.",
  cafe: "Coffee shop with seating — espresso, pastries and Wi-Fi.",
  convenience: "Convenience store — drinks, onigiri, snacks, IC-card top-up.",
  character: "Character goods & plush toys — popular anime / mascot merchandise.",
  fashion: "Apparel & lifestyle — racks, fitting rooms and gift items.",
  book: "Bookstore — magazines, travel guides and stationery.",
  pharmacy: "Drug store — medicine, cosmetics and travel essentials.",
  restaurant: "Sit-down restaurant — Japanese set meals, lunch and dinner.",
  kiosk: "Kiosk — newspapers, drinks, snacks.",
  flower: "Flower shop — bouquets and seasonal arrangements.",
  info: "Information / travel service centre — multilingual staff, route advice, rail passes.",
  ticket: "Ticket office (Midori no Madoguchi) — reserved seats and rail passes.",
  toilet: "Public restrooms — barrier-free and baby-care facilities.",
  lockers: "Coin lockers — small, medium, large; IC-card payment.",
  bar: "Izakaya / beer hall — draft beer, yakitori and sake.",
  bakery: "Bakery — fresh bread and sandwiches.",
};
const CAT: Record<string, string> = {
  bento: "Food · Ekiben",
  sweets: "Sweets",
  souvenir: "Souvenirs",
  ramen: "Ramen",
  cafe: "Café",
  convenience: "Convenience",
  character: "Characters",
  fashion: "Fashion",
  book: "Books",
  pharmacy: "Drugstore",
  restaurant: "Restaurant",
  kiosk: "Kiosk",
  flower: "Flowers",
  info: "Services",
  ticket: "Services",
  toilet: "Facilities",
  lockers: "Facilities",
  bar: "Izakaya",
  bakery: "Bakery",
};

function spec(r: Row, zone: string): ShopSpec {
  const t = r[2];
  const h = t === "ramen" || t === "restaurant" || t === "bento" ? HRS.food : t === "bar" ? HRS.bar : t === "cafe" || t === "bakery" ? HRS.cafe : t === "toilet" || t === "lockers" ? HRS.all : t === "info" || t === "ticket" ? [5.5, 23] : t === "convenience" || t === "kiosk" ? HRS.late : HRS.retail;
  return { name: r[0], jp: r[1], type: t, w: r[3], color: r[4] ?? COL[t], cat: CAT[t] ?? t, desc: DESC[t] ?? "", hours: h as [number, number], zone };
}

/** lay a row of shops along `dir` starting at (x,z); shops face `out` */
export function shopRow(
  b: Builder,
  o: { floor: string; y: number; ch: number; x: number; z: number; dir: [number, number]; out: [number, number]; rows: Row[]; zone: string; d?: number; noCol?: [number, number, number, number][]; gap?: number }
) {
  let t = 0;
  const ry = Math.atan2(o.out[0], o.out[1]);
  const d = o.d ?? 5.2;
  const prev = b.layer;
  b.layer = o.floor;
  o.rows.forEach((r, i) => {
    const s = spec(r, o.zone);
    s.d = d;
    const cx = o.x + o.dir[0] * (t + s.w / 2),
      cz = o.z + o.dir[1] * (t + s.w / 2);
    const id = `${o.floor}-${o.zone.replace(/\W+/g, "").slice(0, 8)}-${Math.round(o.x)}_${Math.round(o.z)}_${i}`;
    b.push(cx, o.y, cz, ry);
    buildShop(b, s, id, o.floor, o.ch);
    b.pop();
    t += s.w + (o.gap ?? 0);
  });
  // zone reserved footprint for column skipping
  if (o.noCol) {
    const ex = o.x + o.dir[0] * t,
      ez = o.z + o.dir[1] * t;
    const ix = o.x - o.out[0] * d,
      iz = o.z - o.out[1] * d;
    const xs = [o.x, ex, ix, ix + o.dir[0] * t],
      zs = [o.z, ez, iz, iz + o.dir[1] * t];
    o.noCol.push([Math.min(...xs) - 0.3, Math.min(...zs) - 0.3, Math.max(...xs) + 0.3, Math.max(...zs) + 0.3]);
  }
  b.layer = prev;
  return t;
}

/* -------------------------- directories ------------------------------ */
export const ROWS = {
  gransta1N_a: [
    ["Ekibenya Matsuri", "駅弁屋 祭", "bento", 8, "#b3261e"],
    ["Tokyo Banana World", "東京ばな奈ワールド", "souvenir", 8, "#f2c200"],
    ["NewDays", "ニューデイズ", "convenience", 8, "#1d4d9e"],
    ["Kiyoken Shumai Bento", "崎陽軒", "bento", 6, "#c2271f"],
    ["Starbucks Coffee", "スターバックス", "cafe", 8, "#1e6b43"],
    ["Fukagawa-meshi Hall", "深川めし", "bento", 6, "#4a6fa5"],
    ["Calbee+ Gransta", "カルビープラス", "sweets", 7, "#e4572e"],
    ["Nenrinya Baumkuchen", "ねんりん家", "sweets", 7, "#a0522d"],
    ["Ginza Akebono", "銀座あけぼの", "sweets", 7, "#cc3366"],
    ["Hibiya Kadan Flowers", "日比谷花壇", "flower", 6, "#c0397a"],
    ["Sarashina Bakery", "更科パン", "bakery", 7, "#b5651d"],
    ["Matsumoto Kiyoshi", "マツモトキヨシ", "pharmacy", 8, "#2e9e5b"],
  ] as Row[],
  gransta1N_b: [
    ["Tonkatsu Maisen", "とんかつ まい泉", "restaurant", 9, "#6b3f23"],
    ["Yoshinoya", "吉野家", "restaurant", 8, "#e86a10"],
    ["Tully's Coffee", "タリーズコーヒー", "cafe", 8, "#7a1f2b"],
    ["Edo Kiriko Gallery", "江戸切子", "souvenir", 7, "#3c4f9e"],
    ["Eki no Book Shop", "駅の書店", "book", 9, "#2a6f97"],
    ["Rilakkuma Store", "リラックマストア", "character", 8, "#c9843c"],
    ["Aoyama Flower Market", "青山フラワーマーケット", "flower", 6, "#d6336c"],
    ["Soba Kamoya", "そば 鴨や", "restaurant", 8, "#4a3728"],
    ["Cacao Market", "カカオマーケット", "sweets", 7, "#5c3a21"],
    ["Excelsior Caffé", "エクセルシオール", "cafe", 8, "#14507a"],
    ["Kimuraya Bakery", "木村屋總本店", "bakery", 7, "#c4813a"],
    ["Kiosk", "キヨスク", "kiosk", 6, "#d97706"],
  ] as Row[],
  gransta1S_a: [
    ["Kiosk", "キヨスク", "kiosk", 6, "#d97706"],
    ["Ekibenya Odori", "駅弁屋 踊", "bento", 8, "#9b2226"],
    ["Gyutan Bento Sendai", "牛たん弁当", "bento", 7, "#6a4c93"],
    ["Toge-no-Kamameshi", "峠の釜めし", "bento", 7, "#8a5a2b"],
    ["Hakone Yosegi Crafts", "箱根寄木細工", "souvenir", 7, "#7a4b2a"],
    ["Yoku Moku", "ヨックモック", "sweets", 7, "#2f6f4f"],
    ["Doutor Coffee", "ドトールコーヒー", "cafe", 8, "#2d3e80"],
    ["Tsuruha Drug", "ツルハドラッグ", "pharmacy", 8, "#d6182b"],
    ["Japan Souvenir Gate", "ジャパンお土産ゲート", "souvenir", 8, "#c7881f"],
    ["Cafe & Books", "カフェ&ブックス", "cafe", 8, "#375a7f"],
    ["Seasonal Sweets Kyoto", "京菓子", "sweets", 7, "#b8457a"],
    ["Beams Select", "ビームス", "fashion", 8, "#222a35"],
  ] as Row[],
  gransta1S_b: [
    ["Sushi no Midori", "梅丘寿司の美登利", "restaurant", 9, "#a1262d"],
    ["Tempura Tenya", "天丼てんや", "restaurant", 8, "#c46f1a"],
    ["Tokyo Gift Palette", "東京ギフトパレット", "souvenir", 10, "#c7881f"],
    ["Pâtisserie Ginza", "銀座パティスリー", "sweets", 7, "#cc3366"],
    ["Ghibli Donguri Republic", "どんぐり共和国", "character", 8, "#4c8c4a"],
    ["Okonomiyaki Dojo", "お好み焼き道場", "restaurant", 8, "#9c3d00"],
    ["Mister Donut", "ミスタードーナツ", "bakery", 7, "#c2410c"],
    ["Lawson Station", "ローソン", "convenience", 8, "#2a7fd6"],
    ["Tea House Uji", "宇治茶専門店", "cafe", 7, "#5f7f2d"],
    ["Unagi Hitsumabushi", "うなぎ ひつまぶし", "restaurant", 8, "#7a3b1a"],
    ["Traditional Sweets Wagashi", "和菓子処", "sweets", 7, "#a63d5d"],
    ["Tokyo Souvenir Corner", "東京みやげ", "souvenir", 8, "#c7881f"],
  ] as Row[],
  shinkN: [
    ["Ekiben Shinkansen Hall", "新幹線駅弁ホール", "bento", 9, "#1747a6"],
    ["NewDays Shinkansen", "ニューデイズ 新幹線", "convenience", 8, "#1d4d9e"],
    ["Tokyo Cheesecake", "東京チーズケーキ", "sweets", 7, "#e0a458"],
    ["Café de Lounge", "カフェ・ド・ラウンジ", "cafe", 8, "#375a7f"],
    ["Hokkaido Delicacies", "北海道物産", "souvenir", 8, "#2a6f97"],
    ["Tohoku Gourmet Street", "東北グルメ", "restaurant", 8, "#7b3f00"],
    ["Eki Newsstand", "ニュースタンド", "kiosk", 6, "#d97706"],
    ["Shinkansen Souvenir Hall", "新幹線みやげ", "souvenir", 9, "#c7881f"],
  ] as Row[],
  shinkS: [
    ["Ekiben Tokaido Hall", "東海道駅弁ホール", "bento", 9, "#0a3d91"],
    ["Sweets Shinkansen", "新幹線スイーツ", "sweets", 8, "#d65a8a"],
    ["Nagoya Meibutsu", "名古屋名物", "souvenir", 8, "#d98e04"],
    ["Starbucks Reserve", "スターバックス", "cafe", 8, "#1e6b43"],
    ["Kyoto Matcha Lab", "京都抹茶", "cafe", 7, "#5f7f2d"],
    ["Osaka Takoyaki", "大阪たこ焼き", "restaurant", 7, "#a63d12"],
    ["Kiosk", "キヨスク", "kiosk", 6, "#d97706"],
    ["Travel Goods Plaza", "トラベルプラザ", "fashion", 8, "#2f4b7c"],
  ] as Row[],
  yaesuN: [
    ["Yaekita Shokudo Diner", "八重北食堂", "restaurant", 9, "#6b3f23"],
    ["Kitamachi Sakaba", "北町酒場", "bar", 9, "#3b2a20"],
    ["Kurobei Yokocho", "黒塀横丁", "bar", 9, "#2a1a10"],
    ["Daimaru Tokyo Gourmet", "大丸東京", "sweets", 10, "#7a1f2b"],
    ["Yaesu Book Center", "八重洲ブックセンター", "book", 12, "#2a6f97"],
    ["Uniqlo Yaesu", "ユニクロ", "fashion", 12, "#d6182b"],
    ["Muji Tokyo", "無印良品", "fashion", 10, "#7b5e3a"],
  ] as Row[],
  yaesuS: [
    ["Toraya Anmitsu", "とらや", "sweets", 8, "#7a1f2b"],
    ["Ippudo Ramen", "一風堂", "ramen", 9, "#b3261e"],
    ["Beer Hall Lion", "ビヤホールライオン", "bar", 10, "#3b2a20"],
    ["Tokyo Station Hotel Bar", "ホテルバー", "bar", 9, "#2a1a10"],
    ["Hotel Shop Atelier", "ホテルショップ", "souvenir", 8, "#7a4b2a"],
    ["Florist Hana", "フローリスト花", "flower", 7, "#d6336c"],
    ["Daiso Travel", "ダイソー", "souvenir", 10, "#d6182b"],
  ] as Row[],
  marunouchiW: [
    ["JR East Travel Service Center", "ビュープラザ", "info", 14, "#17409a"],
    ["Midori-no-Madoguchi Ticket Office", "みどりの窓口", "ticket", 16, "#0f6b3f"],
    ["Coin Lockers Marunouchi", "コインロッカー", "lockers", 8, "#e0832a"],
    ["Restrooms (Men / Women)", "お手洗い", "toilet", 8, "#2d7e66"],
  ] as Row[],
  marunouchiS: [
    ["NewDays Marunouchi", "ニューデイズ", "convenience", 10, "#1d4d9e"],
    ["Marunouchi Cafe", "丸の内カフェ", "cafe", 10, "#1e6b43"],
    ["Tokyo Station Souvenir", "東京駅みやげ", "souvenir", 10, "#c7881f"],
  ] as Row[],
  ichibangaiChar: [
    ["Pokémon Store", "ポケモンストア", "character", 8, "#f2c200"],
    ["Jump Shop", "ジャンプショップ", "character", 8, "#e67e22"],
    ["Sanrio Gift Gate", "サンリオ", "character", 8, "#ff6fa5"],
    ["Rilakkuma Store", "リラックマストア", "character", 7, "#c9843c"],
    ["Ghibli Donguri Republic", "どんぐり共和国", "character", 8, "#4c8c4a"],
    ["Shin-chan Mix", "クレヨンしんちゃん", "character", 7, "#e63946"],
    ["Snoopy Town Shop", "スヌーピータウン", "character", 8, "#2a9d8f"],
    ["Kirby Cafe Goods", "カービィ", "character", 7, "#ff9acb"],
    ["Ultraman World", "ウルトラマンワールド", "character", 8, "#d6182b"],
    ["Tomica & Plarail Shop", "トミカ・プラレール", "character", 8, "#1d4d9e"],
    ["Gundam Base", "ガンダムベース", "character", 8, "#264653"],
    ["Mofusand Store", "もふさんど", "character", 7, "#ffb703"],
    ["Hello Kitty Japan", "ハローキティ", "character", 8, "#ff4d6d"],
    ["Moomin Shop", "ムーミンショップ", "character", 7, "#7aa5d2"],
    ["TV Asahi Shop", "テレビ朝日ショップ", "character", 8, "#264b9e"],
    ["NHK Character Shop", "NHKキャラクター", "character", 7, "#1d6a96"],
  ] as Row[],
  ichibangaiRamen: [
    ["Rokurinsha", "六厘舎", "ramen", 7, "#8c1d1d"],
    ["Ikaruga", "斑鳩", "ramen", 7, "#6a1b9a"],
    ["Soranoiro", "ソラノイロ", "ramen", 7, "#2a6f97"],
    ["Hirugao", "ひるがお", "ramen", 7, "#c46f1a"],
    ["Tokyo Tonkotsu Base", "東京とんこつ", "ramen", 7, "#7a4b2a"],
    ["Ore-shiki Jun", "俺式 純", "ramen", 7, "#a1262d"],
    ["Gyoza Kaikan", "餃子会館", "restaurant", 7, "#d65a00"],
    ["Tsukemen Tetsu", "つけめん 哲", "ramen", 7, "#264653"],
    ["Menya Musashi", "麺屋武蔵", "ramen", 7, "#3b3b98"],
    ["Ramen Kuroobi", "黒帯", "ramen", 7, "#222"],
  ] as Row[],
  ichibangaiSweets: [
    ["Tokyo Okashi Land", "東京おかしランド", "sweets", 10, "#d65a8a"],
    ["Calbee+ Tokyo", "カルビープラス", "sweets", 8, "#e4572e"],
    ["Glico Pocky Lab", "グリコ", "sweets", 8, "#d62828"],
    ["KitKat Chocolatory", "キットカット", "sweets", 8, "#c1121f"],
    ["Morinaga Sweets", "森永", "sweets", 7, "#264b9e"],
    ["Lotte Square", "ロッテ", "sweets", 8, "#d90429"],
    ["Meiji Chocolate Café", "明治", "cafe", 8, "#7a1f2b"],
    ["Bourbon Shop", "ブルボン", "sweets", 7, "#1d4d9e"],
  ] as Row[],
  keiyoStreet: [
    ["Keiyo Street Cafe", "京葉ストリート", "cafe", 8, "#d3262e"],
    ["Tokyo Disney Resort Store", "ディズニーストア", "character", 10, "#2f4b9e"],
    ["Maihama Souvenir", "舞浜みやげ", "souvenir", 8, "#c7881f"],
    ["Keiyo Newsstand", "キオスク", "kiosk", 6, "#d97706"],
    ["Gourmet Bento Keiyo", "京葉弁当", "bento", 8, "#9b2226"],
    ["NewDays Keiyo", "ニューデイズ", "convenience", 8, "#1d4d9e"],
  ] as Row[],
  mall: [
    ["Yaesu Underground Dining", "八重洲地下街 食堂", "restaurant", 9, "#6b3f23"],
    ["Tokyo Ichibangai Pharmacy", "薬局", "pharmacy", 8, "#2e9e5b"],
    ["Bakery Hamburg", "ハンブルグ", "bakery", 8, "#b5651d"],
    ["Café Veloce", "カフェ・ベローチェ", "cafe", 8, "#7a4b2a"],
    ["Shoe & Bag Repair", "靴修理", "fashion", 6, "#444"],
    ["Hair Salon Q", "ヘアサロン", "fashion", 7, "#7f5af0"],
    ["Eyewear Jins", "ジンズ", "fashion", 8, "#2a6f97"],
    ["Ginza Kanemasa", "かねまさ", "souvenir", 7, "#c7881f"],
  ] as Row[],
  mall2: [
    ["Udon Maruka", "うどん まるか", "restaurant", 8, "#8c6d1f"],
    ["Curry House Coco", "カレーハウス", "restaurant", 8, "#c46f1a"],
    ["Marunouchi Wine Bar", "ワインバー", "bar", 9, "#4a0e2e"],
    ["Kanda Yabusoba", "神田やぶそば", "restaurant", 9, "#2f4f2f"],
    ["Grand Bookshop", "グランドブック", "book", 10, "#2a6f97"],
    ["Daily Lunch Box", "日替わり弁当", "bento", 7, "#b3261e"],
    ["Sushi Counter Tsukiji", "築地寿司", "restaurant", 8, "#a1262d"],
    ["Crepe & Gelato", "クレープ", "sweets", 7, "#e07a5f"],
  ] as Row[],
};

export type { Row };
